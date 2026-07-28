import React, { useEffect, useRef, useState } from 'react'

const TILES = {
  satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  street:    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  dark:      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
}

// Simulated destinations around Bangalore for each drone
const DESTINATIONS = [
  {lat:13.0358,lng:77.5970},{lat:12.9141,lng:77.6101},{lat:12.9698,lng:77.7499},
  {lat:12.8399,lng:77.6770},{lat:13.0827,lng:77.5800},{lat:12.9279,lng:77.5000},
  {lat:13.0100,lng:77.7200},{lat:12.8700,lng:77.5200},{lat:13.0600,lng:77.6400},
  {lat:12.9500,lng:77.8000},{lat:12.8200,lng:77.6200},{lat:13.1000,lng:77.5500},
  {lat:12.9900,lng:77.4800},{lat:12.8500,lng:77.7000},{lat:13.0400,lng:77.7600},
  {lat:12.9200,lng:77.5300},{lat:13.0700,lng:77.6800},{lat:12.8800,lng:77.4900},
  {lat:13.0200,lng:77.5100},{lat:12.9600,lng:77.7100}
]

export default function DroneRouteModal({ drone, droneIndex = 0, onClose }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const tileRef = useRef(null)
  const droneMarkerRef = useRef(null)
  const pathLineRef = useRef(null)
  const intervalRef = useRef(null)
  const simStepRef = useRef(0)
  const searchMarkerRef = useRef(null)

  const [simStep, setSimStep] = useState(0)
  const [battery, setBattery] = useState(drone.batteryLevel)
  const [speed, setSpeed] = useState(0)
  const [altitude, setAltitude] = useState(0)
  const [tileStyle, setTileStyle] = useState('satellite')
  const [isFlying, setIsFlying] = useState(false)
  const [isDelivered, setIsDelivered] = useState(false)

  // Search
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)

  const BASE_LAT = 12.9716 + (Math.random() - 0.5) * 0.01
  const BASE_LNG = 77.5946 + (Math.random() - 0.5) * 0.01
  const dest = DESTINATIONS[droneIndex % DESTINATIONS.length]
  const TOTAL = 60
  const droneColor = '#00c8ff'

  // Init map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current || !window.L) return
    const L = window.L
    const map = L.map(mapRef.current, { zoomControl: true }).setView([BASE_LAT, BASE_LNG], 12)
    const tile = L.tileLayer(TILES.satellite, { attribution: 'Esri', maxZoom: 19 })
    tile.addTo(map)
    tileRef.current = tile

    // Pickup marker
    L.marker([BASE_LAT, BASE_LNG], {
      icon: L.divIcon({
        html: `<div style="background:#1a2340;border:2px solid #00ff88;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 0 12px #00ff8866">🏭</div>`,
        className: '', iconAnchor: [18, 18]
      })
    }).addTo(map).bindPopup(`<b>🏭 Base Station</b><br>${drone.name} Pickup`)

    // Delivery marker
    L.marker([dest.lat, dest.lng], {
      icon: L.divIcon({
        html: `<div style="background:#1a2340;border:2px solid #ff4d6d;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 0 12px #ff4d6d66">🏁</div>`,
        className: '', iconAnchor: [18, 18]
      })
    }).addTo(map).bindPopup(`<b>🏁 Delivery Point</b>`)

    // Planned route dashed
    L.polyline([[BASE_LAT, BASE_LNG], [dest.lat, dest.lng]], {
      color: '#00c8ff', weight: 2, dashArray: '10,7', opacity: 0.5
    }).addTo(map)

    // Travelled path
    const pathLine = L.polyline([], { color: '#00ff88', weight: 4, opacity: 0.9 }).addTo(map)
    pathLineRef.current = pathLine

    // Drone marker
    const marker = L.marker([BASE_LAT, BASE_LNG], {
      icon: L.divIcon({
        html: `<div style="text-align:center">
          <div style="font-size:32px;filter:drop-shadow(0 0 12px #00c8ff);animation:droneFloat 1.5s ease-in-out infinite">🚁</div>
          <div style="background:rgba(10,14,26,0.9);color:#00c8ff;font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;border:1px solid #00c8ff55;white-space:nowrap">${drone.name}</div>
        </div>`,
        className: '', iconAnchor: [20, 16]
      }),
      zIndexOffset: 1000
    }).addTo(map)
    droneMarkerRef.current = marker

    // Fit bounds
    map.fitBounds([[BASE_LAT, BASE_LNG], [dest.lat, dest.lng]], { padding: [60, 60] })
    mapInstanceRef.current = map
  }, [])

  // Auto-start simulation
  useEffect(() => {
    if (!mapInstanceRef.current) return
    const timer = setTimeout(() => startFlight(), 800)
    return () => clearTimeout(timer)
  }, [mapInstanceRef.current])

  const startFlight = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    simStepRef.current = 0
    setIsFlying(true); setIsDelivered(false)
    if (pathLineRef.current) pathLineRef.current.setLatLngs([])

    intervalRef.current = setInterval(() => {
      const step = simStepRef.current
      if (step >= TOTAL) {
        clearInterval(intervalRef.current)
        setIsFlying(false); setIsDelivered(true)
        setSpeed(0); setAltitude(0)
        // Move drone to delivery point
        if (droneMarkerRef.current) droneMarkerRef.current.setLatLng([dest.lat, dest.lng])
        return
      }
      const ratio = step / TOTAL
      // Curved path using sine offset
      const lat = BASE_LAT + (dest.lat - BASE_LAT) * ratio + Math.sin(ratio * Math.PI) * 0.004
      const lng = BASE_LNG + (dest.lng - BASE_LNG) * ratio

      const newBattery = Math.max(0, drone.batteryLevel - Math.floor(ratio * 28))
      const newAlt = step < 4 ? step * 12 : step > TOTAL - 4 ? (TOTAL - step) * 12 : 50 + Math.sin(ratio * Math.PI) * 20
      const newSpeed = step < 4 ? step * 12 : step > TOTAL - 4 ? (TOTAL - step) * 12 : 58 + Math.sin(step * 0.5) * 8

      if (droneMarkerRef.current) droneMarkerRef.current.setLatLng([lat, lng])
      if (pathLineRef.current) {
        const lls = pathLineRef.current.getLatLngs()
        lls.push([lat, lng])
        pathLineRef.current.setLatLngs(lls)
      }
      if (mapInstanceRef.current && step % 5 === 0)
        mapInstanceRef.current.panTo([lat, lng], { animate: true, duration: 1 })

      setBattery(newBattery); setAltitude(Math.round(newAlt)); setSpeed(Math.round(newSpeed))
      simStepRef.current = step + 1
      setSimStep(step + 1)
    }, 800)
  }

  const switchTile = (style) => {
    if (!mapInstanceRef.current || !window.L) return
    if (tileRef.current) mapInstanceRef.current.removeLayer(tileRef.current)
    const t = window.L.tileLayer(TILES[style], { attribution: '', maxZoom: 19 })
    t.addTo(mapInstanceRef.current); tileRef.current = t; setTileStyle(style)
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearching(true); setShowResults(false)
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`, { headers: { 'Accept-Language': 'en' } })
      const data = await res.json()
      setSearchResults(data); setShowResults(true)
    } catch { setSearchResults([]) }
    setSearching(false)
  }

  const goToResult = (result) => {
    if (!mapInstanceRef.current || !window.L) return
    const lat = parseFloat(result.lat), lng = parseFloat(result.lon)
    mapInstanceRef.current.setView([lat, lng], 14, { animate: true })
    if (searchMarkerRef.current) mapInstanceRef.current.removeLayer(searchMarkerRef.current)
    const m = window.L.marker([lat, lng], {
      icon: window.L.divIcon({ html: `<div style="background:#ff4d6d;border:2px solid #fff;border-radius:50% 50% 50% 0;width:22px;height:22px;transform:rotate(-45deg);box-shadow:0 0 10px #ff4d6d88"></div>`, className: '', iconAnchor: [11, 22] })
    }).addTo(mapInstanceRef.current)
    m.bindPopup(`<b>📍 ${result.display_name.split(',').slice(0,2).join(',')}</b>`).openPopup()
    searchMarkerRef.current = m
    setShowResults(false); setSearchQuery(result.display_name.split(',')[0])
  }

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => { window.removeEventListener('keydown', handler); clearInterval(intervalRef.current) }
  }, [])

  const progress = Math.min(100, Math.round((simStep / TOTAL) * 100))
  const dist = Math.sqrt((dest.lat - BASE_LAT) ** 2 + (dest.lng - BASE_LNG) ** 2) * 111

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      onClick={e => e.target === e.currentTarget && onClose()}>

      <div style={{ width: '91vw', height: '87vh', background: '#0d1220', border: '1px solid rgba(0,200,255,0.3)', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 0 50px rgba(0,200,255,0.2)' }}>

        {/* Header */}
        <div style={{ padding: '12px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)', background: 'rgba(0,200,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 26 }}>🚁</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#e0e6f0' }}>{drone.name} — Live Route</div>
              <div style={{ color: '#8899aa', fontSize: 11 }}>{drone.model} • AeroLogix Nova Fleet</div>
            </div>
            <span style={{ background: isDelivered ? 'rgba(0,255,136,0.15)' : isFlying ? 'rgba(0,200,255,0.15)' : 'rgba(255,170,0,0.15)', color: isDelivered ? '#00ff88' : isFlying ? '#00c8ff' : '#ffaa00', padding: '3px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
              {isDelivered ? '✅ DELIVERED' : isFlying ? '✈️ IN FLIGHT' : '⏳ READY'}
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              {Object.keys(TILES).map(s => (
                <button key={s} onClick={() => switchTile(s)} style={{ padding: '3px 10px', borderRadius: 5, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600, background: tileStyle === s ? '#00c8ff' : 'rgba(255,255,255,0.08)', color: tileStyle === s ? '#000' : '#8899aa' }}>{s.charAt(0).toUpperCase() + s.slice(1)}</button>
              ))}
            </div>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 6, position: 'relative', flex: 1, maxWidth: 340 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input value={searchQuery} onChange={e => { setSearchQuery(e.target.value); if (!e.target.value) setShowResults(false) }}
                placeholder="🔍 Search location..."
                style={{ width: '100%', padding: '7px 12px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(0,200,255,0.3)', borderRadius: 7, color: '#e0e6f0', fontSize: 12, outline: 'none' }} />
              {showResults && searchResults.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 2000, background: '#0d1220', border: '1px solid rgba(0,200,255,0.25)', borderRadius: 8, marginTop: 4, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
                  {searchResults.map((r, i) => (
                    <div key={i} onClick={() => goToResult(r)} style={{ padding: '9px 12px', cursor: 'pointer', fontSize: 11, borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#e0e6f0', display: 'flex', gap: 8 }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,200,255,0.1)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <span style={{ color: '#ff4d6d', flexShrink: 0 }}>📍</span>
                      <span>{r.display_name.length > 60 ? r.display_name.slice(0,60)+'…' : r.display_name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button type="submit" disabled={searching} style={{ padding: '7px 12px', background: 'linear-gradient(90deg,#00c8ff,#0066ff)', border: 'none', borderRadius: 7, color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>{searching ? '…' : '🔍'}</button>
          </form>

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={startFlight} style={{ padding: '7px 14px', background: 'linear-gradient(90deg,#00ff88,#00aa55)', border: 'none', borderRadius: 7, color: '#000', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>▶ Replay</button>
            <button onClick={onClose} style={{ background: 'rgba(255,77,109,0.15)', border: '1px solid rgba(255,77,109,0.3)', color: '#ff4d6d', width: 30, height: 30, borderRadius: 8, cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 260px', overflow: 'hidden' }}>

          {/* Map */}
          <div style={{ position: 'relative' }}>
            <div ref={mapRef} style={{ height: '100%', width: '100%' }} />

            {/* Live stats overlay */}
            <div style={{ position: 'absolute', bottom: 16, left: 16, zIndex: 1000, background: 'rgba(10,14,26,0.92)', border: '1px solid rgba(0,200,255,0.25)', borderRadius: 10, padding: '12px 18px', display: 'flex', gap: 20 }}>
              {[['SPEED', `${speed} km/h`, '#00c8ff'], ['ALTITUDE', `${altitude} m`, '#ffaa00'], ['BATTERY', `${battery}%`, battery > 50 ? '#00ff88' : '#ff4d6d'], ['PROGRESS', `${progress}%`, '#00c8ff']].map(([l, v, c]) => (
                <div key={l} style={{ textAlign: 'center' }}>
                  <div style={{ color: '#8899aa', fontSize: 9, letterSpacing: 1 }}>{l}</div>
                  <div style={{ color: c, fontWeight: 700, fontSize: 17 }}>{v}</div>
                </div>
              ))}
            </div>

            {/* Delivered overlay */}
            {isDelivered && (
              <div style={{ position: 'absolute', top: '40%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 1000, background: 'rgba(10,14,26,0.95)', border: '1px solid rgba(0,255,136,0.4)', borderRadius: 14, padding: '24px 36px', textAlign: 'center', boxShadow: '0 0 30px rgba(0,255,136,0.2)' }}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
                <div style={{ color: '#00ff88', fontWeight: 700, fontSize: 18 }}>Package Delivered!</div>
                <div style={{ color: '#8899aa', fontSize: 13, marginTop: 6 }}>{drone.name} completed delivery</div>
                <button onClick={startFlight} style={{ marginTop: 14, padding: '8px 20px', background: 'linear-gradient(90deg,#00c8ff,#0066ff)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>▶ Fly Again</button>
              </div>
            )}
          </div>

          {/* Side panel */}
          <div style={{ borderLeft: '1px solid rgba(255,255,255,0.07)', padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Progress bar */}
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 10, padding: 14 }}>
              <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1, marginBottom: 8 }}>FLIGHT PROGRESS</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 5 }}>
                <span>🏭 Base</span><span>🏁 Delivery</span>
              </div>
              <div style={{ background: '#1a2340', borderRadius: 6, height: 12, overflow: 'hidden' }}>
                <div style={{ width: `${progress}%`, height: '100%', borderRadius: 6, background: isDelivered ? '#00ff88' : 'linear-gradient(90deg,#00c8ff,#00ff88)', transition: 'width 0.8s' }} />
              </div>
              <div style={{ textAlign: 'center', marginTop: 6, color: '#00c8ff', fontWeight: 700, fontSize: 22 }}>{progress}%</div>
            </div>

            {/* Battery */}
            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: 14 }}>
              <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1, marginBottom: 8 }}>🔋 BATTERY</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, background: '#1a2340', borderRadius: 4, height: 12, overflow: 'hidden' }}>
                  <div style={{ width: `${battery}%`, height: '100%', borderRadius: 4, background: battery > 50 ? '#00ff88' : battery > 20 ? '#ffaa00' : '#ff4d6d', transition: 'width 0.8s' }} />
                </div>
                <span style={{ color: battery > 50 ? '#00ff88' : '#ffaa00', fontWeight: 700, fontSize: 16, minWidth: 42 }}>{battery}%</span>
              </div>
            </div>

            {/* Drone specs */}
            <div style={{ background: 'rgba(0,200,255,0.05)', border: '1px solid rgba(0,200,255,0.15)', borderRadius: 10, padding: 14 }}>
              <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1, marginBottom: 10 }}>DRONE SPECS</div>
              {[
                ['Name', drone.name],
                ['Model', drone.model],
                ['Max Payload', `${drone.maxPayloadKg} kg`],
                ['Max Range', `${drone.maxRangeKm} km`],
                ['Est. Distance', `${dist.toFixed(1)} km`],
              ].map(([l, v]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7, fontSize: 12 }}>
                  <span style={{ color: '#8899aa' }}>{l}</span>
                  <span style={{ color: '#e0e6f0', fontWeight: 600 }}>{v}</span>
                </div>
              ))}
            </div>

            {/* Route info */}
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 8, padding: 12, fontSize: 11, lineHeight: 2 }}>
              <div style={{ color: '#8899aa', fontSize: 9, letterSpacing: 1, marginBottom: 4 }}>ROUTE</div>
              <div>🏭 AeroLogix Nova Base</div>
              <div style={{ color: '#00c8ff' }}>╌╌ AI Optimized Path</div>
              <div style={{ color: '#00ff88' }}>━━ Travelled Path</div>
              <div>🏁 Delivery Destination</div>
              <div style={{ color: '#ff4d6d' }}>📍 Search Pin</div>
            </div>
          </div>
        </div>

        <div style={{ padding: '7px 18px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.2)', fontSize: 10, color: '#8899aa', display: 'flex', justifyContent: 'space-between' }}>
          <span>🚁 {drone.name} individual live route • Click ▶ Replay to restart • Search any location</span>
          <span>ESC or click outside to close</span>
        </div>
      </div>
    </div>
  )
}
