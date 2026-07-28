const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { calculateDistance, estimateBatteryUsage, generateOptimizedRoute, estimateFlightTime, recommendStrategy } = require('../routeOptimization');
const flightController = require('../flightController');
const router = express.Router();

router.use(auth);

router.post('/', async (req, res) => {
  try {
    const { customer, packageWeightKg, pickupLat, pickupLng, deliveryLat, deliveryLng, pickupAddress, deliveryAddress } = req.body;
    const dist = calculateDistance(pickupLat, pickupLng, deliveryLat, deliveryLng);
    const battery = estimateBatteryUsage(dist, packageWeightKg);
    const [result] = await db.execute(
      `INSERT INTO orders (customer_id, package_weight_kg, pickup_lat, pickup_lng, delivery_lat, delivery_lng, pickup_address, delivery_address, estimated_distance_km, estimated_battery_usage)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [customer?.id || req.user.id, packageWeightKg, pickupLat, pickupLng, deliveryLat, deliveryLng, pickupAddress || '', deliveryAddress || '', dist, battery]
    );
    const [rows] = await db.execute('SELECT * FROM orders WHERE id=?', [result.insertId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Get orders from last 30 days
router.get('/history', async (req, res) => {
  const [rows] = await db.execute(`
    SELECT o.*, d.name as drone_name, d.model as drone_model
    FROM orders o LEFT JOIN drones d ON o.drone_id = d.id
    WHERE o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    ORDER BY o.created_at DESC`);
  res.json(rows.map(formatOrder));
});

router.get('/', async (req, res) => {
  const [rows] = await db.execute(`
    SELECT o.*, d.name as drone_name, d.model as drone_model, d.max_range_km, d.battery_level as drone_battery
    FROM orders o LEFT JOIN drones d ON o.drone_id = d.id ORDER BY o.id DESC`);
  res.json(rows.map(formatOrder));
});

router.get('/distance', async (req, res) => {
  const { lat1, lng1, lat2, lng2, payload } = req.query;
  const dist = calculateDistance(+lat1, +lng1, +lat2, +lng2);
  const battery = estimateBatteryUsage(dist, +payload || 1);
  const time = estimateFlightTime(dist);
  res.json({ distanceKm: dist, batteryUsage: battery, estimatedTimeMin: time });
});

router.get('/customer/:customerId', async (req, res) => {
  const [rows] = await db.execute(`
    SELECT o.*, d.name as drone_name, d.model as drone_model, d.max_range_km
    FROM orders o LEFT JOIN drones d ON o.drone_id = d.id
    WHERE o.customer_id=? ORDER BY o.id DESC`, [req.params.customerId]);
  res.json(rows.map(formatOrder));
});

router.get('/:id', async (req, res) => {
  const [rows] = await db.execute(`
    SELECT o.*, d.name as drone_name, d.model as drone_model, d.max_range_km, d.battery_level as drone_battery
    FROM orders o LEFT JOIN drones d ON o.drone_id = d.id WHERE o.id=?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Order not found' });
  res.json(formatOrder(rows[0]));
});

router.put('/:id/assign/:droneId', async (req, res) => {
  await db.execute("UPDATE orders SET drone_id=?, status='ASSIGNED' WHERE id=?", [req.params.droneId, req.params.id]);
  await db.execute("UPDATE drones SET status='IN_FLIGHT' WHERE id=?", [req.params.droneId]);
  const [rows] = await db.execute('SELECT * FROM orders WHERE id=?', [req.params.id]);
  res.json(rows[0]);
});

router.put('/:id/status', async (req, res) => {
  const { status } = req.body;
  if (status === 'DELIVERED') {
    await db.execute("UPDATE orders SET status=?, delivered_at=NOW() WHERE id=?", [status, req.params.id]);
    const [order] = await db.execute('SELECT * FROM orders WHERE id=?', [req.params.id]);
    if (order[0]?.drone_id) {
      const batteryUsed = order[0].estimated_battery_usage || 0;
      await db.execute(
        "UPDATE drones SET status='AVAILABLE', battery_level=GREATEST(0, battery_level-?) WHERE id=?",
        [batteryUsed, order[0].drone_id]
      );
    }
  } else {
    await db.execute('UPDATE orders SET status=? WHERE id=?', [status, req.params.id]);
  }
  const [rows] = await db.execute('SELECT * FROM orders WHERE id=?', [req.params.id]);
  res.json(rows[0]);
});

// AI optimized route
router.get('/:id/route', async (req, res) => {
  const [rows] = await db.execute(`
    SELECT o.*, d.battery_level FROM orders o LEFT JOIN drones d ON o.drone_id=d.id WHERE o.id=?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Order not found' });
  const o = rows[0];
  const waypoints = generateOptimizedRoute(o.pickup_lat, o.pickup_lng, o.delivery_lat, o.delivery_lng, o.package_weight_kg);
  const strategy = recommendStrategy(o.package_weight_kg, o.estimated_distance_km, o.battery_level || 100);
  res.json({
    waypoints,
    distanceKm: o.estimated_distance_km,
    estimatedTimeMin: estimateFlightTime(o.estimated_distance_km),
    batteryUsage: o.estimated_battery_usage,
    strategy
  });
});

router.get('/:id/tracking', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM flight_logs WHERE order_id=? ORDER BY timestamp ASC', [req.params.id]);
  res.json(rows);
});

router.post('/:id/log', async (req, res) => {
  const { droneId, lat, lng, battery } = req.body;
  await db.execute(
    'INSERT INTO flight_logs (order_id, drone_id, lat, lng, battery_level) VALUES (?,?,?,?,?)',
    [req.params.id, droneId, lat, lng, battery]
  );
  await db.execute('UPDATE drones SET current_lat=?, current_lng=? WHERE id=?', [lat, lng, droneId]);
  res.json({ success: true });
});

// 🚁 AUTONOMOUS FLIGHT EXECUTION ENDPOINTS

// Execute complete autonomous delivery mission
router.post('/:id/execute-autonomous-delivery', async (req, res) => {
  try {
    const orderId = req.params.id;
    
    // Get order details
    const [orderRows] = await db.execute(`
      SELECT o.*, d.* FROM orders o 
      LEFT JOIN drones d ON o.drone_id = d.id 
      WHERE o.id = ?`, [orderId]);
    
    if (!orderRows.length) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const order = orderRows[0];
    const droneId = order.drone_id;
    
    if (!droneId) {
      return res.status(400).json({ error: 'No drone assigned to this order' });
    }

    console.log(`🚀 Starting autonomous delivery mission for order ${orderId}, drone ${droneId}`);

    // Initialize flight controller
    await flightController.initializeDrone(droneId, order.model);
    
    // Perform pre-flight checks
    const preFlightCheck = await flightController.performPreFlightCheck(droneId);
    if (!preFlightCheck.passed) {
      return res.status(400).json({ error: 'Pre-flight checks failed', details: preFlightCheck.checks });
    }

    // Arm drone
    await flightController.armDrone(droneId);
    
    // Execute takeoff
    await flightController.executeAutonomousTakeoff(droneId, 50);
    
    // Update order status
    await db.execute('UPDATE orders SET status = ? WHERE id = ?', ['IN_FLIGHT', orderId]);

    // Generate optimized route
    const waypoints = generateOptimizedRoute(
      order.pickup_lat, order.pickup_lng,
      order.delivery_lat, order.delivery_lng,
      order.package_weight_kg
    );

    // Execute autonomous mission
    const missionResult = await flightController.executeMission(droneId, orderId, waypoints);
    
    // Execute precision landing at delivery point
    await flightController.executeAutonomousLanding(droneId, order.delivery_lat, order.delivery_lng);
    
    // Update order as delivered
    await db.execute('UPDATE orders SET status = ?, delivered_at = NOW() WHERE id = ?', ['DELIVERED', orderId]);
    await db.execute('UPDATE drones SET status = ? WHERE id = ?', ['AVAILABLE', droneId]);

    res.json({
      success: true,
      message: 'Autonomous delivery completed successfully',
      orderId: orderId,
      droneId: droneId,
      mission: missionResult,
      waypoints: waypoints.length,
      deliveryStatus: 'DELIVERED'
    });

  } catch (error) {
    console.error('Autonomous delivery failed:', error.message);
    
    // Emergency protocols
    if (req.body.droneId) {
      try {
        await flightController.executeEmergencyLanding(req.body.droneId);
        await db.execute('UPDATE orders SET status = ? WHERE id = ?', ['CANCELLED', req.params.id]);
      } catch (emergencyError) {
        console.error('Emergency landing failed:', emergencyError.message);
      }
    }
    
    res.status(500).json({ 
      error: 'Autonomous delivery failed', 
      message: error.message,
      emergency: true 
    });
  }
});

// Real-time flight telemetry
router.get('/:id/telemetry', async (req, res) => {
  try {
    const orderId = req.params.id;
    const [rows] = await db.execute('SELECT drone_id FROM orders WHERE id = ?', [orderId]);
    
    if (!rows.length) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const droneId = rows[0].drone_id;
    const telemetry = flightController.getDroneTelemetry(droneId);
    
    if (!telemetry) {
      return res.status(404).json({ error: 'Drone telemetry not available' });
    }

    res.json({
      orderId: orderId,
      droneId: droneId,
      position: telemetry.gps,
      battery: telemetry.battery,
      attitude: telemetry.attitude,
      velocity: telemetry.velocity,
      mode: telemetry.mode,
      armed: telemetry.armed,
      connected: telemetry.connected,
      lastUpdate: telemetry.lastHeartbeat
    });

  } catch (error) {
    res.status(500).json({ error: 'Telemetry unavailable', message: error.message });
  }
});

// Emergency abort mission
router.post('/:id/emergency-abort', async (req, res) => {
  try {
    const orderId = req.params.id;
    const [rows] = await db.execute('SELECT drone_id FROM orders WHERE id = ?', [orderId]);
    
    if (!rows.length) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const droneId = rows[0].drone_id;
    
    console.log(`🚨 EMERGENCY ABORT requested for order ${orderId}, drone ${droneId}`);
    
    // Execute emergency landing
    const emergencyResult = await flightController.executeEmergencyLanding(droneId);
    
    // Update order status
    await db.execute('UPDATE orders SET status = ? WHERE id = ?', ['CANCELLED', orderId]);
    await db.execute('UPDATE drones SET status = ? WHERE id = ?', ['MAINTENANCE', droneId]);

    res.json({
      success: true,
      message: 'Emergency abort completed',
      orderId: orderId,
      droneId: droneId,
      landingLocation: emergencyResult.location,
      emergency: true
    });

  } catch (error) {
    res.status(500).json({ error: 'Emergency abort failed', message: error.message });
  }
});

// Get all active flight missions
router.get('/active-missions/all', async (req, res) => {
  try {
    const activeDrones = flightController.getAllActiveDrones();
    const [activeOrders] = await db.execute(`
      SELECT o.id, o.status, o.pickup_address, o.delivery_address, d.name as drone_name
      FROM orders o 
      LEFT JOIN drones d ON o.drone_id = d.id 
      WHERE o.status IN ('ASSIGNED', 'IN_FLIGHT')
    `);

    res.json({
      activeDrones: activeDrones,
      activeOrders: activeOrders,
      totalMissions: activeOrders.length
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to get active missions', message: error.message });
  }
});

function formatOrder(o) {
  return {
    id: o.id, status: o.status,
    packageWeightKg: o.package_weight_kg,
    pickupLat: o.pickup_lat, pickupLng: o.pickup_lng,
    deliveryLat: o.delivery_lat, deliveryLng: o.delivery_lng,
    pickupAddress: o.pickup_address, deliveryAddress: o.delivery_address,
    estimatedDistanceKm: o.estimated_distance_km,
    estimatedBatteryUsage: o.estimated_battery_usage,
    createdAt: o.created_at, deliveredAt: o.delivered_at,
    drone: o.drone_id ? { id: o.drone_id, name: o.drone_name, model: o.drone_model, maxRangeKm: o.max_range_km } : null
  };
}

module.exports = router;
