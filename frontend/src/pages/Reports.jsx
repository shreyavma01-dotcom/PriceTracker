import { motion } from 'framer-motion'
import { TrendingDown, TrendingUp, Package, Store, BarChart3, Zap } from 'lucide-react'
import { useReports } from '../hooks/useReports'
import { TopMoversChart } from '../components/Charts'
import StoreLogo from '../components/StoreLogo'


export default function Reports() {
  const { data, loading, error } = useReports()

  if (loading) return <p className="text-muted">Loading reports...</p>
  if (error) return <p className="text-muted">Failed to load reports.</p>
  if (!data) return null

  const { topRises = [], topDrops = [], avgByCategory = [], storeBreakdown = [] } = data

  const totalProducts = avgByCategory.reduce((s, c) => s + c.count, 0)
  const avgPriceAll = avgByCategory.length
    ? avgByCategory.reduce((s, c) => s + c.avgPrice, 0) / avgByCategory.length
    : 0
  const totalStores = storeBreakdown.length

  const stats = [
    { label: 'Products Tracked', value: totalProducts, icon: Package, color: '#4F46E5' },
    { label: 'Stores', value: totalStores, icon: Store, color: '#06B6D4' },
    { label: 'Categories', value: avgByCategory.length, icon: BarChart3, color: '#8B5CF6' },
    { label: 'Avg. Price', value: `₹${avgPriceAll.toFixed(0)}`, icon: Zap, color: '#F59E0B' },
  ]

  const maxAvgPrice = Math.max(...avgByCategory.map(c => c.avgPrice), 1)


  return (
    <div className="page">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rpt-header">
        <div>
          <h1>Reports & Analytics</h1>
          <p className="rpt-subtitle">Price trends, category breakdowns & store performance</p>
        </div>
      </motion.div>

      <motion.div className="rpt-stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
        {stats.map((s) => (
          <div key={s.label} className="rpt-stat-card">
            <div className="rpt-stat-icon" style={{ background: `${s.color}15`, color: s.color }}>
              <s.icon size={20} />
            </div>
            <div className="rpt-stat-body">
              <span className="rpt-stat-value">{s.value}</span>
              <span className="rpt-stat-label">{s.label}</span>
            </div>
          </div>
        ))}
      </motion.div>

      <div className="rpt-movers-grid">
        <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="rpt-card-header">
            <h2><TrendingDown size={18} className="rpt-green" /> Top Price Drops</h2>
            <span className="rpt-count-badge">{topDrops.length} items</span>
          </div>
          {topDrops.length > 0 ? (
            <>
              <div className="rpt-chart-wrap">
                <TopMoversChart data={topDrops.slice(0, 6)} type="down" />
              </div>
              <div className="rpt-table-wrap">
                <table className="rpt-table">
                  <thead>
                    <tr><th>Product</th><th>Store</th><th className="rpt-col-right">Change</th></tr>
                  </thead>
                  <tbody>
                    {topDrops.slice(0, 5).map((item, i) => (
                      <tr key={i}>
                        <td className="rpt-cell-name">{item.name}</td>
                        <td><span className={`rpt-store store-${item.store}`}>{item.store}</span></td>
                        <td className="rpt-col-right"><span className="rpt-change-down">▼ {Math.abs(item.priceChange).toFixed(1)}%</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="rpt-empty">No price drops recorded yet.</p>
          )}
        </motion.div>

        <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="rpt-card-header">
            <h2><TrendingUp size={18} className="rpt-red" /> Top Price Rises</h2>
            <span className="rpt-count-badge">{topRises.length} items</span>
          </div>
          {topRises.length > 0 ? (
            <>
              <div className="rpt-chart-wrap">
                <TopMoversChart data={topRises.slice(0, 6)} type="up" />
              </div>
              <div className="rpt-table-wrap">
                <table className="rpt-table">
                  <thead>
                    <tr><th>Product</th><th>Store</th><th className="rpt-col-right">Change</th></tr>
                  </thead>
                  <tbody>
                    {topRises.slice(0, 5).map((item, i) => (
                      <tr key={i}>
                        <td className="rpt-cell-name">{item.name}</td>
                        <td><span className={`rpt-store store-${item.store}`}>{item.store}</span></td>
                        <td className="rpt-col-right"><span className="rpt-change-up">▲ {item.priceChange.toFixed(1)}%</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="rpt-empty">No price rises recorded yet.</p>
          )}
        </motion.div>
      </div>

      <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <div className="rpt-card-header">
          <h2><BarChart3 size={18} /> Average Prices by Category</h2>
          <span className="rpt-count-badge">{avgByCategory.length} categories</span>
        </div>
        <div className="rpt-cat-grid">
          <div className="rpt-cat-chart">
            {avgByCategory.map((c) => (
              <div key={c.category} className="rpt-cat-row">
                <span className="rpt-cat-name">{c.category}</span>
                <div className="rpt-cat-bar-wrap">
                  <div
                    className="rpt-cat-bar"
                    style={{ width: `${(c.avgPrice / maxAvgPrice) * 100}%` }}
                  />
                </div>
                <span className="rpt-cat-price">₹{c.avgPrice.toFixed(0)}</span>
              </div>
            ))}
          </div>
          <div className="rpt-cat-detail">
            <table className="rpt-table">
              <thead>
                <tr><th>Category</th><th className="rpt-col-right">Products</th><th className="rpt-col-right">Avg Price</th><th className="rpt-col-right">Min</th><th className="rpt-col-right">Max</th></tr>
              </thead>
              <tbody>
                {avgByCategory.map((c) => (
                  <tr key={c.category}>
                    <td className="rpt-cell-name">{c.category}</td>
                    <td className="rpt-col-right">{c.count}</td>
                    <td className="rpt-col-right">₹{c.avgPrice.toFixed(0)}</td>
                    <td className="rpt-col-right">₹{c.minPrice.toFixed(0)}</td>
                    <td className="rpt-col-right">₹{c.maxPrice.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>

      <motion.div className="rpt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="rpt-card-header">
          <h2><Store size={18} /> Store Breakdown</h2>
        </div>
        <div className="rpt-store-grid">
          {storeBreakdown.map((s) => (
            <div key={s.store} className="rpt-store-card">
              <StoreLogo store={s.store} size={14} label={s.store} />
              <div className="rpt-store-stat">
                <span className="rpt-store-count">{s.count}</span>
                <span className="rpt-store-label">products</span>
              </div>
              <div className="rpt-store-stat">
                <span className="rpt-store-count">₹{s.avgPrice.toLocaleString()}</span>
                <span className="rpt-store-label">avg price</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}