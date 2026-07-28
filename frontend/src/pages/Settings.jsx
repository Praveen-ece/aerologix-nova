import React, { useEffect, useState } from 'react'
import { droneAPI, orderAPI } from '../services/api.js'

const s = {
  page: { padding: 28, maxWidth: 1200, margin: '0 auto' },
  card: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 12, padding: 22, marginBottom: 20 },
  title: { fontSize: 15, fontWeight: 700, color: '#00c8ff', marginBottom: 16 },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: 13 },
  label: { color: '#8899aa', fontSize: 11, letterSpacing: 1, marginBottom: 5 },
  input: { padding: '9px 13px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, color: '#e0e6f0', fontSize: 13, outline: 'none', width: '100%' },
  btn: (c) => ({ padding: '9px 20px', background: `linear-gradient(90deg,${c})`, border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }),
  badge: (c) => ({ background: `${c}22`, color: c, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }),
  netVal: { color: '#00c8ff', fontWeight: 600, fontSize: 12, fontFamily: 'monospace' },
  netLabel: { color: '#8899aa', fontSize: 11 }
}

// Generate deterministic fake network data per drone
function getDroneNetwork(drone, index) {
  const base = 192
  const ip = `${base}.168.${10 + Math.floor(index / 10)}.${100 + (index % 10) + 1}`
  const mac = Array.from({ length: 6 }, (_, i) =>
    ((drone.id * 37 + i * 13 + index * 7) % 256).toString(16).padStart(2, '0')
  ).join(':').toUpperCase()
  const port = 5760 + index
  const latency = 8 + (index % 7) * 3
  const bandwidth = (2.4 + (index % 5) * 0.4).toFixed(1)
  const packetLoss = (index % 4 === 0) ? '0.2%' : '0.0%'
  const protocol = index % 3 === 0 ? 'MQTT' : index % 3 === 1 ? 'TCP/IP' : 'UDP'
  const encryption = index % 2 === 0 ? 'AES-256' : 'WPA3'
  const gateway = `192.168.${10 + Math.floor(index / 10)}.1`
  const dns = '8.8.8.8'
  const signal = -45 - (index % 5) * 5
  const channel = index % 2 === 0 ? '5 GHz' : '2.4 GHz'
  return { ip, mac, port, latency, bandwidth, packetLoss, protocol, encryption, gateway, dns, signal, channel }
}

const APP_INFO = {
  name: 'AeroLogix Nova', version: '1.0.0', build: '2024-03-28',
  frontend: 'React 18 + Vite 6', backend: 'Node.js + Express',
  database: 'MySQL 8.0', mapProvider: 'OpenStreetMap (Leaflet)',
  aiRouting: 'A* + Haversine', apiBase: 'http://localhost:8080/api',
  station: 'Bangalore, Karnataka, India', coverage: '50 km radius', maxFleet: 20
}

export default function Settings() {
  const [drones, setDrones] = useState([])
  const [orders, setOrders] = useState([])
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState('network')
  const [expandedDrone, setExpandedDrone] = useState(null)
  const [config, setConfig] = useState({
    stationName: 'AeroLogix Nova HQ',
    stationAddress: 'No. 12, Tech Park Road, Whitefield, Bangalore - 560066',
    contactEmail: 'station@aerologixnova.com',
    contactPhone: '+91 98765 43210',
    operatingHours: '06:00 AM – 10:00 PM',
    maxPayload: '12', maxRange: '50', defaultSpeed: '60', alertBattery: '20',
  })

  useEffect(() => {
    droneAPI.getAll().then(r => setDrones(r.data)).catch(() => {})
    orderAPI.getAll().then(r => setOrders(r.data)).catch(() => {})
  }, [])

  const handleSave = () => { setSaved(true); setTimeout(() => setSaved(false), 2500) }

  const totalDelivered = orders.filter(o => o.status === 'DELIVERED').length
  const totalDist = orders.reduce((s, o) => s + (o.estimatedDistanceKm || 0), 0)

  const tabStyle = (t) => ({
    padding: '8px 20px', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, borderRadius: 6,
    background: activeTab === t ? 'rgba(0,200,255,0.15)' : 'transparent',
    color: activeTab === t ? '#00c8ff' : '#8899aa',
    borderBottom: activeTab === t ? '2px solid #00c8ff' : '2px solid transparent'
  })

  return (
    <div style={s.page}>
      <h2 style={{ color: '#00c8ff', marginBottom: 20, fontSize: 20 }}>⚙️ Settings — AeroLogix Nova</h2>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 22, borderBottom: '1px solid rgba(255,255,255,0.07)', paddingBottom: 0 }}>
        <button style={tabStyle('network')} onClick={() => setActiveTab('network')}>🌐 Drone Network</button>
        <button style={tabStyle('fleet')} onClick={() => setActiveTab('fleet')}>🚁 Fleet Details</button>
        <button style={tabStyle('station')} onClick={() => setActiveTab('station')}>🏢 Station Config</button>
        <button style={tabStyle('system')} onClick={() => setActiveTab('system')}>📊 System Stats</button>
        <button style={tabStyle('app')} onClick={() => setActiveTab('app')}>ℹ️ App Info</button>
      </div>

      {/* NETWORK TAB */}
      {activeTab === 'network' && (
        <div>
          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
            {[
              { icon: '📡', label: 'Connected Drones', value: drones.filter(d => d.status !== 'MAINTENANCE').length, color: '#00ff88' },
              { icon: '🔒', label: 'Encrypted Links', value: drones.length, color: '#00c8ff' },
              { icon: '⚡', label: 'Avg Latency', value: '14 ms', color: '#ffaa00' },
              { icon: '📶', label: 'Network Health', value: '98.2%', color: '#00ff88' },
            ].map((item, i) => (
              <div key={i} style={{ ...s.card, marginBottom: 0, textAlign: 'center', borderColor: `${item.color}33` }}>
                <div style={{ fontSize: 26, marginBottom: 6 }}>{item.icon}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: item.color }}>{item.value}</div>
                <div style={{ color: '#8899aa', fontSize: 12, marginTop: 4 }}>{item.label}</div>
              </div>
            ))}
          </div>

          {/* Per-drone network table */}
          <div style={s.card}>
            <div style={s.title}>🌐 Drone Network Configuration — All {drones.length} Drones</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(0,200,255,0.15)' }}>
                    {['Drone','IP Address','Port','Protocol','MAC Address','Latency','Bandwidth','Packet Loss','Encryption','Gateway','DNS','Signal','Channel','Status'].map(h => (
                      <th key={h} style={{ padding: '9px 10px', color: '#8899aa', fontSize: 10, textAlign: 'left', letterSpacing: 0.5, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {drones.map((d, i) => {
                    const net = getDroneNetwork(d, i)
                    const statusColor = d.status === 'AVAILABLE' ? '#00ff88' : d.status === 'IN_FLIGHT' ? '#00c8ff' : d.status === 'CHARGING' ? '#ffaa00' : '#ff4d6d'
                    return (
                      <tr key={d.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,200,255,0.04)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        onClick={() => setExpandedDrone(expandedDrone === d.id ? null : d.id)}>
                        <td style={{ padding: '9px 10px', fontWeight: 700, color: '#e0e6f0', whiteSpace: 'nowrap' }}>
                          <span style={{ marginRight: 6 }}>🚁</span>{d.name}
                        </td>
                        <td style={{ padding: '9px 10px' }}><span style={s.netVal}>{net.ip}</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={s.netVal}>{net.port}</span></td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={{ ...s.badge(net.protocol === 'MQTT' ? '#aa44ff' : net.protocol === 'TCP/IP' ? '#00c8ff' : '#ffaa00') }}>{net.protocol}</span>
                        </td>
                        <td style={{ padding: '9px 10px' }}><span style={{ ...s.netVal, fontSize: 11 }}>{net.mac}</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={{ color: net.latency < 20 ? '#00ff88' : '#ffaa00', fontWeight: 600 }}>{net.latency} ms</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={{ color: '#00c8ff', fontWeight: 600 }}>{net.bandwidth} Mbps</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={{ color: net.packetLoss === '0.0%' ? '#00ff88' : '#ffaa00', fontWeight: 600 }}>{net.packetLoss}</span></td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={s.badge('#00ff88')}>{net.encryption}</span>
                        </td>
                        <td style={{ padding: '9px 10px' }}><span style={s.netVal}>{net.gateway}</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={s.netVal}>{net.dns}</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={{ color: net.signal > -60 ? '#00ff88' : '#ffaa00', fontWeight: 600 }}>{net.signal} dBm</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={{ color: '#8899aa', fontSize: 11 }}>{net.channel}</span></td>
                        <td style={{ padding: '9px 10px' }}><span style={s.badge(statusColor)}>{d.status}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Expanded drone detail */}
          {expandedDrone && (() => {
            const d = drones.find(dr => dr.id === expandedDrone)
            const i = drones.findIndex(dr => dr.id === expandedDrone)
            if (!d) return null
            const net = getDroneNetwork(d, i)
            return (
              <div style={{ ...s.card, border: '1px solid rgba(0,200,255,0.3)', background: 'rgba(0,200,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <div style={s.title}>🚁 {d.name} — Full Network Details</div>
                  <button onClick={() => setExpandedDrone(null)} style={{ background: 'none', border: 'none', color: '#8899aa', cursor: 'pointer', fontSize: 18 }}>✕</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
                  {[
                    { label: 'IP Address', value: net.ip, icon: '🌐' },
                    { label: 'Port Number', value: net.port, icon: '🔌' },
                    { label: 'Protocol', value: net.protocol, icon: '📡' },
                    { label: 'MAC Address', value: net.mac, icon: '🔑' },
                    { label: 'Latency', value: `${net.latency} ms`, icon: '⚡' },
                    { label: 'Bandwidth', value: `${net.bandwidth} Mbps`, icon: '📶' },
                    { label: 'Packet Loss', value: net.packetLoss, icon: '📉' },
                    { label: 'Encryption', value: net.encryption, icon: '🔒' },
                    { label: 'Gateway', value: net.gateway, icon: '🔀' },
                    { label: 'DNS Server', value: net.dns, icon: '🗂️' },
                    { label: 'Signal Strength', value: `${net.signal} dBm`, icon: '📻' },
                    { label: 'Frequency', value: net.channel, icon: '📡' },
                  ].map((item, idx) => (
                    <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,200,255,0.1)', borderRadius: 8, padding: '12px 14px' }}>
                      <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1, marginBottom: 6 }}>{item.icon} {item.label.toUpperCase()}</div>
                      <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 14, fontFamily: 'monospace' }}>{item.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.15)', borderRadius: 8, display: 'flex', gap: 24, fontSize: 12 }}>
                  <span style={{ color: '#8899aa' }}>Connection: <b style={{ color: '#00ff88' }}>● ACTIVE</b></span>
                  <span style={{ color: '#8899aa' }}>Auth: <b style={{ color: '#00c8ff' }}>JWT Token</b></span>
                  <span style={{ color: '#8899aa' }}>API: <b style={{ color: '#00c8ff' }}>http://localhost:8080/api/drones/{d.id}</b></span>
                  <span style={{ color: '#8899aa' }}>Last Ping: <b style={{ color: '#00ff88' }}>Just now</b></span>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* FLEET TAB */}
      {activeTab === 'fleet' && (
        <div style={s.card}>
          <div style={s.title}>🚁 All Drone Details — AeroLogix Nova Fleet</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['#','Name','Model','Max Payload','Max Range','Battery','Status','Coordinates'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '9px 13px', color: '#8899aa', fontSize: 11, borderBottom: '1px solid rgba(255,255,255,0.08)', letterSpacing: 1 }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {drones.map((d, i) => {
                  const c = { AVAILABLE: '#00ff88', IN_FLIGHT: '#00c8ff', CHARGING: '#ffaa00', MAINTENANCE: '#ff4d6d' }
                  return (
                    <tr key={d.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '10px 13px', color: '#8899aa', fontSize: 12 }}>{i + 1}</td>
                      <td style={{ padding: '10px 13px', fontWeight: 700, fontSize: 13 }}>{d.name}</td>
                      <td style={{ padding: '10px 13px', color: '#8899aa', fontSize: 12 }}>{d.model}</td>
                      <td style={{ padding: '10px 13px', fontSize: 13 }}>{d.maxPayloadKg} kg</td>
                      <td style={{ padding: '10px 13px', fontSize: 13 }}>{d.maxRangeKm} km</td>
                      <td style={{ padding: '10px 13px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 50, height: 7, background: '#1a2340', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ width: `${d.batteryLevel}%`, height: '100%', borderRadius: 4, background: d.batteryLevel > 50 ? '#00ff88' : d.batteryLevel > 20 ? '#ffaa00' : '#ff4d6d' }} />
                          </div>
                          <span style={{ fontSize: 11, color: '#8899aa' }}>{d.batteryLevel}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 13px' }}><span style={s.badge(c[d.status] || '#8899aa')}>{d.status}</span></td>
                      <td style={{ padding: '10px 13px', fontSize: 11, color: '#8899aa', fontFamily: 'monospace' }}>
                        {(d.currentLat || 12.9716).toFixed(4)}, {(d.currentLng || 77.5946).toFixed(4)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STATION TAB */}
      {activeTab === 'station' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={s.card}>
            <div style={s.title}>🏢 Station Configuration</div>
            {[['stationName','Station Name'],['stationAddress','Address'],['contactEmail','Contact Email'],['contactPhone','Contact Phone'],['operatingHours','Operating Hours']].map(([key, label]) => (
              <div key={key} style={{ marginBottom: 14 }}>
                <label style={s.label}>{label.toUpperCase()}</label>
                <input style={s.input} value={config[key]} onChange={e => setConfig({ ...config, [key]: e.target.value })} />
              </div>
            ))}
            <button onClick={handleSave} style={s.btn('#00c8ff,#0066ff')}>{saved ? '✅ Saved!' : '💾 Save Changes'}</button>
          </div>
          <div style={s.card}>
            <div style={s.title}>🚁 Fleet Settings</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
              {[['maxPayload','Max Payload (kg)'],['maxRange','Max Range (km)'],['defaultSpeed','Default Speed (km/h)'],['alertBattery','Low Battery Alert (%)']].map(([key, label]) => (
                <div key={key}>
                  <label style={s.label}>{label.toUpperCase()}</label>
                  <input style={s.input} type="number" value={config[key]} onChange={e => setConfig({ ...config, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
              {[
                { label: 'Total Fleet', value: `${drones.length}/20`, color: '#00c8ff' },
                { label: 'Available', value: drones.filter(d => d.status === 'AVAILABLE').length, color: '#00ff88' },
                { label: 'Charging', value: drones.filter(d => d.status === 'CHARGING').length, color: '#ffaa00' },
              ].map((item, i) => (
                <div key={i} style={{ background: `${item.color}11`, border: `1px solid ${item.color}33`, borderRadius: 8, padding: '10px 14px', textAlign: 'center' }}>
                  <div style={{ color: item.color, fontWeight: 700, fontSize: 20 }}>{item.value}</div>
                  <div style={{ color: '#8899aa', fontSize: 11, marginTop: 2 }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM STATS TAB */}
      {activeTab === 'system' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={s.card}>
            <div style={s.title}>📊 Delivery Statistics</div>
            {[
              { label: 'Total Orders', value: orders.length, color: '#00c8ff' },
              { label: 'Delivered', value: totalDelivered, color: '#00ff88' },
              { label: 'Total Distance', value: `${totalDist.toFixed(1)} km`, color: '#ffaa00' },
              { label: 'Success Rate', value: orders.length ? `${Math.round((totalDelivered / orders.length) * 100)}%` : '—', color: '#00ff88' },
            ].map((item, i) => (
              <div key={i} style={s.row}>
                <span style={{ color: '#8899aa' }}>{item.label}</span>
                <span style={{ color: item.color, fontWeight: 700, fontSize: 16 }}>{item.value}</span>
              </div>
            ))}
            <div style={{ marginTop: 16 }}>
              <div style={{ color: '#8899aa', fontSize: 11, letterSpacing: 1, marginBottom: 8 }}>ORDER STATUS</div>
              {['PENDING','IN_FLIGHT','DELIVERED','CANCELLED'].map(status => {
                const count = orders.filter(o => o.status === status).length
                const pct = orders.length ? Math.round((count / orders.length) * 100) : 0
                const c = { PENDING: '#ffaa00', IN_FLIGHT: '#00c8ff', DELIVERED: '#00ff88', CANCELLED: '#ff4d6d' }
                return (
                  <div key={status} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                      <span style={{ color: c[status] }}>{status}</span>
                      <span style={{ color: '#8899aa' }}>{count}</span>
                    </div>
                    <div style={{ background: '#1a2340', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', borderRadius: 4, background: c[status] }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div style={s.card}>
            <div style={s.title}>🔌 API Connection Status</div>
            {[
              { label: 'Backend API', value: 'http://localhost:8080', status: '● ONLINE', color: '#00ff88' },
              { label: 'Database', value: 'MySQL @ localhost:3306', status: '● ONLINE', color: '#00ff88' },
              { label: 'Frontend', value: 'http://localhost:3000', status: '● ONLINE', color: '#00ff88' },
              { label: 'Map Service', value: 'OpenStreetMap CDN', status: '● ONLINE', color: '#00ff88' },
              { label: 'Auth Service', value: 'JWT / BCrypt', status: '● ACTIVE', color: '#00c8ff' },
            ].map((item, i) => (
              <div key={i} style={s.row}>
                <div>
                  <div style={{ color: '#e0e6f0', fontSize: 13 }}>{item.label}</div>
                  <div style={{ color: '#8899aa', fontSize: 11, fontFamily: 'monospace' }}>{item.value}</div>
                </div>
                <span style={s.badge(item.color)}>{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* APP INFO TAB */}
      {activeTab === 'app' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={s.card}>
            <div style={s.title}>ℹ️ Application Info</div>
            {[
              ['App Name', APP_INFO.name], ['Version', APP_INFO.version], ['Build Date', APP_INFO.build],
              ['Frontend', APP_INFO.frontend], ['Backend', APP_INFO.backend], ['Database', APP_INFO.database],
              ['Map Provider', APP_INFO.mapProvider], ['AI Routing', APP_INFO.aiRouting], ['API Base URL', APP_INFO.apiBase],
              ['Station', APP_INFO.station], ['Coverage', APP_INFO.coverage], ['Max Fleet', `${APP_INFO.maxFleet} drones`],
            ].map(([l, v]) => (
              <div key={l} style={s.row}>
                <span style={{ color: '#8899aa' }}>{l}</span>
                <span style={{ color: '#00c8ff', fontWeight: 600, fontSize: 12, fontFamily: 'monospace' }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ ...s.card, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: 'linear-gradient(135deg,rgba(0,200,255,0.06),rgba(0,100,255,0.04))' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🚁</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#00c8ff', marginBottom: 6 }}>AeroLogix Nova</div>
            <div style={{ color: '#8899aa', fontSize: 13, marginBottom: 16 }}>AI-Powered Drone Delivery Management System</div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              {['React 18','Vite 6','Node.js','MySQL','Leaflet','JWT'].map(tech => (
                <span key={tech} style={s.badge('#00c8ff')}>{tech}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
