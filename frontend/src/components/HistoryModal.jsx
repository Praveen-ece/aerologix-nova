import React, { useEffect, useState } from 'react'
import { orderAPI } from '../services/api.js'

const STATUS_COLOR = { DELIVERED: '#00ff88', IN_FLIGHT: '#00c8ff', PENDING: '#ffaa00', ASSIGNED: '#00c8ff', CANCELLED: '#ff4d6d' }
const badge = (s) => { const c = STATUS_COLOR[s] || '#8899aa'; return { background: `${c}22`, color: c, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700 } }
const fmt = (dt) => dt ? new Date(dt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

export default function HistoryModal({ onClose }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('newest')

  useEffect(() => {
    orderAPI.getHistory().then(r => setOrders(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const filtered = orders
    .filter(o => filter === 'ALL' || o.status === filter)
    .filter(o => !search || String(o.id).includes(search) || (o.deliveryAddress || '').toLowerCase().includes(search.toLowerCase()) || (o.drone?.name || '').toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sortBy === 'newest' ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.createdAt) - new Date(b.createdAt))

  const totalDelivered = orders.filter(o => o.status === 'DELIVERED').length
  const totalDist = orders.reduce((s, o) => s + (o.estimatedDistanceKm || 0), 0)
  const totalWeight = orders.reduce((s, o) => s + (o.packageWeightKg || 0), 0)
  const successRate = orders.length ? Math.round((totalDelivered / orders.length) * 100) : 0

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ width: '93vw', maxWidth: 1200, height: '88vh', background: '#0d1220', border: '1px solid rgba(0,200,255,0.25)', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 0 60px rgba(0,200,255,0.12)' }}>

        {/* Header */}
        <div style={{ padding: '14px 22px', borderBottom: '1px solid rgba(0,200,255,0.12)', background: 'rgba(0,200,255,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 22 }}>📋</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#e0e6f0' }}>Delivery History</div>
              <div style={{ color: '#8899aa', fontSize: 11 }}>Last 30 days — {orders.length} orders</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search order, drone, address..."
              style={{ padding: '7px 13px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(0,200,255,0.25)', borderRadius: 7, color: '#e0e6f0', fontSize: 13, outline: 'none', width: 230 }} />
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}
              style={{ padding: '7px 12px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 7, color: '#e0e6f0', fontSize: 12, outline: 'none', cursor: 'pointer' }}>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
            <button onClick={onClose} style={{ background: 'rgba(255,77,109,0.15)', border: '1px solid rgba(255,77,109,0.3)', color: '#ff4d6d', width: 32, height: 32, borderRadius: 8, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', borderBottom: '1px solid rgba(0,200,255,0.1)' }}>
          {[
            { icon: '📦', label: 'Total Orders', value: orders.length, color: '#00c8ff' },
            { icon: '✅', label: 'Delivered', value: totalDelivered, color: '#00ff88' },
            { icon: '📏', label: 'Total Distance', value: `${totalDist.toFixed(1)} km`, color: '#ffaa00' },
            { icon: '⚖️', label: 'Total Weight', value: `${totalWeight.toFixed(1)} kg`, color: '#aa44ff' },
            { icon: '🎯', label: 'Success Rate', value: `${successRate}%`, color: successRate > 80 ? '#00ff88' : '#ffaa00' },
          ].map((item, i) => (
            <div key={i} style={{ padding: '14px 20px', borderRight: i < 4 ? '1px solid rgba(0,200,255,0.08)' : 'none', background: 'rgba(255,255,255,0.02)', textAlign: 'center' }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>{item.icon}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: item.color }}>{item.value}</div>
              <div style={{ color: '#8899aa', fontSize: 11, marginTop: 2 }}>{item.label}</div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 6, padding: '10px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.15)', flexWrap: 'wrap' }}>
          {['ALL', 'DELIVERED', 'IN_FLIGHT', 'PENDING', 'CANCELLED'].map(f => {
            const count = f === 'ALL' ? orders.length : orders.filter(o => o.status === f).length
            const c = STATUS_COLOR[f] || '#8899aa'
            const active = filter === f
            return (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '5px 14px', borderRadius: 20, border: `1px solid ${active ? c : c + '44'}`,
                cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: active ? c : `${c}15`,
                color: active ? '#000' : c
              }}>{f} ({count})</button>
            )
          })}
        </div>

        {/* Table */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: '#8899aa', fontSize: 16 }}>🔄 Loading history...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center', color: '#8899aa' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
              <div style={{ fontSize: 15 }}>No orders found</div>
              <div style={{ fontSize: 12, marginTop: 6 }}>Try a different filter or create new orders</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead style={{ position: 'sticky', top: 0, background: '#0d1220', zIndex: 10 }}>
                <tr style={{ borderBottom: '1px solid rgba(0,200,255,0.12)' }}>
                  {['Order #', 'Date', 'Drone', 'Pickup', 'Delivery', 'Weight', 'Distance', 'Battery Used', 'Status', 'Delivered At'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', color: '#8899aa', fontSize: 11, textAlign: 'left', letterSpacing: 0.5, whiteSpace: 'nowrap', fontWeight: 700 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((o, i) => (
                  <tr key={o.id}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,200,255,0.05)'}
                    onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)'}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#00c8ff' }}>#{o.id}</td>
                    <td style={{ padding: '12px 14px', color: '#8899aa', fontSize: 12, whiteSpace: 'nowrap' }}>{fmt(o.createdAt)}</td>
                    <td style={{ padding: '12px 14px' }}>
                      {o.drone
                        ? <div><div style={{ fontWeight: 600, color: '#e0e6f0' }}>🚁 {o.drone.name}</div><div style={{ color: '#8899aa', fontSize: 11 }}>{o.drone.model}</div></div>
                        : <span style={{ color: '#8899aa' }}>—</span>}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#8899aa', fontSize: 12, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {o.pickupAddress || `${o.pickupLat?.toFixed(3)}, ${o.pickupLng?.toFixed(3)}`}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#8899aa', fontSize: 12, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {o.deliveryAddress || `${o.deliveryLat?.toFixed(3)}, ${o.deliveryLng?.toFixed(3)}`}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#e0e6f0' }}>{o.packageWeightKg} kg</td>
                    <td style={{ padding: '12px 14px', color: '#00c8ff', fontWeight: 600 }}>{o.estimatedDistanceKm?.toFixed(1)} km</td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 40, height: 6, background: '#1a2340', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, o.estimatedBatteryUsage || 0)}%`, height: '100%', borderRadius: 3, background: '#ffaa00' }} />
                        </div>
                        <span style={{ color: '#ffaa00', fontSize: 12 }}>{o.estimatedBatteryUsage}%</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px' }}><span style={badge(o.status)}>{o.status}</span></td>
                    <td style={{ padding: '12px 14px', fontSize: 12, whiteSpace: 'nowrap' }}>
                      {o.status === 'DELIVERED'
                        ? <span style={{ color: '#00ff88' }}>{fmt(o.deliveredAt)}</span>
                        : <span style={{ color: '#8899aa' }}>—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '9px 22px', borderTop: '1px solid rgba(0,200,255,0.1)', background: 'rgba(0,0,0,0.3)', fontSize: 11, color: '#8899aa', display: 'flex', justifyContent: 'space-between' }}>
          <span>Showing {filtered.length} of {orders.length} orders • Last 30 days data</span>
          <span>ESC or click outside to close</span>
        </div>
      </div>
    </div>
  )
}
