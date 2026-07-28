const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const flightController = require('../flightController');
const router = express.Router();

router.use(auth);

router.get('/', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM drones ORDER BY id');
  res.json(rows);
});

router.get('/available', async (req, res) => {
  const [rows] = await db.execute("SELECT * FROM drones WHERE status='AVAILABLE'");
  res.json(rows);
});

// Get drones suitable for payload weight
router.get('/suitable', async (req, res) => {
  const payload = parseFloat(req.query.payload) || 0;
  const [rows] = await db.execute(
    "SELECT * FROM drones WHERE status='AVAILABLE' AND max_payload_kg >= ? AND battery_level >= 30 ORDER BY max_range_km DESC",
    [payload]
  );
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM drones WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Drone not found' });
  res.json(rows[0]);
});

router.post('/', async (req, res) => {
  const { name, model, max_payload_kg, max_range_km, battery_capacity_mah } = req.body;
  const [result] = await db.execute(
    'INSERT INTO drones (name, model, max_payload_kg, max_range_km, battery_capacity_mah) VALUES (?,?,?,?,?)',
    [name, model, max_payload_kg, max_range_km, battery_capacity_mah]
  );
  const [rows] = await db.execute('SELECT * FROM drones WHERE id=?', [result.insertId]);
  res.json(rows[0]);
});

router.put('/:id/status', async (req, res) => {
  await db.execute('UPDATE drones SET status=? WHERE id=?', [req.body.status, req.params.id]);
  const [rows] = await db.execute('SELECT * FROM drones WHERE id=?', [req.params.id]);
  res.json(rows[0]);
});

router.put('/:id/location', async (req, res) => {
  await db.execute('UPDATE drones SET current_lat=?, current_lng=? WHERE id=?',
    [req.body.lat, req.body.lng, req.params.id]);
  const [rows] = await db.execute('SELECT * FROM drones WHERE id=?', [req.params.id]);
  res.json(rows[0]);
});

// 🚁 ADVANCED FLIGHT CONTROL ENDPOINTS

// Initialize drone flight controller
router.post('/:id/initialize', async (req, res) => {
  try {
    const droneId = req.params.id;
    const [rows] = await db.execute('SELECT * FROM drones WHERE id = ?', [droneId]);
    
    if (!rows.length) {
      return res.status(404).json({ error: 'Drone not found' });
    }
    
    const drone = rows[0];
    const controller = await flightController.initializeDrone(droneId, drone.model);
    
    await db.execute('UPDATE drones SET status = ? WHERE id = ?', ['AVAILABLE', droneId]);
    
    res.json({
      success: true,
      droneId: droneId,
      controller: controller,
      message: 'Flight controller initialized successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Flight controller initialization failed', message: error.message });
  }
});

// Perform comprehensive pre-flight checks
router.post('/:id/preflight-check', async (req, res) => {
  try {
    const droneId = req.params.id;
    const checkResult = await flightController.performPreFlightCheck(droneId);
    
    res.json({
      droneId: droneId,
      passed: checkResult.passed,
      checks: checkResult.checks,
      readyForFlight: checkResult.passed,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(500).json({ error: 'Pre-flight check failed', message: error.message });
  }
});

// Manual drone control - Arm/Disarm
router.post('/:id/arm', async (req, res) => {
  try {
    const droneId = req.params.id;
    const result = await flightController.armDrone(droneId);
    
    await db.execute('UPDATE drones SET status = ? WHERE id = ?', ['ARMED', droneId]);
    
    res.json({
      success: true,
      droneId: droneId,
      armed: true,
      mode: result.mode,
      message: 'Drone armed successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to arm drone', message: error.message });
  }
});

// Execute manual takeoff
router.post('/:id/takeoff', async (req, res) => {
  try {
    const droneId = req.params.id;
    const targetAltitude = req.body.altitude || 50;
    
    const result = await flightController.executeAutonomousTakeoff(droneId, targetAltitude);
    
    await db.execute('UPDATE drones SET status = ? WHERE id = ?', ['IN_FLIGHT', droneId]);
    
    res.json({
      success: true,
      droneId: droneId,
      altitude: result.altitude,
      status: 'IN_FLIGHT',
      message: `Takeoff completed to ${result.altitude}m`
    });

  } catch (error) {
    res.status(500).json({ error: 'Takeoff failed', message: error.message });
  }
});

// Execute manual landing
router.post('/:id/land', async (req, res) => {
  try {
    const droneId = req.params.id;
    const { lat, lng } = req.body;
    
    // Use current position if no coordinates provided
    const [rows] = await db.execute('SELECT current_lat, current_lng FROM drones WHERE id = ?', [droneId]);
    const landingLat = lat || rows[0].current_lat;
    const landingLng = lng || rows[0].current_lng;
    
    const result = await flightController.executeAutonomousLanding(droneId, landingLat, landingLng);
    
    await db.execute('UPDATE drones SET status = ?, current_lat = ?, current_lng = ? WHERE id = ?', 
      ['AVAILABLE', landingLat, landingLng, droneId]);
    
    res.json({
      success: true,
      droneId: droneId,
      location: result.location,
      status: 'LANDED',
      message: 'Landing completed successfully'
    });

  } catch (error) {
    res.status(500).json({ error: 'Landing failed', message: error.message });
  }
});

// Get real-time flight telemetry
router.get('/:id/telemetry', async (req, res) => {
  try {
    const droneId = req.params.id;
    const telemetry = flightController.getDroneTelemetry(droneId);
    
    if (!telemetry) {
      return res.status(404).json({ error: 'Drone not connected or telemetry unavailable' });
    }

    res.json({
      droneId: droneId,
      connected: telemetry.connected,
      armed: telemetry.armed,
      mode: telemetry.mode,
      position: {
        latitude: telemetry.gps.lat,
        longitude: telemetry.gps.lng,
        altitude: telemetry.gps.alt,
        satellites: telemetry.gps.sats
      },
      battery: {
        voltage: telemetry.battery.voltage,
        current: telemetry.battery.current,
        remaining: telemetry.battery.remaining
      },
      attitude: {
        roll: telemetry.attitude.roll,
        pitch: telemetry.attitude.pitch,
        yaw: telemetry.attitude.yaw
      },
      velocity: {
        vx: telemetry.velocity.vx,
        vy: telemetry.velocity.vy,
        vz: telemetry.velocity.vz
      },
      sensors: telemetry.sensors,
      lastHeartbeat: telemetry.lastHeartbeat
    });

  } catch (error) {
    res.status(500).json({ error: 'Telemetry unavailable', message: error.message });
  }
});

// Emergency stop and landing
router.post('/:id/emergency-land', async (req, res) => {
  try {
    const droneId = req.params.id;
    
    console.log(`🚨 Emergency landing requested for drone ${droneId}`);
    
    const result = await flightController.executeEmergencyLanding(droneId);
    
    await db.execute('UPDATE drones SET status = ?, current_lat = ?, current_lng = ? WHERE id = ?', 
      ['MAINTENANCE', result.location.lat, result.location.lng, droneId]);
    
    res.json({
      success: true,
      emergency: true,
      droneId: droneId,
      location: result.location,
      status: 'EMERGENCY_LANDED',
      message: 'Emergency landing completed'
    });

  } catch (error) {
    res.status(500).json({ error: 'Emergency landing failed', message: error.message });
  }
});

// Test flight pattern (figure-8 or circle)
router.post('/:id/test-flight', async (req, res) => {
  try {
    const droneId = req.params.id;
    const pattern = req.body.pattern || 'circle';
    const radius = req.body.radius || 100; // meters
    
    // Get current drone position
    const [rows] = await db.execute('SELECT current_lat, current_lng FROM drones WHERE id = ?', [droneId]);
    const centerLat = rows[0].current_lat;
    const centerLng = rows[0].current_lng;
    
    // Generate test flight waypoints
    let waypoints = [];
    if (pattern === 'circle') {
      for (let angle = 0; angle < 360; angle += 45) {
        const lat = centerLat + (radius / 111000) * Math.cos(angle * Math.PI / 180);
        const lng = centerLng + (radius / 111000) * Math.sin(angle * Math.PI / 180) / Math.cos(centerLat * Math.PI / 180);
        waypoints.push([lat, lng, 50]);
      }
    }
    
    // Execute test flight
    const missionResult = await flightController.executeMission(droneId, `test-${Date.now()}`, waypoints);
    
    res.json({
      success: true,
      droneId: droneId,
      pattern: pattern,
      waypoints: waypoints.length,
      mission: missionResult,
      message: `Test flight ${pattern} pattern completed successfully`
    });

  } catch (error) {
    res.status(500).json({ error: 'Test flight failed', message: error.message });
  }
});

// Get flight history and logs
router.get('/:id/flight-history', async (req, res) => {
  try {
    const droneId = req.params.id;
    const [logs] = await db.execute(`
      SELECT fl.*, o.pickup_address, o.delivery_address 
      FROM flight_logs fl 
      LEFT JOIN orders o ON fl.order_id = o.id 
      WHERE fl.drone_id = ? 
      ORDER BY fl.timestamp DESC 
      LIMIT 100
    `, [droneId]);

    res.json({
      droneId: droneId,
      flightLogs: logs,
      totalFlights: logs.length
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve flight history', message: error.message });
  }
});

module.exports = router;
