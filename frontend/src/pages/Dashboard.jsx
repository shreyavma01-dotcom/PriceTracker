import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, TrendingDown, Store, Package, BarChart3, Sparkles, Zap, ArrowRight, Clock, Laptop, Home, Refrigerator, WashingMachine, Headphones, Monitor, Printer, Speaker, Watch, Camera, Tablet, Wind, CookingPot, Droplet, Wifi, Battery, Keyboard, Mouse } from 'lucide-react'
import { getProducts, getReports } from '../services/api'
import ProductImage from '../components/ProductImage'

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } }
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

const CATEGORY_ICONS = {
  Mobile: Package,
  Laptops: Laptop,
  TVs: Home,
  'Washing Machine': WashingMachine,
  Refrigerator: Refrigerator,
  'Air Conditioner': Wind,
  Monitor: Monitor,
  Printer: Printer,
  Speaker: Speaker,
  Soundbar: Speaker,
  Earbuds: Headphones,
  Headphones: Headphones,
  'Smart Watch': Watch,
  Camera: Camera,
  Tablet: Tablet,
  Microwave: CookingPot,
  'Air Cooler': Wind,
  'Water Purifier': Droplet,
  'Vacuum Cleaner': Zap,
  Dishwasher: CookingPot,
  Router: Wifi,
  'Power Bank': Battery,
  Keyboard: Keyboard,
  Mouse: Mouse,
}

const CATEGORY_GRADIENTS = {
  Mobile: { from: '#3b82f6', to: '#2563eb' },
  Laptops: { from: '#4F46E5', to: '#4338CA' },
  TVs: { from: '#6366f1', to: '#4f46e5' },
  'Washing Machine': { from: '#06b6d4', to: '#0891b2' },
  Refrigerator: { from: '#22c55e', to: '#16a34a' },
  'Air Conditioner': { from: '#0ea5e9', to: '#0284c7' },
  Monitor: { from: '#8b5cf6', to: '#7c3aed' },
  Printer: { from: '#ec4899', to: '#db2777' },
  Speaker: { from: '#f97316', to: '#ea580c' },
  Soundbar: { from: '#eab308', to: '#ca8a04' },
  Earbuds: { from: '#14b8a6', to: '#0d9488' },
  Headphones: { from: '#a855f7', to: '#9333ea' },
  'Smart Watch': { from: '#06b6d4', to: '#0891b2' },
  Camera: { from: '#64748b', to: '#475569' },
  Tablet: { from: '#6366f1', to: '#4f46e5' },
  Microwave: { from: '#f97316', to: '#ea580c' },
  'Air Cooler': { from: '#0ea5e9', to: '#0284c7' },
  'Water Purifier': { from: '#3b82f6', to: '#1d4ed8' },
  'Vacuum Cleaner': { from: '#64748b', to: '#475569' },
  Dishwasher: { from: '#14b8a6', to: '#0d9488' },
  Router: { from: '#8b5cf6', to: '#6d28d9' },
  'Power Bank': { from: '#f59e0b', to: '#d97706' },
  Keyboard: { from: '#4F46E5', to: '#4338CA' },
  Mouse: { from: '#6366f1', to: '#4f46e5' },
}


export default function Dashboard({ onSearch }) {
  const [total, setTotal] = useState(0)
  const [stores, setStores] = useState([])
  const [categories, setCategories] = useState([])
  const [hotDeals, setHotDeals] = useState([])
  const [recent, setRecent] = useState([])
  const [reportData, setReportData] = useState(null)
  const [searchVal, setSearchVal] = useState('')

  const ALLOWED_CATEGORIES = ['Mobiles', 'Laptops', 'TVs', 'Washing Machine', 'Refrigerator', 'Air Conditioner', 'Microwave', 'Monitor', 'Printer', 'Speaker', 'Soundbar', 'Earbuds', 'Headphones', 'Smart Watch', 'Camera', 'Tablet', 'Air Cooler', 'Water Purifier', 'Vacuum Cleaner', 'Dishwasher', 'Router', 'Power Bank', 'Keyboard', 'Mouse']

  useEffect(() => {
    getProducts({ limit: 8, sort: '-priceChange' })
      .then((res) => {
        const allowedSet = new Set(ALLOWED_CATEGORIES.map(c => c.toLowerCase()))
        const cats = (res.data.categories || []).filter((c) => allowedSet.has(String(c).toLowerCase()))
        setTotal(res.data.total || 0)
        setStores(res.data.stores || [])
        setCategories(cats)
        const list = res.data.products || res.data || []
        setHotDeals(list.filter((p) => p.priceChange < 0 && allowedSet.has(String(p.category).toLowerCase())).slice(0, 6))
      })
      .catch(() => {})
    getProducts({ limit: 5, sort: '-lastChecked' })
      .then((res) => {
        const allowedSet = new Set(ALLOWED_CATEGORIES.map(c => c.toLowerCase()))
        const list = res.data.products || res.data || []
        setRecent(list.filter((p) => allowedSet.has(String(p.category).toLowerCase())))
      })
      .catch(() => {})
    getReports().then((res) => setReportData(res.data)).catch(() => {})
  }, [])


  const handleSubmit = (e) => {
    e.preventDefault()
    if (onSearch && searchVal.trim()) onSearch(searchVal.trim())
  }

  const avgByCat = reportData?.avgByCategory || []

  const catCounts = {}
  for (const c of avgByCat) {
    catCounts[c.category] = c.count
  }

  const totalAvg = avgByCat.reduce((s, c) => s + c.avgPrice * c.count, 0)
  const totalCount = avgByCat.reduce((s, c) => s + c.count, 0)
  const weightedAvg = totalCount > 0 ? Math.round(totalAvg / totalCount) : 0

  const stats = [
    { label: 'Products Tracked', value: total || totalCount, icon: Package, color: '#3B82F6' },
    { label: 'Stores', value: stores.length, icon: Store, color: '#06B6D4' },
    { label: 'Categories', value: categories.length, icon: BarChart3, color: '#8B5CF6' },
    { label: 'Average Price', value: weightedAvg ? `₹${weightedAvg.toLocaleString()}` : '--', icon: Zap, color: '#F59E0B' },
  ]

  return (
    <div className="page">
      <motion.div className="hero-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="hero-glow hero-glow-1" />
        <div className="hero-glow hero-glow-2" />
        <div className="hero-glow hero-glow-3" />

        <div className="hero-badge">
          <Sparkles size={14} />
          India's Smartest Price Tracker
        </div>

        <div className="hero-logos">
          <span className="hero-logo store-amazon">amazon</span>
          <span className="hero-logo-dot">•</span>
          <span className="hero-logo store-flipkart">flipkart</span>
          <span className="hero-logo-dot">•</span>
          <span className="hero-logo store-croma">croma</span>
        </div>

        <h1 className="hero-title">
          Track <span className="hero-highlight">Real Prices</span><br />
          Across Every Store
        </h1>
        <p className="hero-subtitle">
          Monitor Amazon, Flipkart and Croma prices in real time. Get notified instantly when prices drop.
        </p>
        <form className="hero-search" onSubmit={handleSubmit}>
          <Search size={18} className="hero-search-icon" />
          <input
            type="text"
            placeholder="Search a product or paste a store link..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
          <button type="submit" className="hero-search-btn">Search</button>
        </form>

        <div className="hero-trust">
          <div className="hero-trust-item">
            <span className="hero-trust-check">✓</span>
            <span>2000+ Products</span>
          </div>
          <div className="hero-trust-item">
            <span className="hero-trust-check">✓</span>
            <span>3 Stores</span>
          </div>
          <div className="hero-trust-item">
            <span className="hero-trust-check">✓</span>
            <span>Real-Time Tracking</span>
          </div>
        </div>
      </motion.div>

      <motion.div className="dh-stats" variants={container} initial="hidden" animate="show">
        {stats.map((s) => (
          <motion.div key={s.label} className="dh-stat" variants={item}>
            <div className="dh-stat-icon" style={{ background: `${s.color}15` }}>
              <s.icon size={20} style={{ color: s.color }} />
            </div>
            <div className="dh-stat-body">
              <span className="dh-stat-value">{s.value}</span>
              <span className="dh-stat-label">{s.label}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <motion.div className="dh-cat-header" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
        <h2>Browse Categories</h2>
      </motion.div>
      <motion.div className="dh-cat-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        {categories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat] || Package
          const grad = CATEGORY_GRADIENTS[cat] || { from: '#3B82F6', to: '#4F46E5' }
          const count = catCounts[cat] || 0
          return (
            <Link key={cat} to={`/products?category=${cat}`} className="dh-cat-card">
              <div
                className="dh-cat-icon-wrap"
                style={{ background: `linear-gradient(135deg, ${grad.from}22, ${grad.to}11)` }}
              >
                <div className="dh-cat-icon-inner" style={{ background: `linear-gradient(135deg, ${grad.from}, ${grad.to})` }}>
                  <Icon size={18} strokeWidth={2} />
                </div>
              </div>
              <span className="dh-cat-label">{cat}</span>
              <span className="dh-cat-count">{count} products</span>
            </Link>
          )
        })}
        <Link to="/products" className="dh-cat-card dh-cat-all">
          <div className="dh-cat-icon-wrap" style={{ background: 'rgba(255,255,255,0.03)' }}>
            <div className="dh-cat-icon-inner" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <ArrowRight size={18} strokeWidth={2} />
            </div>
          </div>
          <span className="dh-cat-label">View All</span>
          <span className="dh-cat-count">{totalCount} total</span>
        </Link>
      </motion.div>

      <motion.div className="dh-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <div className="dh-section-header">
          <h2><TrendingDown size={18} /> Hot Deals</h2>
          <Link to="/price-drops" className="dh-section-link">View all <ArrowRight size={14} /></Link>
        </div>
        {hotDeals.length === 0 ? (
          <div className="dh-empty">
            <div className="dh-empty-icon">
              <TrendingDown size={32} />
            </div>
            <h3 className="dh-empty-title">No deals yet</h3>
            <p className="dh-empty-desc">Price drops will appear here once we detect changes across stores.</p>
            <Link to="/products" className="dh-empty-btn">Browse Products</Link>
          </div>
        ) : (
          <motion.div className="dh-deals-grid" variants={container} initial="hidden" animate="show">
            {hotDeals.map((p) => {
              const oldPrice = p.priceChange < 0
                ? p.currentPrice / (1 + p.priceChange / 100)
                : 0
              return (
                <motion.div key={p._id} variants={item}>
                  <Link to={`/products/${p._id}`} className="dh-deal-card">
                    <div className="dh-deal-badge">{Math.abs(p.priceChange).toFixed(0)}% OFF</div>
                    <ProductImage src={p.image} name={p.name} className="dh-deal-img" />
                    <div className="dh-deal-body">
                      <span className={`dh-store-badge store-${p.store}`}>{p.store}</span>
                      <h3 className="dh-deal-name">{p.name}</h3>
                      <div className="dh-deal-prices">
                        <span className="dh-deal-current">₹{p.currentPrice?.toFixed(0)}</span>
                        {oldPrice > 0 && (
                          <span className="dh-deal-old">₹{oldPrice.toFixed(0)}</span>
                        )}
                      </div>
                      {p.priceChange < 0 && (
                        <span className="dh-deal-drop">▼ {Math.abs(p.priceChange).toFixed(1)}% drop</span>
                      )}
                      <span className="dh-deal-cta">View Details →</span>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </motion.div>

      <div className="dh-bottom">
        <motion.div className="dh-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="dh-section-header">
            <h2><Clock size={18} /> Recently Updated</h2>
            <Link to="/products" className="dh-section-link">View all <ArrowRight size={14} /></Link>
          </div>
          {recent.length == 0 ? (
            <p className="text-muted">No products yet.</p>
          ) : (
            <div className="dh-recent-list">
              {recent.map((p) => (
                <Link key={p._id} to={`/products/${p._id}`} className="dh-recent-item">
                  <ProductImage src={p.image} name={p.name} className="dh-recent-img" />
                  <div className="dh-recent-info">
                    <span className="dh-recent-name">{p.name}</span>
                    <div className="dh-recent-meta">
                      <span className={`dh-store-badge store-${p.store}`}>{p.store}</span>
                      {p.category && <span className="dh-recent-cat">{p.category}</span>}
                    </div>
                  </div>
                  <div className="dh-recent-right">
                    <span className="dh-recent-price">₹{p.currentPrice?.toFixed(0)}</span>
                    {p.lastChecked && (
                      <span className="dh-recent-time">{timeAgo(p.lastChecked)}</span>
                    )}
                    {p.priceChange !== 0 && (
                      <span className={`dh-price-change ${p.priceChange > 0 ? 'up' : 'down'}`}>
                        {p.priceChange > 0 ? '▲' : '▼'} {Math.abs(p.priceChange).toFixed(1)}%
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </motion.div>

        {avgByCat.length > 0 && (
          <motion.div className="dh-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <div className="dh-section-header">
              <h2><BarChart3 size={18} /> Avg. Prices by Category</h2>
            </div>
            <div className="dh-avg-list">
              {avgByCat.map((c) => (
                <div key={c.category} className="dh-avg-item">
                  <span className="dh-avg-name">{c.category}</span>
                  <div className="dh-avg-bar-wrap">
                    <div className="dh-avg-bar" style={{ width: `${Math.min(100, (c.avgPrice / 150000) * 100)}%` }} />
                  </div>
                  <span className="dh-avg-price">₹{c.avgPrice?.toFixed(0)}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
