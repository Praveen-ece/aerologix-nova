import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import MapModal from './MapModal.jsx'
import ProfileModal from './ProfileModal.jsx'
import SettingsModal from './SettingsModal.jsx'
import HistoryModal from './HistoryModal.jsx'

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const [showMap, setShowMap] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  const logout = () => { localStorage.clear(); navigate('/login') }

  const navStyle = {
    background: 'rgba(10,14,26,0.97)', borderBottom: '1px solid rgba(0,200,255,0.15)',
    padding: '0 28px', display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', height: 58, position: 'sticky', top: 0, zIndex: 998
  }
  const linkStyle = (path) => ({
    color: location.pathname === path ? '#00c8ff' : '#8899aa',
    textDecoration: 'none', fontWeight: 600, fontSize: 13,
    padding: '6px 14px', borderRadius: 6,
    background: location.pathname === path ? 'rgba(0,200,255,0.1)' : 'none'
  })

  return (
    <>
      <nav style={navStyle}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 22 }}>🚁</span>
          <span style={{ color: '#00c8ff', fontWeight: 700, fontSize: 17, letterSpacing: 1 }}>AeroLogix Nova</span>
        </div>

        {/* Nav links */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <Link to="/dashboard" style={linkStyle('/dashboard')}>📊 Dashboard</Link>
          <Link to="/new-order" style={{
            ...linkStyle('/new-order'),
            background: location.pathname === '/new-order' ? 'rgba(0,255,136,0.15)' : 'linear-gradient(90deg,rgba(0,255,136,0.15),rgba(0,200,255,0.15))',
            color: '#00ff88', border: '1px solid rgba(0,255,136,0.35)', borderRadius: 6,
            padding: '6px 14px', fontWeight: 700
          }}>📦 New Order</Link>

          {/* Live Map */}
          <button data-map-btn onClick={() => setShowMap(true)} style={{
            padding: '6px 14px', borderRadius: 6, border: '1px solid rgba(0,200,255,0.35)',
            background: 'rgba(0,200,255,0.1)', color: '#00c8ff',
            cursor: 'pointer', fontSize: 13, fontWeight: 700
          }}>🗺️ Live Map</button>

          {/* Settings */}
          <button onClick={() => setShowSettings(true)} style={{
            padding: '6px 14px', borderRadius: 6, border: '1px solid rgba(170,68,255,0.35)',
            background: 'rgba(170,68,255,0.1)', color: '#aa44ff',
            cursor: 'pointer', fontSize: 13, fontWeight: 700
          }}>⚙️ Settings</button>

          {/* History */}
          <button onClick={() => setShowHistory(true)} style={{
            padding: '6px 14px', borderRadius: 6, border: '1px solid rgba(255,170,0,0.35)',
            background: 'rgba(255,170,0,0.1)', color: '#ffaa00',
            cursor: 'pointer', fontSize: 13, fontWeight: 700
          }}>📋 History</button>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Profile button */}
          <button onClick={() => setShowProfile(true)} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(0,200,255,0.2)',
            borderRadius: 8, padding: '6px 14px', cursor: 'pointer'
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'linear-gradient(135deg,#00c8ff,#0066ff)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 700, color: '#fff'
            }}>{user.username?.[0]?.toUpperCase() || 'A'}</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ color: '#e0e6f0', fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{user.username}</div>
              <div style={{ color: '#00c8ff', fontSize: 10, letterSpacing: 1 }}>{user.role}</div>
            </div>
            <span style={{ color: '#8899aa', fontSize: 10 }}>▼</span>
          </button>

          {/* Logout */}
          <button onClick={logout} style={{
            background: 'rgba(255,77,109,0.12)', border: '1px solid rgba(255,77,109,0.3)',
            color: '#ff4d6d', padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600
          }}>Logout</button>
        </div>
      </nav>

      {showMap      && <MapModal      onClose={() => setShowMap(false)} />}
      {showProfile  && <ProfileModal  onClose={() => setShowProfile(false)} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showHistory  && <HistoryModal  onClose={() => setShowHistory(false)} />}
    </>
  )
}
