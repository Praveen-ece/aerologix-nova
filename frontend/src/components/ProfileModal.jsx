import React, { useEffect, useState } from 'react'
import { droneAPI, orderAPI } from '../services/api.js'

const STATION = {
  name: 'AeroLogix Nova HQ',
  location: 'Bangalore, Karnataka, India',
  lat: 12.9716, lng: 77.5946,
  address: 'No. 12, Tech Park Road, Whitefield, Bangalore - 560066',
  contact: '+91 98765 43210',
  email: 'station@dronedelivery.com',
  operatingHours: '06:00 AM – 10:00 PM',
  established: '2024',
  chargingPads: 8,
  maxFleetSize: 20,
  coverageRadius: '50 km'
}

export default function ProfileModal({ onClose }) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [drones, setDrones] = useState([])
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('station')

  useEffect(() => {
    droneAPI.getAll().then(r => setDrones(r.data)).catch(() => {})
    orderAPI.getAll().then(r => setOrders(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const totalDelivered = orders.filter(o => o.status === 'DELIVERED').length
  const totalDistance = orders.reduce((s, o) => s + (o.estimatedDistanceKm || 0), 0)
  const avgBattery = drones.length ? Math.round(drones.reduce((s, d) => s + d.batteryLevel, 0) / drones.length) : 0

  const tabStyle = (t) => ({
    padding: '8px 20px', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, borderRadius: 6,
    background: tab === t ? 'rgba(0,200,255,0.15)' : 'transparent',
    color: tab === t ? '#00c8ff' : '#8899aa',
    borderBottom: tab === t ? '2px solid #00c8ff' : '2px solid transparent'
  })

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }} onClick={e => e.target === e.currentTarget && onClose()}>

      <div style={{
        width: 680, maxHeight: '88vh', background: '#0d1220',
        border: '1px solid rgba(0,200,255,0.25)', borderRadius: 16,
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        boxShadow: '0 0 60px rgba(0,200,255,0.12)'
      }}>

        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid rgba(0,200,255,0.12)',
          background: 'linear-gradient(135deg,rgba(0,200,255,0.08),rgba(0,100,255,0.06))',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'
        }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            {/* Avatar */}
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: 'linear-gradient(135deg,#00c8ff,#0066ff)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 700, color: '#fff',
              boxShadow: '0 0 20px rgba(0,200,255,0.4)'
            }}>
              {user.username?.[0]?.toUpperCase() || 'A'}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 18, color: '#e0e6f0' }}>{user.username}</div>
              <div style={{ color: '#8899aa', fontSize: 13 }}>{user.email}</div>
              <div style={{ marginTop: 4 }}>
                <span style={{ background: 'rgba(0,200,255,0.15)', color: '#00c8ff', padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                  {user.role}
                </span>
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'rgba(255,77,109,0.15)', border: '1px solid rgba(255,77,109,0.3)',
            color: '#ff4d6d', width: 30, height: 30, borderRadius: 8,
            cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', padding: '0 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', gap: 4 }}>
          <button style={tabStyle('station')} onClick={() => setTab('station')}>🏢 Station</button>
          <button style={tabStyle('fleet')} onClick={() => setTab('fleet')}>🚁 Fleet</button>
          <button style={tabStyle('stats')} onClick={() => setTab('stats')}>📊 Stats</button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>

          {/* STATION TAB */}
          {tab === 'station' && (
            <div>
              {/* Station header */}
              <div style={{
                background: 'linear-gradient(135deg,rgba(0,200,255,0.08),rgba(0,100,255,0.06))',
                border: '1px solid rgba(0,200,255,0.2)', borderRadius: 12, padding: 20, marginBottom: 20
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                  <div style={{ fontSize: 40 }}>🏢</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 18, color: '#e0e6f0' }}>{STATION.name}</div>
                    <div style={{ color: '#8899aa', fontSize: 13, marginTop: 2 }}>📍 {STATION.location}</div>
                  </div>
                  <div style={{ marginLeft: 'auto' }}>
                    <span style={{ background: 'rgba(0,255,136,0.15)', color: '#00ff88', padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>● OPERATIONAL</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {[
                    { icon: '📍', label: 'Address', value: STATION.address },
                    { icon: '📞', label: 'Contact', value: STATION.contact },
                    { icon: '📧', label: 'Email', value: STATION.email },
                    { icon: '🕐', label: 'Operating Hours', value: STATION.operatingHours },
                  ].map((item, i) => (
                    <div key={i} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '10px 14px' }}>
                      <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 4 }}>{item.icon} {item.label}</div>
                      <div style={{ color: '#e0e6f0', fontSize: 13, fontWeight: 500 }}>{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Station capabilities */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 20 }}>
                {[
                  { icon: '⚡', label: 'Charging Pads', value: STATION.chargingPads, color: '#ffaa00' },
                  { icon: '🚁', label: 'Max Fleet Size', value: STATION.maxFleetSize, color: '#00c8ff' },
                  { icon: '📡', label: 'Coverage Radius', value: STATION.coverageRadius, color: '#00ff88' },
                ].map((item, i) => (
                  <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${item.color}22`, borderRadius: 10, padding: '14px 16px', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, marginBottom: 6 }}>{item.icon}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: item.color }}>{item.value}</div>
                    <div style={{ color: '#8899aa', fontSize: 12, marginTop: 4 }}>{item.label}</div>
                  </div>
                ))}
              </div>

              {/* Coordinates */}
              <div style={{ background: 'rgba(0,200,255,0.05)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 10, padding: '14px 18px', display: 'flex', gap: 32 }}>
                <div>
                  <div style={{ color: '#8899aa', fontSize: 11, letterSpacing: 1 }}>LATITUDE</div>
                  <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 16, marginTop: 2 }}>{STATION.lat}°N</div>
                </div>
                <div>
                  <div style={{ color: '#8899aa', fontSize: 11, letterSpacing: 1 }}>LONGITUDE</div>
                  <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 16, marginTop: 2 }}>{STATION.lng}°E</div>
                </div>
                <div>
                  <div style={{ color: '#8899aa', fontSize: 11, letterSpacing: 1 }}>ESTABLISHED</div>
                  <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 16, marginTop: 2 }}>{STATION.established}</div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
                  <a href={`https://www.google.com/maps?q=${STATION.lat},${STATION.lng}`} target="_blank" rel="noreferrer" style={{
                    padding: '8px 16px', background: 'rgba(0,200,255,0.15)', border: '1px solid rgba(0,200,255,0.3)',
                    color: '#00c8ff', borderRadius: 8, textDecoration: 'none', fontSize: 13, fontWeight: 600
                  }}>🗺️ View on Maps</a>
                </div>
              </div>
            </div>
          )}

          {/* FLEET TAB */}
          {tab === 'fleet' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
                {drones.map(d => {
                  const color = d.status === 'AVAILABLE' ? '#00ff88' : d.status === 'IN_FLIGHT' ? '#00c8ff' : '#ffaa00'
                  return (
                    <div key={d.id} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${color}22`, borderRadius: 10, padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15 }}>🚁 {d.name}</div>
                          <div style={{ color: '#8899aa', fontSize: 12 }}>{d.model}</div>
                        </div>
                        <span style={{ background: `${color}22`, color, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{d.status}</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                        <div style={{ color: '#8899aa' }}>Max Payload: <b style={{ color: '#e0e6f0' }}>{d.maxPayloadKg} kg</b></div>
                        <div style={{ color: '#8899aa' }}>Max Range: <b style={{ color: '#e0e6f0' }}>{d.maxRangeKm} km</b></div>
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 11 }}>
                          <span style={{ color: '#8899aa' }}>Battery</span>
                          <span style={{ color: d.batteryLevel > 50 ? '#00ff88' : '#ffaa00' }}>{d.batteryLevel}%</span>
                        </div>
                        <div style={{ background: '#1a2340', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                          <div style={{ width: `${d.batteryLevel}%`, height: '100%', borderRadius: 4, background: d.batteryLevel > 50 ? '#00ff88' : d.batteryLevel > 20 ? '#ffaa00' : '#ff4d6d', transition: 'width 0.5s' }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* STATS TAB */}
          {tab === 'stats' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 14, marginBottom: 20 }}>
                {[
                  { icon: '📦', label: 'Total Orders', value: orders.length, color: '#00c8ff' },
                  { icon: '✅', label: 'Delivered', value: totalDelivered, color: '#00ff88' },
                  { icon: '📏', label: 'Total Distance', value: `${totalDistance.toFixed(1)} km`, color: '#ffaa00' },
                  { icon: '🔋', label: 'Avg Fleet Battery', value: `${avgBattery}%`, color: avgBattery > 50 ? '#00ff88' : '#ffaa00' },
                  { icon: '🚁', label: 'Active Drones', value: drones.filter(d => d.status !== 'MAINTENANCE').length, color: '#00c8ff' },
                  { icon: '✈️', label: 'In Flight Now', value: drones.filter(d => d.status === 'IN_FLIGHT').length, color: '#00c8ff' },
                ].map((item, i) => (
                  <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${item.color}22`, borderRadius: 10, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ fontSize: 32 }}>{item.icon}</div>
                    <div>
                      <div style={{ fontSize: 26, fontWeight: 700, color: item.color }}>{item.value}</div>
                      <div style={{ color: '#8899aa', fontSize: 12, marginTop: 2 }}>{item.label}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order status breakdown */}
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,200,255,0.12)', borderRadius: 10, padding: 18 }}>
                <div style={{ color: '#8899aa', fontSize: 12, letterSpacing: 1, marginBottom: 14 }}>ORDER STATUS BREAKDOWN</div>
                {['PENDING','ASSIGNED','IN_FLIGHT','DELIVERED','CANCELLED'].map(status => {
                  const count = orders.filter(o => o.status === status).length
                  const pct = orders.length ? Math.round((count / orders.length) * 100) : 0
                  const colors = { PENDING: '#ffaa00', ASSIGNED: '#00c8ff', IN_FLIGHT: '#00c8ff', DELIVERED: '#00ff88', CANCELLED: '#ff4d6d' }
                  return (
                    <div key={status} style={{ marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                        <span style={{ color: colors[status] }}>{status}</span>
                        <span style={{ color: '#8899aa' }}>{count} ({pct}%)</span>
                      </div>
                      <div style={{ background: '#1a2340', borderRadius: 4, height: 7, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 4, background: colors[status], transition: 'width 0.5s' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 24px', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)', fontSize: 12, color: '#8899aa', display: 'flex', justifyContent: 'space-between' }}>
          <span>🚁 AeroLogix Nova v1.0</span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  )
}
