import axios from 'axios';

// Auto-detect environment and set correct API base URL
const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    
    // Vercel deployment
    if (hostname.includes('vercel.app')) {
      return `${protocol}//${hostname}/api`;
    }
    
    // Other production deployments
    if (hostname.includes('github.io') || hostname.includes('netlify.app')) {
      return `${protocol}//${hostname}/api`;
    }
    
    // Local development
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:8081/api';
    }
    
    // Fallback for other domains
    return `${protocol}//${hostname}/api`;
  }
  
  // Server-side fallback
  return '/api';
};

console.log('🚀 AeroLogix Nova API URL:', getApiBaseUrl());

const API = axios.create({ 
  baseURL: getApiBaseUrl(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalize drone fields from snake_case to camelCase
function normalizeDrone(d) {
  return {
    id: d.id, name: d.name, model: d.model,
    maxPayloadKg: d.max_payload_kg ?? d.maxPayloadKg,
    maxRangeKm: d.max_range_km ?? d.maxRangeKm,
    batteryCapacityMah: d.battery_capacity_mah ?? d.batteryCapacityMah,
    batteryLevel: d.battery_level ?? d.batteryLevel,
    status: d.status,
    currentLat: d.current_lat ?? d.currentLat,
    currentLng: d.current_lng ?? d.currentLng,
  };
}

export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
};

export const droneAPI = {
  getAll: () => API.get('/drones').then(r => ({ ...r, data: r.data.map(normalizeDrone) })),
  getAvailable: () => API.get('/drones/available').then(r => ({ ...r, data: r.data.map(normalizeDrone) })),
  getSuitable: (payload) => API.get(`/drones/suitable?payload=${payload}`).then(r => ({ ...r, data: r.data.map(normalizeDrone) })),
  getById: (id) => API.get(`/drones/${id}`).then(r => ({ ...r, data: normalizeDrone(r.data) })),
  updateStatus: (id, status) => API.put(`/drones/${id}/status`, { status }),
  
  // 🚁 FLIGHT CONTROL API
  initialize: (id) => API.post(`/drones/${id}/initialize`),
  preFlightCheck: (id) => API.post(`/drones/${id}/preflight-check`),
  arm: (id) => API.post(`/drones/${id}/arm`),
  takeoff: (id, altitude = 50) => API.post(`/drones/${id}/takeoff`, { altitude }),
  land: (id, lat = null, lng = null) => API.post(`/drones/${id}/land`, { lat, lng }),
  emergencyLand: (id) => API.post(`/drones/${id}/emergency-land`),
  getTelemetry: (id) => API.get(`/drones/${id}/telemetry`),
  testFlight: (id, pattern = 'circle', radius = 100) => API.post(`/drones/${id}/test-flight`, { pattern, radius }),
  getFlightHistory: (id) => API.get(`/drones/${id}/flight-history`),
};

export const orderAPI = {
  create: (data) => API.post('/orders', data),
  getAll: () => API.get('/orders'),
  getById: (id) => API.get(`/orders/${id}`),
  getByCustomer: (id) => API.get(`/orders/customer/${id}`),
  assignDrone: (orderId, droneId) => API.put(`/orders/${orderId}/assign/${droneId}`),
  updateStatus: (id, status) => API.put(`/orders/${id}/status`, { status }),
  getRoute: (id) => API.get(`/orders/${id}/route`),
  getTracking: (id) => API.get(`/orders/${id}/tracking`),
  calcDistance: (lat1, lng1, lat2, lng2, payload) =>
    API.get(`/orders/distance?lat1=${lat1}&lng1=${lng1}&lat2=${lat2}&lng2=${lng2}&payload=${payload}`),
  getHistory: () => API.get('/orders/history'),
  
  // 🚁 AUTONOMOUS FLIGHT CONTROL
  executeAutonomousDelivery: (id) => API.post(`/orders/${id}/execute-autonomous-delivery`),
  getTelemetry: (id) => API.get(`/orders/${id}/telemetry`),
  emergencyAbort: (id) => API.post(`/orders/${id}/emergency-abort`),
  getActiveMissions: () => API.get('/orders/active-missions/all'),
};

export default API;
