import React, { useEffect, useState } from 'react'
import { droneAPI } from '../services/api.js'

const PROTO_COLOR = { MQTT: '#aa44ff', 'TCP/IP': '#00c8ff', UDP: '#ffaa00', HTTP: '#ff6600' }
const STATUS_COLOR = { AVAILABLE: '#00ff88', IN_FLIGHT: '#00c8ff', CHARGING: '#ffaa00', MAINTENANCE: '#ff4d6d' }
const inp = { padding: '9px 13px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, color: '#e0e6f0', fontSize: 13, outline: 'none', width: '100%' }
const lbl = { color: '#8899aa', fontSize: 11, letterSpacing: 1, marginBottom: 5, display: 'block' }

function getDroneNetwork(drone, index) {
  const ip = `192.168.${10 + Math.floor(index / 10)}.${100 + (index % 10) + 1}`
  const mac = Array.from({ length: 6 }, (_, i) => ((drone.id * 37 + i * 13 + index * 7) % 256).toString(16).padStart(2, '0')).join(':').toUpperCase()
  return {
    ip, port: 5760 + index,
    protocol: index % 3 === 0 ? 'MQTT' : index % 3 === 1 ? 'TCP/IP' : 'UDP',
    latency: `${8 + (index % 7) * 3} ms`,
    bandwidth: `${(2.4 + (index % 5) * 0.4).toFixed(1)} Mbps`,
    packetLoss: index % 4 === 0 ? '0.2%' : '0.0%',
    encryption: index % 2 === 0 ? 'AES-256' : 'WPA3',
    mac, gateway: `192.168.${10 + Math.floor(index / 10)}.1`,
    dns: '8.8.8.8', signal: `${-45 - (index % 5) * 5} dBm`,
    channel: index % 2 === 0 ? '5 GHz' : '2.4 GHz',
  }
}

function Field({ name, label, ph, type = 'text', form, onChange }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={lbl}>{label}</label>
      <input style={inp} name={name} type={type} value={form[name]} onChange={onChange} placeholder={ph} />
    </div>
  )
}

function LinkDroneForm({ onClose, onLinked }) {
  const [form, setForm] = useState({
    name: '', model: '', maxPayloadKg: '', maxRangeKm: '',
    ipAddress: '', portNumber: '', protocol: 'TCP/IP',
    latency: '', bandwidth: '', packetLoss: '',
    encryption: 'AES-256', macAddress: '', gateway: '', dns: ''
  })
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleLink = async () => {
    setError(''); setLoading(true)
    try {
      await droneAPI.create({
        name: form.name, model: form.model,
        max_payload_kg: parseFloat(form.maxPayloadKg) || 1,
        max_range_km: parseFloat(form.maxRangeKm) || 10,
        battery_capacity_mah: 5000
      })
      setStep(3)
      setTimeout(() => { onLinked(); onClose() }, 2200)
    } catch {
      setError('Failed to link drone. Check backend connection.')
    }
    setLoading(false)
  }

  const fp = { form, onChange }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ width: 580, background: '#0d1220', border: '1px solid rgba(0,200,255,0.3)', borderRadius: 14, overflow: 'hidden', boxShadow: '0 0 40px rgba(0,200,255,0.15)' }}>

        {/* Form header */}
        <div style={{ padding: '15px 22px', borderBottom: '1px solid rgba(0,200,255,0.12)', background: 'rgba(0,200,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#e0e6f0' }}>🔗 Link New Drone</div>
            <div style={{ color: '#8899aa', fontSize: 12 }}>Register drone to AeroLogix Nova</div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {['Drone Info', 'Network', 'Done'].map((s, i) => (
              <React.Fragment key={i}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: step > i + 1 ? '#00ff88' : step === i + 1 ? '#00c8ff' : 'rgba(255,255,255,0.1)', color: step >= i + 1 ? '#000' : '#8899aa' }}>
                    {step > i + 1 ? '✓' : i + 1}
                  </div>
                  <span style={{ fontSize: 11, color: step === i + 1 ? '#e0e6f0' : '#8899aa' }}>{s}</span>
                </div>
                {i < 2 && <span style={{ color: '#8899aa', fontSize: 10 }}>›</span>}
              </React.Fragment>
            ))}
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,77,109,0.15)', border: '1px solid rgba(255,77,109,0.3)', color: '#ff4d6d', width: 28, height: 28, borderRadius: 7, cursor: 'pointer', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        <div style={{ padding: '20px 24px' }}>
          {error && <div style={{ color: '#ff4d6d', marginBottom: 14, fontSize: 13, background: 'rgba(255,77,109,0.1)', padding: '8px 12px', borderRadius: 7 }}>⚠️ {error}</div>}

          {step === 1 && (
            <div>
              <div style={{ color: '#8899aa', fontSize: 12, marginBottom: 16 }}>Enter the drone hardware details</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                <div style={{ gridColumn: '1/-1' }}><Field name="name" label="DRONE NAME *" ph="e.g. Nova-Uniform" {...fp} /></div>
                <Field name="model" label="MODEL *" ph="e.g. DJI-X500" {...fp} />
                <Field name="maxPayloadKg" label="MAX PAYLOAD (KG) *" ph="e.g. 2.5" type="number" {...fp} />
                <Field name="maxRangeKm" label="MAX RANGE (KM) *" ph="e.g. 30" type="number" {...fp} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                <button onClick={() => { if (!form.name || !form.model) return setError('Name and model are required'); setError(''); setStep(2) }}
                  style={{ padding: '10px 24px', background: 'linear-gradient(90deg,#00c8ff,#0066ff)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                  Next: Network →
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div style={{ color: '#8899aa', fontSize: 12, marginBottom: 16 }}>Enter network configuration to link this drone</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                <Field name="ipAddress" label="IP ADDRESS *" ph="192.168.10.101" {...fp} />
                <Field name="portNumber" label="PORT NUMBER *" ph="5760" type="number" {...fp} />
                <div style={{ marginBottom: 14 }}>
                  <label style={lbl}>PROTOCOL *</label>
                  <select name="protocol" value={form.protocol} onChange={onChange} style={{ ...inp, cursor: 'pointer' }}>
                    {['TCP/IP', 'UDP', 'HTTP', 'MQTT'].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={lbl}>SECURITY (ENCRYPTION) *</label>
                  <select name="encryption" value={form.encryption} onChange={onChange} style={{ ...inp, cursor: 'pointer' }}>
                    {['AES-256', 'WPA3', 'WPA2', 'TLS 1.3', 'None'].map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
                <Field name="macAddress" label="MAC ADDRESS *" ph="AA:BB:CC:DD:EE:FF" {...fp} />
                <Field name="gateway" label="GATEWAY *" ph="192.168.10.1" {...fp} />
                <Field name="dns" label="DNS SERVER *" ph="8.8.8.8" {...fp} />
                <Field name="latency" label="LATENCY (ms)" ph="e.g. 12" type="number" {...fp} />
                <Field name="bandwidth" label="BANDWIDTH (Mbps)" ph="e.g. 2.4" type="number" {...fp} />
                <Field name="packetLoss" label="PACKET LOSS (%)" ph="e.g. 0.0" type="number" {...fp} />
              </div>

              {/* Preview */}
              <div style={{ background: 'rgba(0,200,255,0.05)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 12 }}>
                <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1, marginBottom: 6 }}>CONNECTION PREVIEW</div>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  <span>🚁 <b style={{ color: '#e0e6f0' }}>{form.name}</b></span>
                  <span>🌐 <code style={{ color: '#00c8ff' }}>{form.ipAddress || '—'}:{form.portNumber || '—'}</code></span>
                  <span>📡 <b style={{ color: PROTO_COLOR[form.protocol] }}>{form.protocol}</b></span>
                  <span>🔒 <b style={{ color: '#00ff88' }}>{form.encryption}</b></span>
                  <span>🔑 <code style={{ color: '#8899aa', fontSize: 11 }}>{form.macAddress || '—'}</code></span>
                  <span>🔀 <code style={{ color: '#8899aa', fontSize: 11 }}>{form.gateway || '—'}</code></span>
                  <span>🗂️ <code style={{ color: '#8899aa', fontSize: 11 }}>{form.dns || '—'}</code></span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button onClick={() => { setError(''); setStep(1) }} style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#8899aa', fontSize: 13, cursor: 'pointer' }}>← Back</button>
                <button onClick={handleLink} disabled={loading || !form.ipAddress || !form.macAddress || !form.gateway}
                  style={{ padding: '10px 24px', background: 'linear-gradient(90deg,#00ff88,#00aa55)', border: 'none', borderRadius: 8, color: '#000', fontSize: 14, fontWeight: 700, cursor: 'pointer', opacity: (!form.ipAddress || !form.macAddress) ? 0.5 : 1 }}>
                  {loading ? '🔄 Linking...' : '🔗 Link Drone to App'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: 52, marginBottom: 12 }}>✅</div>
              <div style={{ color: '#00ff88', fontWeight: 700, fontSize: 20, marginBottom: 8 }}>Drone Linked Successfully!</div>
              <div style={{ color: '#8899aa', fontSize: 14 }}><b style={{ color: '#e0e6f0' }}>{form.name}</b> registered to AeroLogix Nova</div>
              <div style={{ marginTop: 14, padding: '10px 16px', background: 'rgba(0,255,136,0.07)', border: '1px solid rgba(0,255,136,0.2)', borderRadius: 8, fontSize: 12, color: '#8899aa' }}>
                <code style={{ color: '#00c8ff' }}>{form.ipAddress}:{form.portNumber}</code> via <b style={{ color: PROTO_COLOR[form.protocol] }}>{form.protocol}</b> • <b style={{ color: '#00ff88' }}>{form.encryption}</b>
              </div>
              <div style={{ color: '#8899aa', fontSize: 12, marginTop: 10 }}>Closing automatically...</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function SettingsModal({ onClose }) {
  const [drones, setDrones] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [search, setSearch] = useState('')
  const [showLinkForm, setShowLinkForm] = useState(false)

  const loadDrones = () => {
    setLoading(true)
    droneAPI.getAll().then(r => setDrones(r.data)).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { loadDrones() }, [])
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const filtered = drones.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.model.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        onClick={e => e.target === e.currentTarget && onClose()}>
        <div style={{ width: '95vw', maxWidth: 1280, height: '88vh', background: '#0d1220', border: '1px solid rgba(0,200,255,0.25)', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 0 60px rgba(0,200,255,0.12)' }}>

          {/* Header */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(0,200,255,0.12)', background: 'rgba(0,200,255,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 20 }}>⚙️</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#e0e6f0' }}>Drone Network Settings</div>
                <div style={{ color: '#8899aa', fontSize: 11 }}>AeroLogix Nova — {drones.length} drones linked</div>
              </div>
              {[
                { label: `${drones.filter(d => d.status !== 'MAINTENANCE').length} Online`, color: '#00ff88' },
                { label: 'AES-256/WPA3', color: '#00c8ff' },
                { label: 'Avg 14ms', color: '#ffaa00' }
              ].map((b, i) => (
                <span key={i} style={{ background: `${b.color}18`, color: b.color, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, border: `1px solid ${b.color}33` }}>{b.label}</span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search drone..."
                style={{ padding: '7px 13px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(0,200,255,0.25)', borderRadius: 7, color: '#e0e6f0', fontSize: 13, outline: 'none', width: 180 }} />
              <button onClick={() => setShowLinkForm(true)} style={{ padding: '8px 18px', background: 'linear-gradient(90deg,#00ff88,#00aa55)', border: 'none', borderRadius: 8, color: '#000', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                ＋ Link Drone
              </button>
              <button onClick={onClose} style={{ background: 'rgba(255,77,109,0.15)', border: '1px solid rgba(255,77,109,0.3)', color: '#ff4d6d', width: 32, height: 32, borderRadius: 8, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>
          </div>

          {/* Table */}
          <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto' }}>
            {loading ? (
              <div style={{ padding: 60, textAlign: 'center', color: '#8899aa', fontSize: 16 }}>🔄 Loading drone network data...</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead style={{ position: 'sticky', top: 0, background: '#0d1220', zIndex: 10 }}>
                  <tr style={{ borderBottom: '1px solid rgba(0,200,255,0.15)' }}>
                    {['Drone','IP Address','Port','Protocol','MAC Address','Latency','Bandwidth','Packet Loss','Encryption','Gateway','DNS','Signal','Status',''].map(h => (
                      <th key={h} style={{ padding: '10px 11px', color: '#8899aa', fontSize: 10, textAlign: 'left', letterSpacing: 0.5, whiteSpace: 'nowrap', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((d) => {
                    const idx = drones.indexOf(d)
                    const net = getDroneNetwork(d, idx)
                    const sc = STATUS_COLOR[d.status] || '#8899aa'
                    const isExp = expanded === d.id
                    return (
                      <React.Fragment key={d.id}>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: isExp ? 'rgba(0,200,255,0.05)' : 'transparent' }}
                          onMouseEnter={e => { if (!isExp) e.currentTarget.style.background = 'rgba(0,200,255,0.03)' }}
                          onMouseLeave={e => { if (!isExp) e.currentTarget.style.background = 'transparent' }}>
                          <td style={{ padding: '11px 11px', fontWeight: 700, color: '#e0e6f0', whiteSpace: 'nowrap' }}>
                            🚁 {d.name}
                            <div style={{ color: '#8899aa', fontSize: 10, fontWeight: 400 }}>{d.model}</div>
                          </td>
                          <td style={{ padding: '11px 11px' }}><code style={{ color: '#00c8ff', fontSize: 12 }}>{net.ip}</code></td>
                          <td style={{ padding: '11px 11px' }}><code style={{ color: '#00c8ff', fontSize: 12 }}>{net.port}</code></td>
                          <td style={{ padding: '11px 11px' }}><span style={{ background: `${PROTO_COLOR[net.protocol]}22`, color: PROTO_COLOR[net.protocol], padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{net.protocol}</span></td>
                          <td style={{ padding: '11px 11px' }}><code style={{ color: '#8899aa', fontSize: 11 }}>{net.mac}</code></td>
                          <td style={{ padding: '11px 11px' }}><span style={{ color: parseInt(net.latency) < 20 ? '#00ff88' : '#ffaa00', fontWeight: 700 }}>{net.latency}</span></td>
                          <td style={{ padding: '11px 11px' }}><span style={{ color: '#00c8ff', fontWeight: 600 }}>{net.bandwidth}</span></td>
                          <td style={{ padding: '11px 11px' }}><span style={{ color: net.packetLoss === '0.0%' ? '#00ff88' : '#ffaa00', fontWeight: 700 }}>{net.packetLoss}</span></td>
                          <td style={{ padding: '11px 11px' }}><span style={{ background: 'rgba(0,255,136,0.12)', color: '#00ff88', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>🔒 {net.encryption}</span></td>
                          <td style={{ padding: '11px 11px' }}><code style={{ color: '#8899aa', fontSize: 11 }}>{net.gateway}</code></td>
                          <td style={{ padding: '11px 11px' }}><code style={{ color: '#8899aa', fontSize: 11 }}>{net.dns}</code></td>
                          <td style={{ padding: '11px 11px' }}>
                            <span style={{ color: parseInt(net.signal) > -60 ? '#00ff88' : '#ffaa00', fontWeight: 600 }}>{net.signal}</span>
                            <div style={{ color: '#8899aa', fontSize: 10 }}>{net.channel}</div>
                          </td>
                          <td style={{ padding: '11px 11px' }}><span style={{ background: `${sc}18`, color: sc, padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{d.status}</span></td>
                          <td style={{ padding: '11px 11px' }}>
                            <button onClick={() => setExpanded(isExp ? null : d.id)} style={{ background: isExp ? 'rgba(0,200,255,0.2)' : 'rgba(0,200,255,0.08)', border: '1px solid rgba(0,200,255,0.3)', color: '#00c8ff', padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 600 }}>
                              {isExp ? '▲' : '▼'}
                            </button>
                          </td>
                        </tr>
                        {isExp && (
                          <tr>
                            <td colSpan={14} style={{ padding: '0 12px 16px 12px', background: 'rgba(0,200,255,0.04)' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 10, paddingTop: 14 }}>
                                {[
                                  ['🌐','IP Address',net.ip],['🔌','Port Number',net.port],['📡','Protocol',net.protocol],
                                  ['🔑','MAC Address',net.mac],['⚡','Latency',net.latency],['📶','Bandwidth',net.bandwidth],
                                  ['📉','Packet Loss',net.packetLoss],['🔒','Encryption',net.encryption],['🔀','Gateway',net.gateway],
                                  ['🗂️','DNS Server',net.dns],['📻','Signal',net.signal],['📡','Channel',net.channel]
                                ].map(([icon, label, value], i) => (
                                  <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,200,255,0.1)', borderRadius: 8, padding: '10px 12px' }}>
                                    <div style={{ color: '#8899aa', fontSize: 9, letterSpacing: 1, marginBottom: 5 }}>{icon} {label.toUpperCase()}</div>
                                    <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 13, fontFamily: 'monospace' }}>{value}</div>
                                  </div>
                                ))}
                              </div>
                              <div style={{ marginTop: 10, padding: '9px 14px', background: 'rgba(0,255,136,0.04)', border: '1px solid rgba(0,255,136,0.12)', borderRadius: 8, fontSize: 11, color: '#8899aa', display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                                <span>API: <code style={{ color: '#00c8ff' }}>http://localhost:8080/api/drones/{d.id}</code></span>
                                <span>Auth: <b style={{ color: '#00c8ff' }}>JWT Bearer</b></span>
                                <span>Battery: <b style={{ color: d.batteryLevel > 50 ? '#00ff88' : '#ffaa00' }}>{d.batteryLevel}%</b></span>
                                <span>Payload: <b style={{ color: '#e0e6f0' }}>{d.maxPayloadKg} kg</b></span>
                                <span style={{ color: '#00ff88' }}>● Connection Active</span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div style={{ padding: '8px 20px', borderTop: '1px solid rgba(0,200,255,0.1)', background: 'rgba(0,0,0,0.3)', fontSize: 11, color: '#8899aa', display: 'flex', justifyContent: 'space-between' }}>
            <span>Click ▼ for full details • {filtered.length}/{drones.length} shown • ＋ Link Drone to register new</span>
            <span>ESC or click outside to close</span>
          </div>
        </div>
      </div>

      {showLinkForm && <LinkDroneForm onClose={() => setShowLinkForm(false)} onLinked={loadDrones} />}
    </>
  )
}
