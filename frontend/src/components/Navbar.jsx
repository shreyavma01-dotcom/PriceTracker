import { useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Menu, X, Settings, TrendingDown, BarChart3, LayoutDashboard, Package, ScrollText, GitCompare, LogIn, LogOut, User } from 'lucide-react'
import { lookupUrl } from '../services/api'
import PriceAlerts from './PriceAlerts'
import { useAuth } from '../contexts/AuthContext'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/compare', label: 'Compare', icon: GitCompare },
  { to: '/price-drops', label: 'Price Drops', icon: TrendingDown },
  { to: '/reports', label: 'Analytics', icon: BarChart3, adminOnly: true },
  { to: '/logs', label: 'Logs', icon: ScrollText, adminOnly: true },
]

const STORE_PATTERNS = [/amazon\.(in|com)\//, /flipkart\.com\//, /croma\.com\//]

function isStoreUrl(text) {
  return STORE_PATTERNS.some((p) => p.test(text))
}

export default function Navbar({ onSearch }) {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchVal, setSearchVal] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const navigate = useNavigate()

  const visibleLinks = links.filter((l) => !l.adminOnly || user?.role === 'admin')

  const handleSearch = async (e) => {
    e.preventDefault()
    const val = searchVal.trim()
    if (!val) return

    if (isStoreUrl(val)) {
      setLookupLoading(true)
      try {
        const res = await lookupUrl(val)
        if (res.data.product) {
          navigate(`/products/${res.data.product._id}`)
        } else if (res.data.products?.length) {
          navigate(`/products/${res.data.products[0]._id}`)
        } else {
          if (onSearch) onSearch(val)
          navigate('/products')
        }
      } catch {
        if (onSearch) onSearch(val)
        navigate('/products')
      }
      setLookupLoading(false)
    } else {
      if (onSearch) onSearch(val)
      navigate('/products')
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="topbar-brand">
            <svg className="topbar-logo" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="lg" x1="0" y1="0" x2="32" y2="32">
                  <stop stopColor="var(--primary)"/>
                  <stop offset="1" stopColor="var(--primary-hover)"/>
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="8" fill="url(#lg)"/>
              <rect x="7" y="20" width="5" height="8" rx="1.5" fill="rgba(255,255,255,0.45)"/>
              <rect x="14" y="14" width="5" height="14" rx="1.5" fill="rgba(255,255,255,0.7)"/>
              <rect x="21" y="8" width="5" height="20" rx="1.5" fill="#fff"/>
            </svg>
            <span className="topbar-brand-text">PriceTracker</span>
          </Link>

          <nav className="topbar-nav">
            {visibleLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `topbar-link${isActive ? ' active' : ''}`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <form className="topbar-search" onSubmit={handleSearch}>
            <Search size={16} className="topbar-search-icon" />
            <input
              type="text"
              placeholder="Search product or paste a store link..."
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
            />
            {lookupLoading && <span className="topbar-search-loading" />}
          </form>

          <div className="topbar-actions">
            <PriceAlerts />
            {user ? (
              <>
                <Link to="/settings" className="topbar-icon-btn">
                  <Settings size={18} />
                </Link>
                <button type="button" className="topbar-user-btn" onClick={logout}>
                  <LogOut size={16} />
                  <span className="topbar-user-name">{user.name}</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="topbar-auth-link">
                  <LogIn size={15} />
                  <span>Sign in</span>
                </Link>
                <Link to="/register" className="topbar-auth-link topbar-auth-register">
                  <User size={15} />
                  <span>Register</span>
                </Link>
              </>
            )}
            <button className="topbar-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-nav"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {visibleLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
        
              <NavLink to="/settings" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>
                <Settings size={18} />
                <span>Settings</span>
              </NavLink>
        
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
