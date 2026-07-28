import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api.js'

const styles = {
  container: {
    minHeight: '100vh', display: 'flex', alignItems: 'center',
    justifyContent: 'center', background: 'linear-gradient(135deg, #0a0e1a 0%, #1a2340 100%)'
  },
  card: {
    background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)',
    border: '1px solid rgba(0,200,255,0.2)', borderRadius: 16,
    padding: '40px 48px', width: 400, boxShadow: '0 8px 32px rgba(0,200,255,0.1)'
  },
  logo: { textAlign: 'center', marginBottom: 32 },
  logoIcon: { fontSize: 48, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: 700, color: '#00c8ff', letterSpacing: 1 },
  subtitle: { color: '#8899aa', fontSize: 13, marginTop: 4 },
  tabs: { display: 'flex', marginBottom: 28, borderBottom: '1px solid rgba(255,255,255,0.1)' },
  tab: (active) => ({
    flex: 1, padding: '10px 0', background: 'none', border: 'none',
    color: active ? '#00c8ff' : '#8899aa', cursor: 'pointer', fontSize: 15, fontWeight: 600,
    borderBottom: active ? '2px solid #00c8ff' : '2px solid transparent', transition: 'all 0.2s'
  }),
  label: { display: 'block', color: '#8899aa', fontSize: 12, marginBottom: 6, letterSpacing: 1 },
  input: {
    width: '100%', padding: '12px 16px', background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(0,200,255,0.2)', borderRadius: 8, color: '#e0e6f0',
    fontSize: 14, marginBottom: 18, outline: 'none'
  },
  btn: {
    width: '100%', padding: '13px', background: 'linear-gradient(90deg, #00c8ff, #0066ff)',
    border: 'none', borderRadius: 8, color: '#fff', fontSize: 16, fontWeight: 700,
    cursor: 'pointer', marginTop: 8, letterSpacing: 1
  },
  error: { color: '#ff4d6d', fontSize: 13, marginBottom: 12, textAlign: 'center' }
}

export default function Login() {
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({ username: '', password: '', email: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      if (tab === 'login') {
        const res = await authAPI.login({ username: form.username, password: form.password })
        localStorage.setItem('token', res.data.token)
        localStorage.setItem('user', JSON.stringify(res.data))
        navigate('/dashboard')
      } else {
        await authAPI.register(form)
        setTab('login')
        alert('Registered! Please login.')
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong')
    }
    setLoading(false)
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.title}>AeroLogix Nova</div>
          <div style={styles.subtitle}>AI-Powered Delivery System</div>
        </div>
        <div style={styles.tabs}>
          <button style={styles.tab(tab === 'login')} onClick={() => setTab('login')}>LOGIN</button>
          <button style={styles.tab(tab === 'register')} onClick={() => setTab('register')}>REGISTER</button>
        </div>
        <form onSubmit={submit}>
          {error && <div style={styles.error}>{error}</div>}
          <label style={styles.label}>USERNAME</label>
          <input style={styles.input} name="username" value={form.username} onChange={handle} required />
          {tab === 'register' && <>
            <label style={styles.label}>EMAIL</label>
            <input style={styles.input} name="email" type="email" value={form.email} onChange={handle} required />
          </>}
          <label style={styles.label}>PASSWORD</label>
          <input style={styles.input} name="password" type="password" value={form.password} onChange={handle} required />
          <button style={styles.btn} type="submit" disabled={loading}>
            {loading ? '...' : tab === 'login' ? '🚀 LAUNCH' : '✅ REGISTER'}
          </button>
        </form>
      </div>
    </div>
  )
}
