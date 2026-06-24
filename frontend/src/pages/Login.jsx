import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, ArrowRight, TrendingUp } from 'lucide-react'
import { authLogin } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authLogin(form)
      login(res.data.token, res.data.user)
    } catch (err) {
      console.error('[Login] Full error:', err)
      console.error('[Login] Response:', err.response)
      setError(err.response?.data?.error || `Login failed (${err.response?.status || 'no response'})`)
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-glow auth-glow-1" />
      <div className="auth-glow auth-glow-2" />
      <motion.div className="auth-card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <div className="auth-header">
          <div className="auth-logo">
            <TrendingUp size={24} strokeWidth={2.5} />
          </div>
          <h1>Welcome back</h1>
          <p className="auth-subtitle">Sign in to your PriceTracker account</p>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <div className="auth-input-wrap">
              <Mail size={16} className="auth-input-icon" />
              <input id="email" type="email" placeholder="you@example.com" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" />
              <input id="password" type={showPw ? 'text' : 'password'} placeholder="Enter your password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)} tabIndex={-1}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
            <ArrowRight size={16} />
          </button>
        </form>
        <p className="auth-footer-text">
          Don't have an account? <Link to="/register" className="auth-link">Create one</Link>
        </p>
        <div className="auth-demo">
          <p>Demo accounts:</p>
          <code>admin@gmail.com / admin123</code>
          <code>user@gmail.com / user123</code>
        </div>
      </motion.div>
    </div>
  )
}
