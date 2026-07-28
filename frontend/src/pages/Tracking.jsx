import React, { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { orderAPI } from '../services/api.js'

const s = {
  page: { padding: '20px 28px', maxWidth: 1300, margin: '0 auto' },
  layout: { display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 },
  card: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(0,200,255,0.15)',
    borderRadius: 12, padding: 18
  },
  badge: (s) => {
    const c = { IN_FLIGHT: '#00c8ff', DELIVERED: '#00ff88', ASSIGNED: '#ffaa00', PENDING: '#ffaa00' }
    return { background: `${c[s] || '#8899aa'}22`, color: c[s] || '#8899aa', padding: '4px 14px', borderRadius: 20, fontSize: 13, fontWeight: 700 }
  }
}

// Map tile layers
const TILES = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Esri World Imagery'
  },
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '© OpenStreetMap contributors'
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attr: '© CartoDB'
  }
}

export default function Tracking() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const droneMarkerRef = useRef(null)
  const pathLineRef = useRef(null)
  const tileLayerRef = useRef(null)
  const intervalRef = useRef(null)
  const simStepRef = useRef(0)

  const [order, setOrder] = useState(null)
  const [route, setRoute] = useState(null)
  const [battery, setBattery] = useState(100)
  const [simStep, setSimStep] = useState(0)
  const [mapStyle, setMapStyle] = useState('satellite')
  const [userLocation, setUserLocation] = useState(null)
  const [userMarkerRef] = useState({ current: null })
  const [speed, setSpeed] = useState(0)
  const [altitude, setAltitude] = useState(50)
  const [isDelivered, setIsDelivered] = useState(false)

  // Fetch order + route
  useEffect(() => {
    orderAPI.getById(orderId).then(r => setOrder(r.data)).catch(() => {})
    orderAPI.getRoute(orderId).then(r => setRoute(r.data)).catch(() => {})
  }, [orderId])

  // Get user's real GPS location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {} // silently fail if denied
      )
    }
  }, [])

  // Init map
  useEffect(() => {
    if (!order || !mapRef.current || mapInstanceRef.current) return
    const L = window.L
    if (!L) return

    const center = [order.pickupLat, order.pickupLng]
    const map = L.map(mapRef.current, { zoomControl: true, attributionControl: true }).setView(center, 14)

    // Default satellite tile
    const tile = L.tileLayer(TILES.satellite.url, { attribution: TILES.satellite.attr, maxZoom: 19 })
    tile.addTo(map)
    tileLayerRef.current = tile

    // Pickup marker
    L.marker([order.pickupLat, order.pickupLng], {
      icon: L.divIcon({
        html: `<div style="background:#1a2340;border:2px solid #00ff88;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 0 12px #00ff8866">🏭</div>`,
        className: '', iconAnchor: [18, 18]
      })
    }).addTo(map).bindPopup(`<b style="color:#000">📦 Pickup</b><br>${order.pickupAddress || 'Origin'}`)

    // Delivery marker
    L.marker([order.deliveryLat, order.deliveryLng], {
      icon: L.divIcon({
        html: `<div style="background:#1a2340;border:2px solid #ff4d6d;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 0 12px #ff4d6d66">🏁</div>`,
        className: '', iconAnchor: [18, 18]
      })
    }).addTo(map).bindPopup(`<b style="color:#000">🎯 Delivery Point</b><br>${order.deliveryAddress || 'Destination'}`)

    // Planned route dashed line
    if (route?.waypoints) {
      L.polyline(route.waypoints.map(w => [w[0], w[1]]), {
        color: '#00c8ff', weight: 3, dashArray: '10,8', opacity: 0.7
      }).addTo(map)
    }

    // Straight line pickup → delivery (AI path)
    L.polyline([[order.pickupLat, order.pickupLng], [order.deliveryLat, order.deliveryLng]], {
      color: '#ffaa00', weight: 2, dashArray: '4,4', opacity: 0.4
    }).addTo(map)

    // Travelled path (green)
    const pathLine = L.polyline([], { color: '#00ff88', weight: 5, opacity: 0.9 }).addTo(map)
    pathLineRef.current = pathLine

    // Drone marker
    const droneMarker = L.marker([order.pickupLat, order.pickupLng], {
      icon: L.divIcon({
        html: `<div style="animation:droneFloat 1.5s ease-in-out infinite;font-size:32px;filter:drop-shadow(0 0 10px #00c8ff);text-align:center">🚁</div>`,
        className: '', iconAnchor: [16, 16]
      }),
      zIndexOffset: 1000
    }).addTo(map)
    droneMarker.bindPopup('🚁 Drone in flight')
    droneMarkerRef.current = droneMarker

    // Fit bounds
    map.fitBounds([
      [order.pickupLat, order.pickupLng],
      [order.deliveryLat, order.deliveryLng]
    ], { padding: [60, 60] })

    mapInstanceRef.current = map
  }, [order, route])

  // Add user location marker when GPS is available
  useEffect(() => {
    if (!userLocation || !mapInstanceRef.current) return
    const L = window.L
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng])
      return
    }
    const marker = L.marker([userLocation.lat, userLocation.lng], {
      icon: L.divIcon({
        html: `<div style="background:#00c8ff;border:3px solid #fff;border-radius:50%;width:18px;height:18px;box-shadow:0 0 0 0 rgba(0,200,255,0.6);animation:pulse 1.5s infinite"></div>`,
        className: '', iconAnchor: [9, 9]
      })
    }).addTo(mapInstanceRef.current)
    marker.bindPopup('<b style="color:#000">📱 Your Location</b>')
    userMarkerRef.current = marker

    // Draw line from delivery point to user
    window.L.polyline(
      [[order.deliveryLat, order.deliveryLng], [userLocation.lat, userLocation.lng]],
      { color: '#ff4d6d', weight: 2, dashArray: '6,4', opacity: 0.6 }
    ).addTo(mapInstanceRef.current)
  }, [userLocation, order])

  // Switch map tile style
  const switchMapStyle = (style) => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return
    const L = window.L
    mapInstanceRef.current.removeLayer(tileLayerRef.current)
    const newTile = L.tileLayer(TILES[style].url, { attribution: TILES[style].attr, maxZoom: 19 })
    newTile.addTo(mapInstanceRef.current)
    tileLayerRef.current = newTile
    setMapStyle(style)
  }

  // Simulate drone flight
  useEffect(() => {
    if (!order || !route) return
    const TOTAL = 50
    const { pickupLat: sLat, pickupLng: sLng, deliveryLat: eLat, deliveryLng: eLng } = order

    intervalRef.current = setInterval(() => {
      const step = simStepRef.current
      if (step >= TOTAL) {
        clearInterval(intervalRef.current)
        setIsDelivered(true)
        orderAPI.updateStatus(orderId, 'DELIVERED').catch(() => {})
        return
      }

      const ratio = step / TOTAL
      // Smooth curved path using sine wave offset
      const lat = sLat + (eLat - sLat) * ratio + Math.sin(ratio * Math.PI) * 0.002
      const lng = sLng + (eLng - sLng) * ratio
      const newBattery = Math.max(0, 100 - Math.floor(ratio * (route.batteryUsage || 30)))
      const newAlt = step === 0 || step >= TOTAL - 2 ? 0 : 50 + Math.sin(ratio * Math.PI) * 20
      const newSpeed = step === 0 ? 0 : step >= TOTAL - 2 ? 0 : 55 + Math.random() * 10

      if (droneMarkerRef.current) droneMarkerRef.current.setLatLng([lat, lng])
      if (pathLineRef.current) {
        const lls = pathLineRef.current.getLatLngs()
        lls.push([lat, lng])
        pathLineRef.current.setLatLngs(lls)
      }
      if (mapInstanceRef.current && step % 5 === 0) {
        mapInstanceRef.current.panTo([lat, lng], { animate: true, duration: 1 })
      }

      setBattery(newBattery)
      setAltitude(Math.round(newAlt))
      setSpeed(Math.round(newSpeed))
      simStepRef.current = step + 1
      setSimStep(step + 1)
    }, 1000)

    return () => clearInterval(intervalRef.current)
  }, [order, route])

  if (!order) return (
    <div style={{ padding: 80, textAlign: 'center', color: '#8899aa', fontSize: 18 }}>
      🔄 Loading tracking data...
    </div>
  )

  const progress = Math.min(100, Math.round((simStep / 50) * 100))

  return (
    <div style={s.page}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ color: '#00c8ff', fontSize: 20 }}>📍 Live Drone Tracking — Order #{orderId}</h2>
          {userLocation && <div style={{ color: '#00ff88', fontSize: 12, marginTop: 4 }}>✅ Your GPS location detected</div>}
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={s.badge(isDelivered ? 'DELIVERED' : 'IN_FLIGHT')}>
            {isDelivered ? '✅ DELIVERED' : '✈️ IN FLIGHT'}
          </span>
          <button onClick={() => navigate('/dashboard')} style={{
            background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)',
            color: '#e0e6f0', padding: '7px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 13
          }}>← Back</button>
        </div>
      </div>

      <div style={s.layout}>
        {/* MAP CONTAINER */}
        <div style={{ position: 'relative' }}>
          {/* Map style switcher */}
          <div style={{
            position: 'absolute', top: 12, right: 12, zIndex: 1000,
            display: 'flex', gap: 6, background: 'rgba(10,14,26,0.9)',
            border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, padding: 6
          }}>
            {Object.keys(TILES).map(style => (
              <button key={style} onClick={() => switchMapStyle(style)} style={{
                padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: mapStyle === style ? '#00c8ff' : 'rgba(255,255,255,0.08)',
                color: mapStyle === style ? '#000' : '#8899aa'
              }}>{style.charAt(0).toUpperCase() + style.slice(1)}</button>
            ))}
          </div>

          {/* Live stats overlay */}
          <div style={{
            position: 'absolute', bottom: 16, left: 16, zIndex: 1000,
            background: 'rgba(10,14,26,0.88)', border: '1px solid rgba(0,200,255,0.2)',
            borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 20
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1 }}>SPEED</div>
              <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 18 }}>{speed} km/h</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1 }}>ALTITUDE</div>
              <div style={{ color: '#ffaa00', fontWeight: 700, fontSize: 18 }}>{altitude} m</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1 }}>BATTERY</div>
              <div style={{ color: battery > 50 ? '#00ff88' : '#ff4d6d', fontWeight: 700, fontSize: 18 }}>{battery}%</div>
            </div>
          </div>

          {/* Map legend */}
          <div style={{
            position: 'absolute', bottom: 16, right: 16, zIndex: 1000,
            background: 'rgba(10,14,26,0.88)', border: '1px solid rgba(0,200,255,0.2)',
            borderRadius: 8, padding: '10px 14px', fontSize: 11, lineHeight: 1.8
          }}>
            <div>🏭 Pickup point</div>
            <div>🏁 Delivery point</div>
            <div>🚁 Drone (live)</div>
            <div style={{ color: '#00ff88' }}>━━ Travelled path</div>
            <div style={{ color: '#00c8ff' }}>╌╌ AI planned route</div>
            {userLocation && <div style={{ color: '#ff4d6d' }}>╌╌ To your location</div>}
            {userLocation && <div>📱 Your GPS location</div>}
          </div>

          <div ref={mapRef} style={{ height: 560, width: '100%', borderRadius: 12, border: '1px solid rgba(0,200,255,0.2)' }} />
        </div>

        {/* SIDE PANEL */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Progress */}
          <div style={s.card}>
            <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 10, letterSpacing: 1 }}>FLIGHT PROGRESS</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
              <span>🏭 Pickup</span><span>🏁 Delivery</span>
            </div>
            <div style={{ background: '#1a2340', borderRadius: 6, height: 14, overflow: 'hidden' }}>
              <div style={{
                width: `${progress}%`, height: '100%', borderRadius: 6,
                background: isDelivered ? '#00ff88' : 'linear-gradient(90deg, #00c8ff, #00ff88)',
                transition: 'width 1s ease'
              }} />
            </div>
            <div style={{ textAlign: 'center', marginTop: 8, color: '#00c8ff', fontWeight: 700, fontSize: 24 }}>
              {progress}%
            </div>
          </div>

          {/* Battery bar */}
          <div style={s.card}>
            <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 10, letterSpacing: 1 }}>🔋 BATTERY LEVEL</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, background: '#1a2340', borderRadius: 6, height: 20, overflow: 'hidden' }}>
                <div style={{
                  width: `${battery}%`, height: '100%', borderRadius: 6,
                  background: battery > 50 ? '#00ff88' : battery > 20 ? '#ffaa00' : '#ff4d6d',
                  transition: 'width 1s ease'
                }} />
              </div>
              <span style={{ fontWeight: 700, fontSize: 20, minWidth: 50, color: battery > 50 ? '#00ff88' : '#ffaa00' }}>
                {battery}%
              </span>
            </div>
          </div>

          {/* Flight stats */}
          <div style={s.card}>
            <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 12, letterSpacing: 1 }}>FLIGHT STATS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                { label: 'DISTANCE', value: `${route?.distanceKm?.toFixed(1) || '--'} km` },
                { label: 'EST. TIME', value: `${route?.estimatedTimeMin?.toFixed(0) || '--'} min` },
                { label: 'PAYLOAD', value: `${order.packageWeightKg} kg` },
                { label: 'STRATEGY', value: route?.strategy || 'STANDARD' },
                { label: 'SPEED', value: `${speed} km/h` },
                { label: 'ALTITUDE', value: `${altitude} m` },
              ].map((item, i) => (
                <div key={i} style={{ background: 'rgba(0,200,255,0.05)', borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ color: '#8899aa', fontSize: 10, letterSpacing: 1 }}>{item.label}</div>
                  <div style={{ color: '#00c8ff', fontWeight: 700, fontSize: 14, marginTop: 2 }}>{item.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Waypoints */}
          <div style={s.card}>
            <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 12, letterSpacing: 1 }}>🤖 AI ROUTE WAYPOINTS</div>
            {route?.waypoints?.map((wp, i) => {
              const active = simStep >= (i / (route.waypoints.length - 1)) * 50
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                    background: active ? '#00c8ff' : 'rgba(255,255,255,0.15)',
                    boxShadow: active ? '0 0 8px #00c8ff' : 'none',
                    transition: 'all 0.5s'
                  }} />
                  <span style={{ fontSize: 12, color: active ? '#e0e6f0' : '#8899aa' }}>
                    {i === 0 ? '🏭 Takeoff' : i === route.waypoints.length - 1 ? '🏁 Landing' : `📍 WP${i}`}
                    {' '}— {wp[2]?.toFixed(0)}m alt
                  </span>
                </div>
              )
            })}
          </div>

          {/* User location */}
          {userLocation && (
            <div style={{ ...s.card, border: '1px solid rgba(0,255,136,0.3)' }}>
              <div style={{ color: '#00ff88', fontSize: 11, marginBottom: 8, letterSpacing: 1 }}>📱 YOUR LOCATION</div>
              <div style={{ fontSize: 12, color: '#8899aa' }}>
                Lat: <b style={{ color: '#e0e6f0' }}>{userLocation.lat.toFixed(4)}</b>
              </div>
              <div style={{ fontSize: 12, color: '#8899aa', marginTop: 4 }}>
                Lng: <b style={{ color: '#e0e6f0' }}>{userLocation.lng.toFixed(4)}</b>
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#00ff88' }}>
                ✅ Drone path mapped to your GPS
              </div>
            </div>
          )}

          {/* Drone info */}
          {order.drone && (
            <div style={s.card}>
              <div style={{ color: '#8899aa', fontSize: 11, marginBottom: 10, letterSpacing: 1 }}>DRONE</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>🚁 {order.drone.name}</div>
              <div style={{ color: '#8899aa', fontSize: 12, marginTop: 4 }}>{order.drone.model}</div>
              <div style={{ marginTop: 8, fontSize: 13 }}>
                📡 Max Range: <b style={{ color: '#00c8ff' }}>{order.drone.maxRangeKm} km</b>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
