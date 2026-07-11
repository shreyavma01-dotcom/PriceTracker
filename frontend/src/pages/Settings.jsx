import { useState } from 'react'
import { motion } from 'framer-motion'
import { Moon, Sun, Palette, Lock, Eye, EyeOff, Activity, Zap } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'
import { useAuth } from '../contexts/AuthContext'
import { triggerScrape, refreshImages, changePassword } from '../services/api'
import StoreLogo from '../components/StoreLogo'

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
            <StoreLogo store="amazon" size={18} />
            <span>Amazon</span>
          </button>
          <button className="st-scrape-btn st-scrape-flipkart" onClick={() => handleScrape('flipkart')} disabled={scraping}>
            <StoreLogo store="flipkart" size={18} />
            <span>Flipkart</span>
          </button>
          <button className="st-scrape-btn st-scrape-croma" onClick={() => handleScrape('croma')} disabled={scraping}>
            <StoreLogo store="croma" size={18} />
            <span>Croma</span>
          </button>
        </div>
        {scrapeMsg && <p className="st-msg" style={{ marginTop: 12 }}>{scrapeMsg}</p>}
      </motion.div>

     
      </>)}
    </div>
  )
}
