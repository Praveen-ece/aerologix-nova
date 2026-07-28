import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { droneAPI, orderAPI } from '../services/api.js'

const s = {
  page: { padding: 24, maxWidth: 1100, margin: '0 auto' },
  card: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 12, padding: 24, marginBottom: 20 },
  title: { fontSize: 16, fontWeight: 700, color: '#00c8ff', marginBottom: 18 },
  row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 },
  label: { display: 'block', color: '#8899aa', fontSize: 11, marginBottom: 5, letterSpacing: 1 },
  input: { width: '100%', padding: '10px 13px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, color: '#e0e6f0', fontSize: 13, outline: 'none' },
  btn: (c) => ({ padding: '11px 24px', background: `linear-gradient(90deg,${c})`, border: 'none', borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', marginRight: 10 }),
  droneCard: (sel) => ({ border: `1px solid ${sel ? '#00c8ff' : 'rgba(0,200,255,0.12)'}`, background: sel ? 'rgba(0,200,255,0.07)' : 'rgba(255,255,255,0.02)', borderRadius: 10, padding: 14, cursor: 'pointer', marginBottom: 10, transition: 'all 0.2s' }),
  info: { background: 'rgba(0,200,255,0.07)', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, padding: 14 },
  badge: (ok) => ({ background: ok ? 'rgba(0,255,136,0.15)' : 'rgba(255,77,109,0.15)', color: ok ? '#00ff88' : '#ff4d6d', padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600 })
}

export default function NewOrder() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({ packageWeightKg: '', pickupLat: '12.9716', pickupLng: '77.5946', deliveryLat: '12.9352', deliveryLng: '77.6245', pickupAddress: '', deliveryAddress: '' })
  const [drones, setDrones] = useState([])
  const [selectedDrone, setSelectedDrone] = useState(null)
  const [estimate, setEstimate] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mapMode, setMapMode] = useState(null) // 'pickup' or 'delivery'
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const pickupMarkerRef = useRef(null)
  const deliveryMarkerRef = useRef(null)
  const routeLineRef = useRef(null)

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  // Init map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current || !window.L) return
    const L = window.L

    const map = L.map(mapRef.current).setView([12.9716, 77.5946], 12)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Esri', maxZoom: 19
    }).addTo(map)

    // Initial pickup marker
    const pm = L.marker([12.9716, 77.5946], {
      draggable: true,
      icon: L.divIcon({ html: '<div style="font-size:26px">🏭</div>', className: '', iconAnchor: [13, 13] })
    }).addTo(map).bindPopup('📦 Pickup Point')
    pm.on('dragend', e => {
      const { lat, lng } = e.target.getLatLng()
      setForm(f => ({ ...f, pickupLat: lat.toFixed(6), pickupLng: lng.toFixed(6) }))
      updateRouteLine()
    })
    pickupMarkerRef.current = pm

    // Initial delivery marker
    const dm = L.marker([12.9352, 77.6245], {
      draggable: true,
      icon: L.divIcon({ html: '<div style="font-size:26px">🏁</div>', className: '', iconAnchor: [13, 13] })
    }).addTo(map).bindPopup('🎯 Delivery Point')
    dm.on('dragend', e => {
      const { lat, lng } = e.target.getLatLng()
      setForm(f => ({ ...f, deliveryLat: lat.toFixed(6), deliveryLng: lng.toFixed(6) }))
      updateRouteLine()
    })
    deliveryMarkerRef.current = dm

    // Route line
    const rl = L.polyline([[12.9716, 77.5946], [12.9352, 77.6245]], {
      color: '#00c8ff', weight: 3, dashArray: '8,6'
    }).addTo(map)
    routeLineRef.current = rl

    // Click on map to set point
    map.on('click', e => {
      setMapMode(mode => {
        if (mode === 'pickup') {
          pickupMarkerRef.current?.setLatLng(e.latlng)
          setForm(f => ({ ...f, pickupLat: e.latlng.lat.toFixed(6), pickupLng: e.latlng.lng.toFixed(6) }))
          updateRouteLine()
          return null
        } else if (mode === 'delivery') {
          deliveryMarkerRef.current?.setLatLng(e.latlng)
          setForm(f => ({ ...f, deliveryLat: e.latlng.lat.toFixed(6), deliveryLng: e.latlng.lng.toFixed(6) }))
          updateRouteLine()
          return null
        }
        return mode
      })
    })

    mapInstanceRef.current = map
  }, [])

  const updateRouteLine = () => {
    if (!routeLineRef.current || !pickupMarkerRef.current || !deliveryMarkerRef.current) return
    routeLineRef.current.setLatLngs([
      pickupMarkerRef.current.getLatLng(),
      deliveryMarkerRef.current.getLatLng()
    ])
  }

  // Update markers when form coords change manually
  useEffect(() => {
    if (!pickupMarkerRef.current || !deliveryMarkerRef.current) return
    const pLat = parseFloat(form.pickupLat), pLng = parseFloat(form.pickupLng)
    const dLat = parseFloat(form.deliveryLat), dLng = parseFloat(form.deliveryLng)
    if (!isNaN(pLat) && !isNaN(pLng)) pickupMarkerRef.current.setLatLng([pLat, pLng])
    if (!isNaN(dLat) && !isNaN(dLng)) deliveryMarkerRef.current.setLatLng([dLat, dLng])
    if (!isNaN(pLat) && !isNaN(dLat)) {
      routeLineRef.current?.setLatLngs([[pLat, pLng], [dLat, dLng]])
    }
  }, [form.pickupLat, form.pickupLng, form.deliveryLat, form.deliveryLng])

  const findDrones = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const [dr, est] = await Promise.all([
        droneAPI.getSuitable(form.packageWeightKg),
        orderAPI.calcDistance(form.pickupLat, form.pickupLng, form.deliveryLat, form.deliveryLng, form.packageWeightKg)
      ])
      setDrones(dr.data); setEstimate(est.data); setStep(2)
    } catch { setError('Failed. Check coordinates and weight.') }
    setLoading(false)
  }

  const placeOrder = async () => {
    if (!selectedDrone) return setError('Select a drone first')
    setLoading(true)
    try {
      const data = { ...form, packageWeightKg: +form.packageWeightKg, pickupLat: +form.pickupLat, pickupLng: +form.pickupLng, deliveryLat: +form.deliveryLat, deliveryLng: +form.deliveryLng, customer: { id: user.id } }
      const res = await orderAPI.create(data)
      await orderAPI.assignDrone(res.data.id, selectedDrone.id)
      
      // Ask user if they want autonomous delivery
      const executeAutonomous = window.confirm(
        `🚁 Order created successfully!\n\n` +
        `Order ID: ${res.data.id}\n` +
        `Drone: ${selectedDrone.name} (${selectedDrone.model})\n\n` +
        `Would you like to execute AUTONOMOUS DELIVERY now?\n` +
        `✅ YES - Drone will automatically takeoff, fly route, and deliver\n` +
        `❌ NO - Manual control required`
      );

      if (executeAutonomous) {
        setLoading(true)
        try {
          console.log(`🚀 Starting autonomous delivery for order ${res.data.id}`)
          const autonomousResult = await orderAPI.executeAutonomousDelivery(res.data.id)
          
          alert(
            `🎯 AUTONOMOUS DELIVERY COMPLETED! 🎯\n\n` +
            `Order #${res.data.id} delivered successfully!\n` +
            `Drone: ${autonomousResult.data.droneId}\n` +
            `Waypoints: ${autonomousResult.data.waypoints}\n` +
            `Status: ${autonomousResult.data.deliveryStatus}\n\n` +
            `✅ Package delivered autonomously!`
          )
          
          // Navigate to tracking to show completed delivery
          navigate(`/tracking?order=${res.data.id}`)
          
        } catch (autonomousError) {
          console.error('Autonomous delivery failed:', autonomousError)
          alert(
            `⚠️ AUTONOMOUS DELIVERY FAILED\n\n` +
            `Error: ${autonomousError.response?.data?.message || autonomousError.message}\n\n` +
            `Order created but requires manual control.\n` +
            `Please use the Dashboard to control the drone manually.`
          )
          await orderAPI.updateStatus(res.data.id, 'ASSIGNED')
          navigate('/dashboard')
        }
      } else {
        // Manual control mode
        await orderAPI.updateStatus(res.data.id, 'ASSIGNED')
        navigate('/dashboard')
      }
      navigate(`/tracking/${res.data.id}`)
    } catch { setError('Failed to place order.') }
    setLoading(false)
  }

  const stepLabel = ['Order & Map', 'Select Drone', 'Confirm']

  return (
    <div style={s.page}>
      <h2 style={{ color: '#00c8ff', marginBottom: 20, fontSize: 20 }}>📦 New Delivery Order</h2>

      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
        {stepLabel.map((label, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, background: step > i + 1 ? '#00ff88' : step === i + 1 ? '#00c8ff' : 'rgba(255,255,255,0.1)', color: step >= i + 1 ? '#000' : '#8899aa' }}>
              {step > i + 1 ? '✓' : i + 1}
            </div>
            <span style={{ color: step === i + 1 ? '#e0e6f0' : '#8899aa', fontSize: 13 }}>{label}</span>
            {i < 2 && <span style={{ color: '#8899aa' }}>›</span>}
          </div>
        ))}
      </div>

      {/* STEP 1 */}
      {step === 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Form */}
          <div style={s.card}>
            <div style={s.title}>📋 Order Details</div>
            <form onSubmit={findDrones}>
              {error && <div style={{ color: '#ff4d6d', marginBottom: 12, fontSize: 13 }}>{error}</div>}
              <div style={{ marginBottom: 14 }}>
                <label style={s.label}>PACKAGE WEIGHT (KG)</label>
                <input style={s.input} name="packageWeightKg" type="number" step="0.1" min="0.1" value={form.packageWeightKg} onChange={handle} required placeholder="e.g. 2.5" />
              </div>
              <div style={s.row2}>
                <div><label style={s.label}>PICKUP ADDRESS</label><input style={s.input} name="pickupAddress" value={form.pickupAddress} onChange={handle} placeholder="Warehouse / Store" /></div>
                <div><label style={s.label}>DELIVERY ADDRESS</label><input style={s.input} name="deliveryAddress" value={form.deliveryAddress} onChange={handle} placeholder="Customer address" /></div>
              </div>
              <div style={s.row2}>
                <div><label style={s.label}>PICKUP LAT</label><input style={s.input} name="pickupLat" type="number" step="any" value={form.pickupLat} onChange={handle} required /></div>
                <div><label style={s.label}>PICKUP LNG</label><input style={s.input} name="pickupLng" type="number" step="any" value={form.pickupLng} onChange={handle} required /></div>
              </div>
              <div style={s.row2}>
                <div><label style={s.label}>DELIVERY LAT</label><input style={s.input} name="deliveryLat" type="number" step="any" value={form.deliveryLat} onChange={handle} required /></div>
                <div><label style={s.label}>DELIVERY LNG</label><input style={s.input} name="deliveryLng" type="number" step="any" value={form.deliveryLng} onChange={handle} required /></div>
              </div>
              <button style={s.btn('#00c8ff,#0066ff')} type="submit" disabled={loading}>
                {loading ? 'Searching...' : '🔍 Find Drones →'}
              </button>
            </form>
          </div>

          {/* Map picker */}
          <div style={{ ...s.card, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(0,200,255,0.1)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: '#e0e6f0', fontSize: 13, fontWeight: 600 }}>🗺️ Click map to set points</span>
              <button onClick={() => setMapMode(m => m === 'pickup' ? null : 'pickup')} style={{
                padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: mapMode === 'pickup' ? '#00ff88' : 'rgba(0,255,136,0.15)',
                color: mapMode === 'pickup' ? '#000' : '#00ff88'
              }}>🏭 Set Pickup</button>
              <button onClick={() => setMapMode(m => m === 'delivery' ? null : 'delivery')} style={{
                padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: mapMode === 'delivery' ? '#ff4d6d' : 'rgba(255,77,109,0.15)',
                color: mapMode === 'delivery' ? '#fff' : '#ff4d6d'
              }}>🏁 Set Delivery</button>
              {mapMode && <span style={{ color: '#ffaa00', fontSize: 12 }}>👆 Click on map to place {mapMode} point</span>}
            </div>
            <div ref={mapRef} style={{ height: 380 }} />
            <div style={{ padding: '8px 16px', background: 'rgba(0,0,0,0.3)', fontSize: 11, color: '#8899aa', display: 'flex', gap: 16 }}>
              <span>🏭 Drag pickup marker</span>
              <span>🏁 Drag delivery marker</span>
              <span style={{ color: '#00c8ff' }}>╌╌ Route preview</span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div style={s.card}>
          <div style={s.title}>🚁 Select Drone for Delivery</div>
          {estimate && (
            <div style={{ ...s.info, marginBottom: 18, display: 'flex', gap: 28, flexWrap: 'wrap' }}>
              <div><div style={{ color: '#8899aa', fontSize: 11 }}>DISTANCE</div><div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 22 }}>{estimate.distanceKm?.toFixed(1)} km</div></div>
              <div><div style={{ color: '#8899aa', fontSize: 11 }}>EST. TIME</div><div style={{ color: '#00ff88', fontWeight: 700, fontSize: 22 }}>{estimate.estimatedTimeMin?.toFixed(0)} min</div></div>
              <div><div style={{ color: '#8899aa', fontSize: 11 }}>BATTERY NEEDED</div><div style={{ color: '#ffaa00', fontWeight: 700, fontSize: 22 }}>{estimate.batteryUsage}%</div></div>
              <div><div style={{ color: '#8899aa', fontSize: 11 }}>PAYLOAD</div><div style={{ color: '#e0e6f0', fontWeight: 700, fontSize: 22 }}>{form.packageWeightKg} kg</div></div>
            </div>
          )}
          {drones.length === 0
            ? <div style={{ color: '#ff4d6d', padding: 16 }}>⚠️ No suitable drones available. Try lighter payload or wait for charging.</div>
            : drones.map(d => {
                const ok = d.batteryLevel >= (estimate?.batteryUsage || 0)
                return (
                  <div key={d.id} style={s.droneCard(selectedDrone?.id === d.id)} onClick={() => ok && setSelectedDrone(d)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div><span style={{ fontWeight: 700 }}>🚁 {d.name}</span><span style={{ color: '#8899aa', marginLeft: 10, fontSize: 12 }}>{d.model}</span></div>
                      <span style={s.badge(ok)}>{ok ? '✓ CAN DELIVER' : '✗ LOW BATTERY'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 20, marginTop: 8, fontSize: 12 }}>
                      <span>📦 Max: <b style={{ color: '#00c8ff' }}>{d.maxPayloadKg} kg</b></span>
                      <span>📡 Range: <b style={{ color: '#00c8ff' }}>{d.maxRangeKm} km</b></span>
                      <span>🔋 Battery: <b style={{ color: d.batteryLevel > 50 ? '#00ff88' : '#ffaa00' }}>{d.batteryLevel}%</b></span>
                    </div>
                  </div>
                )
              })
          }
          <div style={{ marginTop: 14 }}>
            <button style={s.btn('#8899aa,#556677')} onClick={() => setStep(1)}>← Back</button>
            <button style={s.btn('#00c8ff,#0066ff')} onClick={() => selectedDrone && setStep(3)} disabled={!selectedDrone}>Continue →</button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && selectedDrone && (
        <div style={s.card}>
          <div style={s.title}>✅ Confirm & Launch</div>
          {error && <div style={{ color: '#ff4d6d', marginBottom: 12 }}>{error}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={s.info}>
              <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 10 }}>DELIVERY DETAILS</div>
              <div style={{ fontSize: 13, lineHeight: 2 }}>
                <div>📦 Weight: <b>{form.packageWeightKg} kg</b></div>
                <div>📍 From: {form.pickupAddress || `${form.pickupLat}, ${form.pickupLng}`}</div>
                <div>🏁 To: {form.deliveryAddress || `${form.deliveryLat}, ${form.deliveryLng}`}</div>
                <div>📏 Distance: <b style={{ color: '#00c8ff' }}>{estimate?.distanceKm?.toFixed(1)} km</b></div>
                <div>⏱ Time: <b style={{ color: '#00ff88' }}>{estimate?.estimatedTimeMin?.toFixed(0)} min</b></div>
              </div>
            </div>
            <div style={s.info}>
              <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 10 }}>ASSIGNED DRONE</div>
              <div style={{ fontSize: 13, lineHeight: 2 }}>
                <div>🚁 <b>{selectedDrone.name}</b> ({selectedDrone.model})</div>
                <div>🔋 Battery: <b style={{ color: '#00ff88' }}>{selectedDrone.batteryLevel}%</b></div>
                <div>📡 Range: <b>{selectedDrone.maxRangeKm} km</b></div>
                <div>🤖 Route: <b style={{ color: '#00c8ff' }}>AI OPTIMIZED</b></div>
              </div>
            </div>
          </div>
          <div style={{ marginTop: 18 }}>
            <button style={s.btn('#8899aa,#556677')} onClick={() => setStep(2)}>← Back</button>
            <button style={s.btn('#00ff88,#00aa55')} onClick={placeOrder} disabled={loading}>
              {loading ? '🔄 Launching...' : '🚀 Launch Drone'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
