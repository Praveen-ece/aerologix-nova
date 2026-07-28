import React, { useEffect, useRef, useState } from 'react'
import { droneAPI, orderAPI } from '../services/api.js'

const TILES = {
  satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  street:    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  dark:      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
}

// Unique color per drone index
const DRONE_COLORS = [
  '#00ff88','#00c8ff','#ff4d6d','#ffaa00','#aa44ff',
  '#ff6600','#00ffcc','#ff00aa','#44aaff','#ffff00',
  '#ff4488','#00ff44','#4488ff','#ff8800','#88ff00',
  '#ff0088','#00ccff','#ffcc00','#cc00ff','#00ff66'
]

// Compass widget
function Compass({ bearing, onReset }) {
  return (
    <div style={{ position: 'absolute', top: 70, right: 16, zIndex: 1000, cursor: 'pointer' }} onClick={onReset} title="Reset North">
      <svg width="62" height="62" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="30" fill="rgba(10,14,26,0.88)" stroke="rgba(0,200,255,0.4)" strokeWidth="1.5"/>
        <text x="32" y="10" textAnchor="middle" fill="#00c8ff" fontSize="9" fontWeight="700">N</text>
        <text x="32" y="58" textAnchor="middle" fill="#8899aa" fontSize="8">S</text>
        <text x="8"  y="35" textAnchor="middle" fill="#8899aa" fontSize="8">W</text>
        <text x="56" y="35" textAnchor="middle" fill="#8899aa" fontSize="8">E</text>
        {[0,45,90,135,180,225,270,315].map(a => (
          <line key={a}
            x1={32 + 24*Math.sin(a*Math.PI/180)} y1={32 - 24*Math.cos(a*Math.PI/180)}
            x2={32 + 27*Math.sin(a*Math.PI/180)} y2={32 - 27*Math.cos(a*Math.PI/180)}
            stroke="rgba(0,200,255,0.3)" strokeWidth="1"/>
        ))}
        <g transform={`rotate(${bearing},32,32)`}>
          <polygon points="32,10 29,32 35,32" fill="#ff4d6d"/>
          <polygon points="32,54 29,32 35,32" fill="rgba(255,255,255,0.4)"/>
          <circle cx="32" cy="32" r="3" fill="#0d1220" stroke="rgba(0,200,255,0.6)" strokeWidth="1"/>
        </g>
      </svg>
      <div style={{ textAlign: 'center', color: '#8899aa', fontSize: 9, marginTop: 1 }}>tap → N</div>
    </div>
  )
}

export default function MapModal({ onClose }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const tileRef = useRef(null)
  const droneMarkersRef = useRef({})   // droneId → marker
  const pathLinesRef = useRef({})      // droneId → polyline
  const simIntervalsRef = useRef([])
  const searchMarkerRef = useRef(null)

  const [tileStyle, setTileStyle] = useState('satellite')
  const [drones, setDrones] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [bearing] = useState(0)
  const [activeDrones, setActiveDrones] = useState(0)

  // Search
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)

  useEffect(() => {
    Promise.all([droneAPI.getAll(), orderAPI.getAll()])
      .then(([dr, or]) => { setDrones(dr.data); setOrders(or.data) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  // Init map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current || !window.L) return
    const L = window.L
    const map = L.map(mapRef.current, { zoomControl: true }).setView([12.9716, 77.5946], 11)
    const tile = L.tileLayer(TILES.satellite, { attribution: 'Esri', maxZoom: 19 })
    tile.addTo(map)
    tileRef.current = tile
    mapInstanceRef.current = map
  }, [])

  // Add all 20 drone markers + simulate routes
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L || loading || drones.length === 0) return
    const L = window.L
    const map = mapInstanceRef.current

    // Clear old layers except tile
    map.eachLayer(layer => { if (layer !== tileRef.current) map.removeLayer(layer) })
    simIntervalsRef.current.forEach(clearInterval)
    simIntervalsRef.current = []
    droneMarkersRef.current = {}
    pathLinesRef.current = {}

    const bounds = []
    let flying = 0

    // Base station center
    const BASE = { lat: 12.9716, lng: 77.5946 }

    // Simulated delivery destinations spread around Bangalore
    const DESTINATIONS = [
      {lat:13.0358,lng:77.5970},{lat:12.9141,lng:77.6101},{lat:12.9698,lng:77.7499},
      {lat:12.8399,lng:77.6770},{lat:13.0827,lng:77.5800},{lat:12.9279,lng:77.5000},
      {lat:13.0100,lng:77.7200},{lat:12.8700,lng:77.5200},{lat:13.0600,lng:77.6400},
      {lat:12.9500,lng:77.8000},{lat:12.8200,lng:77.6200},{lat:13.1000,lng:77.5500},
      {lat:12.9900,lng:77.4800},{lat:12.8500,lng:77.7000},{lat:13.0400,lng:77.7600},
      {lat:12.9200,lng:77.5300},{lat:13.0700,lng:77.6800},{lat:12.8800,lng:77.4900},
      {lat:13.0200,lng:77.5100},{lat:12.9600,lng:77.7100}
    ]

    drones.forEach((d, idx) => {
      const color = DRONE_COLORS[idx % DRONE_COLORS.length]
      const dest = DESTINATIONS[idx % DESTINATIONS.length]

      // Slightly offset base position per drone
      const startLat = BASE.lat + (Math.random() - 0.5) * 0.01
      const startLng = BASE.lng + (Math.random() - 0.5) * 0.01
      bounds.push([startLat, startLng])

      // Drone marker
      const marker = L.marker([startLat, startLng], {
        icon: L.divIcon({
          html: `<div style="text-align:center">
            <div style="font-size:18px;filter:drop-shadow(0 0 5px ${color})">🚁</div>
            <div style="background:rgba(10,14,26,0.85);color:${color};font-size:9px;font-weight:700;padding:1px 5px;border-radius:3px;border:1px solid ${color}44;white-space:nowrap">${d.name}</div>
          </div>`,
          className: '', iconAnchor: [18, 10]
        }),
        zIndexOffset: 500
      }).addTo(map)
      marker.bindPopup(`<div style="min-width:150px"><b style="color:${color}">🚁 ${d.name}</b><br>Model: ${d.model}<br>Battery: <b>${d.batteryLevel}%</b><br>Payload: ${d.maxPayloadKg} kg<br>Range: ${d.maxRangeKm} km<br>Status: <b style="color:${color}">${d.status}</b></div>`)
      droneMarkersRef.current[d.id] = marker

      // Planned route dashed line
      L.polyline([[startLat, startLng], [dest.lat, dest.lng]], {
        color, weight: 1.5, dashArray: '6,5', opacity: 0.4
      }).addTo(map)

      // Pickup marker
      L.marker([startLat, startLng], {
        icon: L.divIcon({ html: `<div style="font-size:14px;filter:drop-shadow(0 0 4px ${color})">🏭</div>`, className: '', iconAnchor: [7, 7] })
      }).addTo(map)

      // Delivery marker
      L.marker([dest.lat, dest.lng], {
        icon: L.divIcon({ html: `<div style="font-size:14px;filter:drop-shadow(0 0 4px ${color})">🏁</div>`, className: '', iconAnchor: [7, 7] })
      }).addTo(map).bindPopup(`<b>🏁 ${d.name} Delivery</b>`)

      // Travelled path line
      const pathLine = L.polyline([], { color, weight: 2.5, opacity: 0.85 }).addTo(map)
      pathLinesRef.current[d.id] = pathLine

      // Simulate flight — stagger start times so drones don't all move together
      if (d.status !== 'MAINTENANCE') {
        flying++
        const TOTAL = 50 + idx * 2
        let step = 0
        const delay = idx * 400 // stagger by 400ms each

        setTimeout(() => {
          const interval = setInterval(() => {
            if (step >= TOTAL) { clearInterval(interval); return }
            const ratio = step / TOTAL
            const lat = startLat + (dest.lat - startLat) * ratio + Math.sin(ratio * Math.PI) * 0.003
            const lng = startLng + (dest.lng - startLng) * ratio

            const m = droneMarkersRef.current[d.id]
            const pl = pathLinesRef.current[d.id]
            if (m) m.setLatLng([lat, lng])
            if (pl) { const lls = pl.getLatLngs(); lls.push([lat, lng]); pl.setLatLngs(lls) }
            step++
          }, 1200)
          simIntervalsRef.current.push(interval)
        }, delay)
      }
    })

    setActiveDrones(flying)
    if (bounds.length > 0) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 })
  }, [drones, orders, loading])

  const switchTile = (style) => {
    if (!mapInstanceRef.current || !window.L) return
    if (tileRef.current) mapInstanceRef.current.removeLayer(tileRef.current)
    const t = window.L.tileLayer(TILES[style], { attribution: '', maxZoom: 19 })
    t.addTo(mapInstanceRef.current)
    tileRef.current = t
    setTileStyle(style)
  }

  const resetNorth = () => {
    if (mapInstanceRef.current)
      mapInstanceRef.current.setView(mapInstanceRef.current.getCenter(), mapInstanceRef.current.getZoom())
  }

  // Search
  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearching(true); setShowResults(false)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`,
        { headers: { 'Accept-Language': 'en' } }
      )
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
      icon: window.L.divIcon({
        html: `<div style="background:#ff4d6d;border:2px solid #fff;border-radius:50% 50% 50% 0;width:22px;height:22px;transform:rotate(-45deg);box-shadow:0 0 10px #ff4d6d88"></div>`,
        className: '', iconAnchor: [11, 22]
      })
    }).addTo(mapInstanceRef.current)
    m.bindPopup(`<b>📍 ${result.display_name.split(',').slice(0,2).join(',')}</b>`).openPopup()
    searchMarkerRef.current = m
    setShowResults(false)
    setSearchQuery(result.display_name.split(',')[0])
  }

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => {
      window.removeEventListener('keydown', handler)
      simIntervalsRef.current.forEach(clearInterval)
    }
  }, [])

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }} onClick={e => e.target === e.currentTarget && onClose()}>

      <div style={{
        width: '93vw', height: '89vh', background: '#0a0e1a',
        border: '1px solid rgba(0,200,255,0.25)', borderRadius: 16,
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        boxShadow: '0 0 60px rgba(0,200,255,0.15)'
      }}>

        {/* Header */}
        <div style={{
          padding: '11px 16px', borderBottom: '1px solid rgba(0,200,255,0.12)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'rgba(0,200,255,0.04)', gap: 10, flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: '#00c8ff', fontWeight: 700, fontSize: 14 }}>🗺️ Live Fleet Map — All 20 Drone Routes</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {Object.keys(TILES).map(style => (
                <button key={style} onClick={() => switchTile(style)} style={{
                  padding: '3px 10px', borderRadius: 5, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600,
                  background: tileStyle === style ? '#00c8ff' : 'rgba(255,255,255,0.08)',
                  color: tileStyle === style ? '#000' : '#8899aa'
                }}>{style.charAt(0).toUpperCase() + style.slice(1)}</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, fontSize: 11 }}>
              <span style={{ color: '#00ff88' }}>🚁 {drones.filter(d=>d.status==='AVAILABLE').length} Ready</span>
              <span style={{ color: '#00c8ff' }}>✈️ {activeDrones} Simulating</span>
              <span style={{ color: '#ffaa00' }}>⚡ {drones.filter(d=>d.status==='CHARGING').length} Charging</span>
              <span style={{ color: '#ff4d6d' }}>🔧 {drones.filter(d=>d.status==='MAINTENANCE').length} Maintenance</span>
            </div>
          </div>

          {/* Search bar */}
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 6, position: 'relative', flex: 1, maxWidth: 380 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); if (!e.target.value) setShowResults(false) }}
                placeholder="🔍 Search city, address, location..."
                style={{
                  width: '100%', padding: '7px 12px', background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(0,200,255,0.3)', borderRadius: 7,
                  color: '#e0e6f0', fontSize: 12, outline: 'none'
                }}
              />
              {showResults && searchResults.length > 0 && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 2000,
                  background: '#0d1220', border: '1px solid rgba(0,200,255,0.25)',
                  borderRadius: 8, marginTop: 4, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
                }}>
                  {searchResults.map((r, i) => (
                    <div key={i} onClick={() => goToResult(r)} style={{
                      padding: '9px 12px', cursor: 'pointer', fontSize: 11,
                      borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#e0e6f0', display: 'flex', gap: 8
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,200,255,0.1)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <span style={{ color: '#ff4d6d', flexShrink: 0 }}>📍</span>
                      <span>{r.display_name.length > 65 ? r.display_name.slice(0,65)+'…' : r.display_name}</span>
                    </div>
                  ))}
                </div>
              )}
              {showResults && searchResults.length === 0 && !searching && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 2000, background: '#0d1220', border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, marginTop: 4, padding: '10px 12px', fontSize: 11, color: '#8899aa' }}>No results found</div>
              )}
            </div>
            <button type="submit" disabled={searching} style={{
              padding: '7px 12px', background: 'linear-gradient(90deg,#00c8ff,#0066ff)',
              border: 'none', borderRadius: 7, color: '#fff', fontSize: 12, cursor: 'pointer', fontWeight: 600
            }}>{searching ? '…' : 'Search'}</button>
          </form>

          <button onClick={onClose} style={{
            background: 'rgba(255,77,109,0.15)', border: '1px solid rgba(255,77,109,0.3)',
            color: '#ff4d6d', width: 30, height: 30, borderRadius: 8,
            cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>✕</button>
        </div>

        {/* Map */}
        <div style={{ flex: 1, position: 'relative' }}>
          {loading && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10, background: 'rgba(10,14,26,0.7)', color: '#00c8ff', fontSize: 16 }}>
              🔄 Loading {drones.length} drones...
            </div>
          )}
          <div ref={mapRef} style={{ height: '100%', width: '100%' }} />

          <Compass bearing={bearing} onReset={resetNorth} />

          {/* My location */}
          <button onClick={() => {
            if (!navigator.geolocation || !mapInstanceRef.current) return
            navigator.geolocation.getCurrentPosition(pos => {
              const { latitude: lat, longitude: lng } = pos.coords
              mapInstanceRef.current.setView([lat, lng], 14, { animate: true })
              window.L.marker([lat, lng], {
                icon: window.L.divIcon({ html: '<div style="background:#00c8ff;border:3px solid #fff;border-radius:50%;width:16px;height:16px;box-shadow:0 0 12px #00c8ff"></div>', className: '', iconAnchor: [8, 8] })
              }).addTo(mapInstanceRef.current).bindPopup('<b>📱 Your Location</b>').openPopup()
            })
          }} style={{
            position: 'absolute', bottom: 16, left: 16, zIndex: 1000,
            background: 'rgba(10,14,26,0.9)', border: '1px solid rgba(0,200,255,0.3)',
            color: '#00c8ff', padding: '7px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 11, fontWeight: 600
          }}>📱 My Location</button>

          {/* Legend */}
          <div style={{
            position: 'absolute', bottom: 16, right: 16, zIndex: 1000,
            background: 'rgba(10,14,26,0.9)', border: '1px solid rgba(0,200,255,0.2)',
            borderRadius: 8, padding: '10px 14px', fontSize: 11, lineHeight: 1.9, maxHeight: 200, overflowY: 'auto'
          }}>
            <div style={{ color: '#8899aa', fontSize: 9, letterSpacing: 1, marginBottom: 4 }}>DRONE COLORS</div>
            {drones.slice(0, 10).map((d, i) => (
              <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 3, background: DRONE_COLORS[i], borderRadius: 2 }}/>
                <span style={{ color: DRONE_COLORS[i], fontSize: 10 }}>{d.name}</span>
              </div>
            ))}
            {drones.length > 10 && <div style={{ color: '#8899aa', fontSize: 10 }}>+{drones.length - 10} more...</div>}
          </div>
        </div>

        <div style={{
          padding: '7px 16px', borderTop: '1px solid rgba(0,200,255,0.1)',
          background: 'rgba(0,0,0,0.3)', fontSize: 10, color: '#8899aa',
          display: 'flex', justifyContent: 'space-between'
        }}>
          <span>Each drone has a unique color route • Click any drone for details • Search any location</span>
          <span>ESC or click outside to close</span>
        </div>
      </div>
    </div>
  )
}
