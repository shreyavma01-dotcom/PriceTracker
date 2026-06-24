import { useState } from 'react'
import { motion } from 'framer-motion'
import { Moon, Sun, Palette, Lock, Eye, EyeOff, RefreshCw, Activity, Zap, Image as ImageIcon } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'
import { useAuth } from '../contexts/AuthContext'
import { triggerScrape, refreshImages, changePassword } from '../services/api'

export default function Settings() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' })
  const [showPw, setShowPw] = useState({ current: false, new: false })
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' })
  const [pwLoading, setPwLoading] = useState(false)
  const [scraping, setScraping] = useState(false)
  const [scrapeMsg, setScrapeMsg] = useState('')
  const [fixingImages, setFixingImages] = useState(false)
  const [imageMsg, setImageMsg] = useState('')

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPwMsg({ type: '', text: '' })
    if (!pwForm.currentPassword || !pwForm.newPassword) {
      setPwMsg({ type: 'error', text: 'Both fields are required' })
      return
    }
    if (pwForm.newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'New password must be at least 6 characters' })
      return
    }
    setPwLoading(true)
    try {
      await changePassword(pwForm)
      setPwMsg({ type: 'success', text: 'Password updated successfully' })
      setPwForm({ currentPassword: '', newPassword: '' })
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update password' })
    }
    setPwLoading(false)
  }

  const handleScrape = async (store) => {
    setScraping(true)
    setScrapeMsg('')
    try {
      await triggerScrape(store)
      setScrapeMsg(`Scraping ${store || 'all stores'} started! Check Logs page for results.`)
    } catch {
      setScrapeMsg('Failed to start scrape.')
    }
    setScraping(false)
  }

  const handleFixImages = async () => {
    setFixingImages(true)
    setImageMsg('')
    try {
      const res = await refreshImages()
      const data = res.data
      if (data.fixed > 0) {
        setImageMsg(`Fixed ${data.fixed} product images${data.failed > 0 ? `, ${data.failed} still missing` : ''}.`)
      } else {
        setImageMsg(data.failed > 0 ? `No images found for ${data.failed} products.` : 'All products already have images.')
      }
    } catch {
      setImageMsg('Failed to refresh images.')
    }
    setFixingImages(false)
  }

  return (
    <div className="page">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rpt-header">
        <div>
          <h1>Settings</h1>
          <p className="rpt-subtitle">Manage your appearance and security</p>
        </div>
      </motion.div>

      <div className="rpt-movers-grid">
        <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rpt-card-header">
            <h2><Palette size={18} /> Appearance</h2>
          </div>
          <div className="st-row">
            <div className="st-row-info">
              <span className="st-row-title">Theme</span>
              <span className="st-row-desc">Switch between light and dark mode</span>
            </div>
            <button className="st-toggle" onClick={toggleTheme}>
              <div className={`st-toggle-track ${theme === 'dark' ? 'dark' : ''}`}>
                <div className="st-toggle-thumb">
                  {theme === 'dark' ? <Moon size={12} /> : <Sun size={12} />}
                </div>
              </div>
              <span className="st-toggle-label">{theme === 'dark' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </motion.div>

        <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="rpt-card-header">
            <h2><Lock size={18} /> Change Password</h2>
          </div>
          <form onSubmit={handlePasswordChange} className="st-pw-form">
            <div className="st-pw-field">
              <label>Current Password</label>
              <div className="auth-input-wrap">
                <input type={showPw.current ? 'text' : 'password'} placeholder="Enter current password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
                <button type="button" className="auth-pw-toggle" onClick={() => setShowPw({ ...showPw, current: !showPw.current })} tabIndex={-1}>
                  {showPw.current ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="st-pw-field">
              <label>New Password</label>
              <div className="auth-input-wrap">
                <input type={showPw.new ? 'text' : 'password'} placeholder="Enter new password (min 6 chars)" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
                <button type="button" className="auth-pw-toggle" onClick={() => setShowPw({ ...showPw, new: !showPw.new })} tabIndex={-1}>
                  {showPw.new ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {pwMsg.text && <p className={`st-pw-msg ${pwMsg.type}`}>{pwMsg.text}</p>}
            <button type="submit" className="st-btn" disabled={pwLoading}>
              <Lock size={14} />
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </motion.div>
      </div>

      {user?.role === 'admin' && (<>
      <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="rpt-card-header">
          <h2><Activity size={18} /> Scrape Stores</h2>
        </div>
        <div className="st-scrape-grid">
          <button className="st-scrape-btn st-scrape-all" onClick={() => handleScrape(null)} disabled={scraping}>
            <Zap size={16} />
            <span>All Stores</span>
          </button>
          <button className="st-scrape-btn st-scrape-amazon" onClick={() => handleScrape('amazon')} disabled={scraping}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M13.9 13.1c-.2.2-.5.3-.8.2-.3 0-.5-.2-.7-.4-1.3-1-2.9-1.5-4.5-1.5-2.5 0-4.9 1-6.7 2.7-.2.2-.5.3-.7.1-.2-.2-.3-.5-.1-.7 1.9-1.9 4.5-3 7.2-3 1.8 0 3.6.6 5.1 1.7.3.2.3.5.2.9zM14.9 11.2c-.2.3-.6.4-.9.2-1.4-.9-3.2-1.4-5-1.4-2.8 0-5.5 1.1-7.5 3-.3.2-.6.2-.8-.1-.2-.3-.2-.6.1-.8 2.2-2 5.2-3.1 8.2-3.1 2 0 3.9.6 5.5 1.6.3.2.4.6.2.9zM12.7 8.6c-.2.2-.5.3-.8.1-1.1-.7-2.5-1-3.9-1-2.2 0-4.3.9-5.9 2.5-.2.2-.5.3-.8 0-.2-.2-.2-.5 0-.8 1.7-1.7 4.1-2.7 6.6-2.7 1.6 0 3.2.4 4.5 1.2.3.1.4.5.3.7z"/></svg>
            <span>Amazon</span>
          </button>
          <button className="st-scrape-btn st-scrape-flipkart" onClick={() => handleScrape('flipkart')} disabled={scraping}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1L1 5v6l7 4 7-4V5L8 1zM4.5 7.5L8 9.5l3.5-2v-2L8 7.5 4.5 5.5v2z"/></svg>
            <span>Flipkart</span>
          </button>
          <button className="st-scrape-btn st-scrape-croma" onClick={() => handleScrape('croma')} disabled={scraping}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="8" r="7"/><path d="M5 8h6M8 5v6" stroke="#fff" strokeWidth="1.5"/></svg>
            <span>Croma</span>
          </button>
        </div>
        {scrapeMsg && <p className="st-msg" style={{ marginTop: 12 }}>{scrapeMsg}</p>}
      </motion.div>

      <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <div className="rpt-card-header">
          <h2><ImageIcon size={18} /> Missing Images</h2>
        </div>
        <div className="st-row">
          <div className="st-row-info">
            <span className="st-row-title">Refresh Product Images</span>
            <span className="st-row-desc">Recover missing product images from store pages.</span>
          </div>
          <button className="st-btn" onClick={handleFixImages} disabled={fixingImages}>
            <RefreshCw size={14} className={fixingImages ? 'spin' : ''} />
            {fixingImages ? 'Searching...' : 'Fix Images'}
          </button>
        </div>
        {imageMsg && <p className="st-msg">{imageMsg}</p>}
      </motion.div>
      </>)}
    </div>
  )
}
