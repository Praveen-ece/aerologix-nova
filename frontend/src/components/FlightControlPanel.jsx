import React, { useState, useEffect } from 'react';
import { droneAPI, orderAPI } from '../services/api';

const FlightControlPanel = ({ drone, onClose, onUpdate }) => {
  const [telemetry, setTelemetry] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [preFlightChecks, setPreFlightChecks] = useState(null);
  const [flightHistory, setFlightHistory] = useState([]);
  const [activeMissions, setActiveMissions] = useState([]);

  useEffect(() => {
    if (drone?.id) {
      loadTelemetry();
      loadFlightHistory();
      loadActiveMissions();
      
      // Real-time telemetry updates
      const interval = setInterval(loadTelemetry, 2000);
      return () => clearInterval(interval);
    }
  }, [drone?.id]);

  const loadTelemetry = async () => {
    try {
      const response = await droneAPI.getTelemetry(drone.id);
      setTelemetry(response.data);
    } catch (error) {
      console.error('Telemetry unavailable:', error.message);
    }
  };

  const loadFlightHistory = async () => {
    try {
      const response = await droneAPI.getFlightHistory(drone.id);
      setFlightHistory(response.data.flightLogs.slice(0, 10));
    } catch (error) {
      console.error('Flight history unavailable:', error.message);
    }
  };

  const loadActiveMissions = async () => {
    try {
      const response = await orderAPI.getActiveMissions();
      setActiveMissions(response.data.activeOrders);
    } catch (error) {
      console.error('Active missions unavailable:', error.message);
    }
  };

  const executeAction = async (action, params = {}) => {
    setIsLoading(true);
    try {
      let result;
      switch (action) {
        case 'initialize':
          result = await droneAPI.initialize(drone.id);
          break;
        case 'preflight':
          result = await droneAPI.preFlightCheck(drone.id);
          setPreFlightChecks(result.data);
          break;
        case 'arm':
          result = await droneAPI.arm(drone.id);
          break;
        case 'takeoff':
          result = await droneAPI.takeoff(drone.id, params.altitude);
          break;
        case 'land':
          result = await droneAPI.land(drone.id, params.lat, params.lng);
          break;
        case 'emergency':
          result = await droneAPI.emergencyLand(drone.id);
          break;
        case 'testflight':
          result = await droneAPI.testFlight(drone.id, params.pattern, params.radius);
          break;
        default:
          throw new Error('Unknown action');
      }
      
      alert(`✅ ${action.toUpperCase()} completed successfully!\n${result.data.message || ''}`);
      await loadTelemetry();
      if (onUpdate) onUpdate();
      
    } catch (error) {
      alert(`❌ ${action.toUpperCase()} failed!\n${error.response?.data?.message || error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const styles = {
    modal: {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000,
      backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20
    },
    panel: {
      backgroundColor: '#1a1a1a', borderRadius: 15, padding: 25, maxWidth: 1000, width: '100%',
      maxHeight: '90vh', overflowY: 'auto', border: '1px solid #333', color: '#fff'
    },
    header: {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20,
      paddingBottom: 15, borderBottom: '1px solid #333'
    },
    grid: {
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20
    },
    card: {
      backgroundColor: '#2a2a2a', padding: 20, borderRadius: 10, border: '1px solid #444'
    },
    button: {
      backgroundColor: '#00c8ff', color: '#fff', border: 'none', padding: '10px 20px',
      borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: '600', margin: '5px',
      transition: 'all 0.3s ease'
    },
    buttonDanger: {
      backgroundColor: '#ff4444'
    },
    buttonSuccess: {
      backgroundColor: '#00ff88'
    },
    telemetryGrid: {
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 15
    },
    telemetryItem: {
      backgroundColor: '#333', padding: 15, borderRadius: 8, textAlign: 'center'
    },
    statusDot: {
      width: 12, height: 12, borderRadius: '50%', display: 'inline-block', marginRight: 8
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'available': case 'armed': case 'connected': return '#00ff88';
      case 'in_flight': case 'takeoff_complete': return '#ffaa00';
      case 'maintenance': case 'emergency': return '#ff4444';
      case 'charging': return '#00c8ff';
      default: return '#666';
    }
  };

  return (
    <div style={styles.modal} onClick={onClose}>
      <div style={styles.panel} onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h2 style={{ color: '#00c8ff', margin: 0, fontSize: 24 }}>
              🚁 Flight Control: {drone.name}
            </h2>
            <p style={{ color: '#aaa', margin: '5px 0 0 0' }}>
              Model: {drone.model} • ID: {drone.id}
            </p>
          </div>
          <button style={{...styles.button, backgroundColor: '#666'}} onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div style={styles.grid}>

          {/* Flight Control Actions */}
          <div style={styles.card}>
            <h3 style={{ color: '#00c8ff', marginBottom: 15 }}>🎮 Flight Control Actions</h3>
            
            <div style={{ marginBottom: 15 }}>
              <button 
                style={styles.button}
                onClick={() => executeAction('initialize')}
                disabled={isLoading}
              >
                🔗 Initialize Controller
              </button>
              <button 
                style={styles.button}
                onClick={() => executeAction('preflight')}
                disabled={isLoading}
              >
                ✅ Pre-Flight Check
              </button>
            </div>

            <div style={{ marginBottom: 15 }}>
              <button 
                style={{...styles.button, ...styles.buttonSuccess}}
                onClick={() => executeAction('arm')}
                disabled={isLoading}
              >
                🔓 Arm Drone
              </button>
              <button 
                style={{...styles.button, ...styles.buttonSuccess}}
                onClick={() => executeAction('takeoff', { altitude: 50 })}
                disabled={isLoading}
              >
                🚁 Takeoff (50m)
              </button>
            </div>

            <div style={{ marginBottom: 15 }}>
              <button 
                style={styles.button}
                onClick={() => executeAction('land')}
                disabled={isLoading}
              >
                🛬 Land Here
              </button>
              <button 
                style={styles.button}
                onClick={() => executeAction('testflight', { pattern: 'circle', radius: 100 })}
                disabled={isLoading}
              >
                🔄 Test Flight
              </button>
            </div>

            <div>
              <button 
                style={{...styles.button, ...styles.buttonDanger}}
                onClick={() => executeAction('emergency')}
                disabled={isLoading}
              >
                🚨 EMERGENCY LAND
              </button>
            </div>

            {isLoading && (
              <div style={{ textAlign: 'center', color: '#ffaa00', marginTop: 15 }}>
                ⏳ Processing command...
              </div>
            )}
          </div>

          {/* Real-Time Telemetry */}
          <div style={styles.card}>
            <h3 style={{ color: '#00c8ff', marginBottom: 15 }}>📡 Live Telemetry</h3>
            
            {telemetry ? (
              <div style={styles.telemetryGrid}>
                <div style={styles.telemetryItem}>
                  <div style={{ fontSize: 12, color: '#aaa' }}>CONNECTION</div>
                  <div style={{ fontSize: 16, fontWeight: '600', marginTop: 5 }}>
                    <span style={{...styles.statusDot, backgroundColor: getStatusColor(telemetry.connected ? 'connected' : 'disconnected')}}></span>
                    {telemetry.connected ? 'CONNECTED' : 'DISCONNECTED'}
                  </div>
                </div>
                
                <div style={styles.telemetryItem}>
                  <div style={{ fontSize: 12, color: '#aaa' }}>MODE</div>
                  <div style={{ fontSize: 16, fontWeight: '600', marginTop: 5 }}>
                    {telemetry.mode || 'N/A'}
                  </div>
                </div>
                
                <div style={styles.telemetryItem}>
                  <div style={{ fontSize: 12, color: '#aaa' }}>BATTERY</div>
                  <div style={{ fontSize: 16, fontWeight: '600', marginTop: 5, color: telemetry.battery?.remaining < 30 ? '#ff4444' : '#00ff88' }}>
                    {telemetry.battery?.remaining || 0}%
                  </div>
                </div>
                
                <div style={styles.telemetryItem}>
                  <div style={{ fontSize: 12, color: '#aaa' }}>ALTITUDE</div>
                  <div style={{ fontSize: 16, fontWeight: '600', marginTop: 5 }}>
                    {telemetry.position?.altitude || 0}m
                  </div>
                </div>
                
                <div style={styles.telemetryItem}>
                  <div style={{ fontSize: 12, color: '#aaa' }}>GPS SATS</div>
                  <div style={{ fontSize: 16, fontWeight: '600', marginTop: 5, color: telemetry.position?.satellites >= 6 ? '#00ff88' : '#ffaa00' }}>
                    {telemetry.position?.satellites || 0}
                  </div>
                </div>
                
                <div style={styles.telemetryItem}>
                  <div style={{ fontSize: 12, color: '#aaa' }}>VOLTAGE</div>
                  <div style={{ fontSize: 16, fontWeight: '600', marginTop: 5 }}>
                    {telemetry.battery?.voltage?.toFixed(1) || 0}V
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', color: '#666', padding: 20 }}>
                📡 No telemetry data available
              </div>
            )}
          </div>

          {/* Pre-Flight Checks */}
          {preFlightChecks && (
            <div style={styles.card}>
              <h3 style={{ color: '#00c8ff', marginBottom: 15 }}>✅ Pre-Flight Status</h3>
              
              <div style={{ marginBottom: 10 }}>
                <strong>Overall Status: </strong>
                <span style={{ color: preFlightChecks.passed ? '#00ff88' : '#ff4444' }}>
                  {preFlightChecks.passed ? '✅ PASSED' : '❌ FAILED'}
                </span>
              </div>
              
              {preFlightChecks.checks && Object.entries(preFlightChecks.checks).map(([check, passed]) => (
                <div key={check} style={{ padding: '5px 0', fontSize: 14 }}>
                  <span style={{ color: passed ? '#00ff88' : '#ff4444' }}>
                    {passed ? '✅' : '❌'}
                  </span>
                  <span style={{ marginLeft: 10, textTransform: 'capitalize' }}>
                    {check.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Flight History */}
          {flightHistory.length > 0 && (
            <div style={styles.card}>
              <h3 style={{ color: '#00c8ff', marginBottom: 15 }}>📊 Recent Flight History</h3>
              
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {flightHistory.map((log, index) => (
                  <div key={index} style={{ padding: '8px 0', borderBottom: '1px solid #444', fontSize: 13 }}>
                    <div style={{ color: '#fff' }}>
                      📍 {log.pickup_address || 'Unknown'} → {log.delivery_address || 'Unknown'}
                    </div>
                    <div style={{ color: '#aaa', fontSize: 12 }}>
                      Alt: {log.altitude}m • Battery: {log.battery_level}% • {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Missions */}
          {activeMissions.length > 0 && (
            <div style={styles.card}>
              <h3 style={{ color: '#00c8ff', marginBottom: 15 }}>🎯 Active Missions</h3>
              
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {activeMissions.map((mission, index) => (
                  <div key={index} style={{ padding: '8px 0', borderBottom: '1px solid #444', fontSize: 13 }}>
                    <div style={{ color: '#fff' }}>
                      🚁 {mission.drone_name} • Order #{mission.id}
                    </div>
                    <div style={{ color: '#aaa', fontSize: 12 }}>
                      {mission.pickup_address} → {mission.delivery_address}
                    </div>
                    <div style={{ color: getStatusColor(mission.status), fontSize: 12, marginTop: 2 }}>
                      Status: {mission.status.replace('_', ' ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default FlightControlPanel;