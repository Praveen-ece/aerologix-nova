const EARTH_RADIUS_KM = 6371.0;
const DRONE_SPEED_KMH = 60.0;
const BASE_ENERGY_PER_KM = 3.5;

function calculateDistance(lat1, lng1, lat2, lng2) {
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLng/2)**2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function estimateBatteryUsage(distanceKm, payloadKg, windSpeedKmh = 10) {
  const base = distanceKm * BASE_ENERGY_PER_KM;
  const payloadFactor = 1.0 + (payloadKg * 0.1);
  const windFactor = 1.0 + (windSpeedKmh * 0.005);
  return Math.ceil(base * payloadFactor * windFactor);
}

function generateOptimizedRoute(startLat, startLng, endLat, endLng, payloadKg, windSpeedKmh = 10) {
  const waypoints = [];
  waypoints.push([startLat, startLng, 0]);   // takeoff
  waypoints.push([startLat, startLng, 50]);  // climb

  if (windSpeedKmh > 20) {
    const midLat = (startLat + endLat) / 2 + 0.01;
    const midLng = (startLng + endLng) / 2 + 0.01;
    waypoints.push([midLat, midLng, 60]);
  } else {
    waypoints.push([(startLat + endLat)/2, (startLng + endLng)/2, 55]);
  }

  waypoints.push([endLat, endLng, 20]);  // descent
  waypoints.push([endLat, endLng, 0]);   // landing
  return waypoints;
}

function estimateFlightTime(distanceKm) {
  return (distanceKm / DRONE_SPEED_KMH) * 60;
}

function recommendStrategy(payloadKg, distanceKm, batteryLevel) {
  if (payloadKg > 5.0) return 'HEAVY_LIFT';
  if (distanceKm > 20.0) return 'LONG_RANGE';
  if (batteryLevel < 50) return 'RETURN_TO_BASE';
  return 'STANDARD';
}

module.exports = { calculateDistance, estimateBatteryUsage, generateOptimizedRoute, estimateFlightTime, recommendStrategy };
