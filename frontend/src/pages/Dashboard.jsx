import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { droneAPI, orderAPI } from '../services/api.js'
import DroneRouteModal from '../components/DroneRouteModal.jsx'
import FlightControlPanel from '../components/FlightControlPanel.jsx'

const s = {
  page: { padding: 24, maxWidth: 1300, margin: '0 auto' },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 },
  card: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 12, padding: 20 },
  sectionTitle: { fontSize: 15, fontWeight: 700, color: '#e0e6f0', marginBottom: 14 },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '9px 13px', color: '#8899aa', fontSize: 11, borderBottom: '1px solid rgba(255,255,255,0.08)', letterSpacing: 1 },
  td: { padding: '10px 13px', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: 13 },
  badge: (status) => {
    const c = { AVAILABLE: '#00ff88', IN_FLIGHT: '#00c8ff', CHARGING: '#ffaa00', MAINTENANCE: '#ff4d6d', PENDING: '#ffaa00', ASSIGNED: '#00c8ff', DELIVERED: '#00ff88', CANCELLED: '#ff4d6d' }
    return { background: `${c[status] || '#8899aa'}22`, color: c[status] || '#8899aa', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 }
  },
  trackBtn: { background: 'rgba(0,200,255,0.1)', border: '1px solid rgba(0,200,255,0.3)', color: '#00c8ff', padding: '4px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12 }
}

// Animated SVG drone carrying a package
function DroneHero({ drones, orders }) {
  const inFlight = drones.filter(d => d.status === 'IN_FLIGHT').length
  const available = drones.filter(d => d.status === 'AVAILABLE').length

  return (
    <div style={{
      ...s.card,
      marginBottom: 24,
      background: 'linear-gradient(135deg, rgba(0,200,255,0.06) 0%, rgba(0,100,255,0.08) 100%)',
      border: '1px solid rgba(0,200,255,0.2)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '28px 36px', overflow: 'hidden', position: 'relative', minHeight: 200
    }}>
      {/* Background grid lines */}
      <div style={{ position: 'absolute', inset: 0, opacity: 0.04, backgroundImage: 'linear-gradient(#00c8ff 1px, transparent 1px), linear-gradient(90deg, #00c8ff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      {/* Left: text info */}
      <div style={{ zIndex: 1 }}>
        <div style={{ fontSize: 13, color: '#8899aa', letterSpacing: 2, marginBottom: 8 }}>AI-POWERED DRONE DELIVERY</div>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#e0e6f0', marginBottom: 6 }}>Fleet Status</div>
        <div style={{ display: 'flex', gap: 24, marginTop: 16 }}>
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#00ff88' }}>{available}</div>
            <div style={{ fontSize: 12, color: '#8899aa' }}>Ready to fly</div>
          </div>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.1)' }} />
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#00c8ff' }}>{inFlight}</div>
            <div style={{ fontSize: 12, color: '#8899aa' }}>In flight</div>
          </div>
          <div style={{ width: 1, background: 'rgba(255,255,255,0.1)' }} />
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#ffaa00' }}>{orders.filter(o => o.status === 'IN_FLIGHT').length}</div>
            <div style={{ fontSize: 12, color: '#8899aa' }}>Active orders</div>
          </div>
        </div>
      </div>

      {/* Center: Drone SVG illustration */}
      <div style={{ zIndex: 1, flex: 1, display: 'flex', justifyContent: 'center' }}>
        <svg width="320" height="180" viewBox="0 0 320 180" style={{ filter: 'drop-shadow(0 0 20px rgba(0,200,255,0.4))' }}>
          {/* Drone body */}
          <g style={{ animation: 'droneFloat 2s ease-in-out infinite' }}>
            <style>{`
              @keyframes droneFloat {
                0%,100% { transform: translateY(0px); }
                50% { transform: translateY(-10px); }
              }
              @keyframes rotorSpin {
                from { transform-origin: center; transform: rotate(0deg); }
                to { transform-origin: center; transform: rotate(360deg); }
              }
              @keyframes signalPulse {
                0%,100% { opacity: 0.3; }
                50% { opacity: 1; }
              }
            `}</style>

            {/* Drone arms */}
            <line x1="120" y1="80" x2="80" y2="55" stroke="#00c8ff" strokeWidth="4" strokeLinecap="round"/>
            <line x1="200" y1="80" x2="240" y2="55" stroke="#00c8ff" strokeWidth="4" strokeLinecap="round"/>
            <line x1="120" y1="95" x2="80" y2="120" stroke="#00c8ff" strokeWidth="4" strokeLinecap="round"/>
            <line x1="200" y1="95" x2="240" y2="120" stroke="#00c8ff" strokeWidth="4" strokeLinecap="round"/>

            {/* Drone body center */}
            <rect x="110" y="70" width="100" height="35" rx="10" fill="#1a2340" stroke="#00c8ff" strokeWidth="2"/>
            <rect x="125" y="78" width="70" height="19" rx="6" fill="rgba(0,200,255,0.15)" stroke="#00c8ff" strokeWidth="1"/>

            {/* Camera */}
            <circle cx="160" cy="108" r="7" fill="#0a0e1a" stroke="#00c8ff" strokeWidth="1.5"/>
            <circle cx="160" cy="108" r="3" fill="#00c8ff" opacity="0.8"/>

            {/* LED lights */}
            <circle cx="130" cy="87" r="3" fill="#00ff88" opacity="0.9"/>
            <circle cx="190" cy="87" r="3" fill="#ff4d6d" opacity="0.9"/>

            {/* Rotors - front left */}
            <ellipse cx="80" cy="52" rx="22" ry="5" fill="none" stroke="#00c8ff" strokeWidth="2" opacity="0.7"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '80px 52px' }}/>
            <line x1="58" y1="52" x2="102" y2="52" stroke="#00c8ff" strokeWidth="2.5" opacity="0.5"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '80px 52px' }}/>

            {/* Rotors - front right */}
            <ellipse cx="240" cy="52" rx="22" ry="5" fill="none" stroke="#00c8ff" strokeWidth="2" opacity="0.7"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '240px 52px' }}/>
            <line x1="218" y1="52" x2="262" y2="52" stroke="#00c8ff" strokeWidth="2.5" opacity="0.5"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '240px 52px' }}/>

            {/* Rotors - back left */}
            <ellipse cx="80" cy="123" rx="22" ry="5" fill="none" stroke="#00c8ff" strokeWidth="2" opacity="0.7"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '80px 123px' }}/>
            <line x1="58" y1="123" x2="102" y2="123" stroke="#00c8ff" strokeWidth="2.5" opacity="0.5"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '80px 123px' }}/>

            {/* Rotors - back right */}
            <ellipse cx="240" cy="123" rx="22" ry="5" fill="none" stroke="#00c8ff" strokeWidth="2" opacity="0.7"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '240px 123px' }}/>
            <line x1="218" y1="123" x2="262" y2="123" stroke="#00c8ff" strokeWidth="2.5" opacity="0.5"
              style={{ animation: 'rotorSpin 0.1s linear infinite', transformOrigin: '240px 123px' }}/>

            {/* Payload string */}
            <line x1="145" y1="115" x2="140" y2="148" stroke="#ffaa00" strokeWidth="1.5" strokeDasharray="3,2"/>
            <line x1="175" y1="115" x2="180" y2="148" stroke="#ffaa00" strokeWidth="1.5" strokeDasharray="3,2"/>

            {/* Payload box */}
            <rect x="130" y="148" width="60" height="28" rx="5" fill="#1a2340" stroke="#ffaa00" strokeWidth="2"/>
            <line x1="160" y1="148" x2="160" y2="176" stroke="#ffaa00" strokeWidth="1" opacity="0.5"/>
            <line x1="130" y1="162" x2="190" y2="162" stroke="#ffaa00" strokeWidth="1" opacity="0.5"/>
            {/* Package label */}
            <text x="160" y="158" textAnchor="middle" fill="#ffaa00" fontSize="8" fontWeight="bold">PKG</text>
            <text x="160" y="170" textAnchor="middle" fill="#ffaa00" fontSize="7" opacity="0.7">2.5kg</text>

            {/* Signal waves */}
            <path d="M 155 65 Q 160 60 165 65" stroke="#00ff88" strokeWidth="1.5" fill="none" opacity="0.8"
              style={{ animation: 'signalPulse 1s ease-in-out infinite' }}/>
            <path d="M 150 60 Q 160 52 170 60" stroke="#00ff88" strokeWidth="1.5" fill="none" opacity="0.6"
              style={{ animation: 'signalPulse 1s ease-in-out infinite 0.2s' }}/>
            <path d="M 145 55 Q 160 44 175 55" stroke="#00ff88" strokeWidth="1.5" fill="none" opacity="0.4"
              style={{ animation: 'signalPulse 1s ease-in-out infinite 0.4s' }}/>

            {/* Shadow on ground */}
            <ellipse cx="160" cy="178" rx="35" ry="4" fill="rgba(0,200,255,0.1)"/>
          </g>

          {/* Route path dots */}
          <circle cx="30" cy="160" r="5" fill="#00ff88" opacity="0.8"/>
          <line x1="35" y1="160" x2="55" y2="160" stroke="#00c8ff" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.5"/>
          <circle cx="60" cy="160" r="3" fill="#00c8ff" opacity="0.6"/>
          <line x1="63" y1="160" x2="83" y2="160" stroke="#00c8ff" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.5"/>
          <circle cx="290" cy="160" r="5" fill="#ff4d6d" opacity="0.8"/>
          <line x1="237" y1="160" x2="257" y2="160" stroke="#00c8ff" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.5"/>
          <circle cx="262" cy="160" r="3" fill="#00c8ff" opacity="0.6"/>
          <line x1="265" y1="160" x2="285" y2="160" stroke="#00c8ff" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.5"/>

          {/* Labels */}
          <text x="30" y="175" textAnchor="middle" fill="#00ff88" fontSize="9">PICKUP</text>
          <text x="290" y="175" textAnchor="middle" fill="#ff4d6d" fontSize="9">DELIVER</text>
        </svg>
      </div>

      {/* Right: fleet capacity only */}
      <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 170 }}>
        <div style={{ color: '#8899aa', fontSize: 11, letterSpacing: 1, marginBottom: 2 }}>FLEET CAPACITY</div>
        <div style={{ background: 'rgba(0,200,255,0.07)', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ color: '#8899aa', fontSize: 12 }}>Total Fleet</span>
            <span style={{ color: '#00c8ff', fontWeight: 700 }}>{drones.length} / 20</span>
          </div>
          <div style={{ background: '#1a2340', borderRadius: 6, height: 10, overflow: 'hidden' }}>
            <div style={{ width: `${(drones.length / 20) * 100}%`, height: '100%', borderRadius: 6, background: 'linear-gradient(90deg,#00c8ff,#0066ff)' }} />
          </div>
        </div>
        <div style={{ background: 'rgba(0,255,136,0.07)', border: '1px solid rgba(0,255,136,0.2)', borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ color: '#8899aa', fontSize: 12 }}>Available</span>
            <span style={{ color: '#00ff88', fontWeight: 700 }}>{available} / {drones.length}</span>
          </div>
          <div style={{ background: '#1a2340', borderRadius: 6, height: 10, overflow: 'hidden' }}>
            <div style={{ width: drones.length ? `${(available / drones.length) * 100}%` : '0%', height: '100%', borderRadius: 6, background: '#00ff88' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

// Permanent 20 drone fleet — always shown even if DB is empty
const STATIC_DRONES = [
  { id:1,  name:'Nova-Alpha',   model:'DJI-X500',   maxPayloadKg:2.5,  maxRangeKm:30, batteryLevel:100, status:'AVAILABLE' },
  { id:2,  name:'Nova-Beta',    model:'DJI-X800',   maxPayloadKg:5.0,  maxRangeKm:25, batteryLevel:85,  status:'AVAILABLE' },
  { id:3,  name:'Nova-Gamma',   model:'Custom-H1',  maxPayloadKg:1.0,  maxRangeKm:50, batteryLevel:92,  status:'AVAILABLE' },
  { id:4,  name:'Nova-Delta',   model:'Custom-H2',  maxPayloadKg:10.0, maxRangeKm:15, batteryLevel:78,  status:'AVAILABLE' },
  { id:5,  name:'Nova-Echo',    model:'DJI-M300',   maxPayloadKg:6.0,  maxRangeKm:35, batteryLevel:95,  status:'AVAILABLE' },
  { id:6,  name:'Nova-Foxtrot', model:'DJI-M600',   maxPayloadKg:8.0,  maxRangeKm:20, batteryLevel:88,  status:'AVAILABLE' },
  { id:7,  name:'Nova-Golf',    model:'Autel-EVO',  maxPayloadKg:3.0,  maxRangeKm:40, batteryLevel:72,  status:'AVAILABLE' },
  { id:8,  name:'Nova-Hotel',   model:'Skydio-X2',  maxPayloadKg:2.0,  maxRangeKm:45, batteryLevel:90,  status:'AVAILABLE' },
  { id:9,  name:'Nova-India',   model:'Custom-H3',  maxPayloadKg:4.0,  maxRangeKm:28, batteryLevel:85,  status:'AVAILABLE' },
  { id:10, name:'Nova-Juliet',  model:'DJI-Agras',  maxPayloadKg:12.0, maxRangeKm:12, batteryLevel:80,  status:'AVAILABLE' },
  { id:11, name:'Nova-Kilo',    model:'DJI-X500',   maxPayloadKg:2.5,  maxRangeKm:30, batteryLevel:97,  status:'AVAILABLE' },
  { id:12, name:'Nova-Lima',    model:'Custom-H1',  maxPayloadKg:1.5,  maxRangeKm:55, batteryLevel:83,  status:'AVAILABLE' },
  { id:13, name:'Nova-Mike',    model:'DJI-M300',   maxPayloadKg:6.5,  maxRangeKm:32, batteryLevel:76,  status:'AVAILABLE' },
  { id:14, name:'Nova-November',model:'Autel-EVO',  maxPayloadKg:3.5,  maxRangeKm:38, batteryLevel:91,  status:'AVAILABLE' },
  { id:15, name:'Nova-Oscar',   model:'DJI-X800',   maxPayloadKg:5.5,  maxRangeKm:22, batteryLevel:80,  status:'AVAILABLE' },
  { id:16, name:'Nova-Papa',    model:'Skydio-X2',  maxPayloadKg:2.2,  maxRangeKm:48, batteryLevel:87,  status:'AVAILABLE' },
  { id:17, name:'Nova-Quebec',  model:'Custom-H2',  maxPayloadKg:9.0,  maxRangeKm:18, batteryLevel:74,  status:'AVAILABLE' },
  { id:18, name:'Nova-Romeo',   model:'DJI-M600',   maxPayloadKg:7.5,  maxRangeKm:24, batteryLevel:93,  status:'AVAILABLE' },
  { id:19, name:'Nova-Sierra',  model:'Custom-H3',  maxPayloadKg:4.5,  maxRangeKm:26, batteryLevel:75,  status:'AVAILABLE' },
  { id:20, name:'Nova-Tango',   model:'DJI-Agras',  maxPayloadKg:11.0, maxRangeKm:14, batteryLevel:82,  status:'AVAILABLE' },
]

export default function Dashboard() {
  const [drones, setDrones] = useState([])
  const [orders, setOrders] = useState([])
  const [selectedDrone, setSelectedDrone] = useState(null)
  const [showFlightControl, setShowFlightControl] = useState(null)
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const loadData = () => {
    droneAPI.getAll().then(r => {
      // Use API data if available, otherwise use permanent static list
      const data = r.data && r.data.length > 0 ? r.data : STATIC_DRONES
      setDrones(data)
    }).catch(() => setDrones(STATIC_DRONES))
    const fetchOrders = user.role === 'CUSTOMER' ? orderAPI.getByCustomer(user.id) : orderAPI.getAll()
    fetchOrders.then(r => setOrders(r.data)).catch(() => {})
  }

  useEffect(() => {
    loadData()
  }, [])

  const stats = [
    { label: 'Total Drones', value: `${drones.length} / 20`, icon: '🚁', color: '#00c8ff' },
    { label: 'Available', value: drones.filter(d => d.status === 'AVAILABLE').length, icon: '✅', color: '#00ff88' },
    { label: 'In Flight', value: drones.filter(d => d.status === 'IN_FLIGHT').length, icon: '✈️', color: '#ffaa00' },
    { label: 'Total Orders', value: orders.length, icon: '📦', color: '#00c8ff' },
  ]

  return (
    <>
    <div style={s.page}>
      <h2 style={{ color: '#00c8ff', marginBottom: 20, fontSize: 20 }}>📊 Dashboard</h2>

      {/* Stats */}
      <div style={s.grid4}>
        {stats.map((st, i) => (
          <div key={i} style={{ ...s.card, borderColor: `${st.color}33` }}>
            <div style={{ fontSize: 24, marginBottom: 6 }}>{st.icon}</div>
            <div style={{ fontSize: 32, fontWeight: 700, color: st.color }}>{st.value}</div>
            <div style={{ color: '#8899aa', fontSize: 13, marginTop: 4 }}>{st.label}</div>
          </div>
        ))}
      </div>

      {/* Drone Hero with SVG illustration */}
      <DroneHero drones={drones} orders={orders} />

      {/* Tables */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Drone Fleet */}
        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={s.sectionTitle}>🚁 Drone Fleet</div>
            <span style={{ color: '#8899aa', fontSize: 12 }}>{drones.length} / 20 drones</span>
          </div>
          <div style={{ maxHeight: 480, overflowY: 'auto' }}>
          <table style={s.table}>
            <thead style={{ position: 'sticky', top: 0, background: '#0d1220', zIndex: 1 }}>
              <tr>{['Name', 'Payload', 'Range', 'Battery', 'Status', 'Route'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {drones.map(d => (
                <tr key={d.id}>
                  <td style={s.td}>
                    <div style={{ fontWeight: 600 }}>{d.name}</div>
                    <div style={{ color: '#8899aa', fontSize: 11 }}>{d.model}</div>
                  </td>
                  <td style={s.td}>{d.maxPayloadKg} kg</td>
                  <td style={s.td}>{d.maxRangeKm} km</td>
                  <td style={s.td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 52, height: 7, background: '#1a2340', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ width: `${d.batteryLevel}%`, height: '100%', borderRadius: 4, background: d.batteryLevel > 50 ? '#00ff88' : d.batteryLevel > 20 ? '#ffaa00' : '#ff4d6d' }} />
                      </div>
                      <span style={{ fontSize: 11, color: '#8899aa' }}>{d.batteryLevel}%</span>
                    </div>
                  </td>
                  <td style={s.td}><span style={s.badge(d.status)}>{d.status}</span></td>
                  <td style={s.td}>
                    <button onClick={() => setSelectedDrone(d)} style={{
                      background: 'rgba(0,200,255,0.1)', border: '1px solid rgba(0,200,255,0.3)',
                      color: '#00c8ff', padding: '4px 10px', borderRadius: 6,
                      cursor: 'pointer', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', marginRight: 5
                    }}>🗺️ Route</button>
                    <button onClick={() => setShowFlightControl(d)} style={{
                      background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.3)',
                      color: '#00ff88', padding: '4px 10px', borderRadius: 6,
                      cursor: 'pointer', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap'
                    }}>🚁 Control</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
        <div style={s.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={s.sectionTitle}>📦 Recent Orders</div>
            <button onClick={() => navigate('/new-order')} style={{
              background: 'linear-gradient(90deg,#00ff88,#00c8ff)',
              border: 'none', color: '#000', padding: '10px 22px',
              borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 800,
              boxShadow: '0 0 18px rgba(0,200,255,0.4)',
              letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 6
            }}>＋ New Order</button>
          </div>
          <table style={s.table}>
            <thead>
              <tr>{['#', 'Weight', 'Distance', 'Status', 'Track'].map(h => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {orders.slice(0, 8).map(o => (
                <tr key={o.id}>
                  <td style={s.td}>#{o.id}</td>
                  <td style={s.td}>{o.packageWeightKg} kg</td>
                  <td style={s.td}>{o.estimatedDistanceKm?.toFixed(1)} km</td>
                  <td style={s.td}><span style={s.badge(o.status)}>{o.status}</span></td>
                  <td style={s.td}>
                    {(o.status === 'IN_FLIGHT' || o.status === 'ASSIGNED') && (
                      <button style={s.trackBtn} onClick={() => navigate(`/tracking/${o.id}`)}>📍 Track</button>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={5} style={{ ...s.td, textAlign: 'center', color: '#8899aa', padding: 28 }}>
                  No orders yet —{' '}
                  <span style={{ color: '#00c8ff', cursor: 'pointer' }} onClick={() => navigate('/new-order')}>create one</span>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    {selectedDrone && <DroneRouteModal drone={selectedDrone} droneIndex={drones.findIndex(d => d.id === selectedDrone.id)} onClose={() => setSelectedDrone(null)} />}
    {showFlightControl && <FlightControlPanel drone={showFlightControl} onClose={() => setShowFlightControl(null)} onUpdate={loadData} />}
  </>
  )
}
