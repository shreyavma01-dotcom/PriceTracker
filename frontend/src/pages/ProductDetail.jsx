import { useParams, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ExternalLink, TrendingDown, TrendingUp, BarChart3, Star, ShoppingBag, Bell, BellOff, Copy, Check, Tag, Activity } from 'lucide-react'
import { useProductDetail } from '../hooks/useProductDetail'
import { getPriceComparison, createWatch, getWatches } from '../services/api'
import ProductImage from '../components/ProductImage'
import { PriceHistoryChart } from '../components/Charts'

export default function ProductDetail() {
  const { id } = useParams()
  const { product, history, loading, error } = useProductDetail(id)
  const [comparison, setComparison] = useState(null)
  const [targetPrice, setTargetPrice] = useState('')
  const [watchActive, setWatchActive] = useState(false)
  const [watchMsg, setWatchMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState('deal')

  useEffect(() => {
    if (!product) return
    getPriceComparison(id)
      .then((res) => setComparison(res.data))
      .catch(() => {})
    getWatches(id).then((res) => {
      if (res.data.watches?.length) setWatchActive(true)
    }).catch(() => {})
  }, [product, id])

  const handleWatch = async () => {
    const price = parseFloat(targetPrice)
    if (!price || price <= 0) {
      setWatchMsg('Enter a valid target price')
      setTimeout(() => setWatchMsg(''), 3000)
      return
    }
    try {
      await createWatch(id, price, '')
      setWatchActive(true)
      setWatchMsg(`Alert set at ₹${price.toFixed(0)}`)
      setTimeout(() => setWatchMsg(''), 3000)
    } catch (err) {
      console.error('Watch create error:', err?.response?.data || err.message || err)
      setWatchMsg(err?.response?.data?.error || 'Failed to set alert')
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const alternatives = comparison?.alternatives || []
  const hasComparisons = alternatives.length > 0
  const allOffers = hasComparisons ? [comparison.product, ...alternatives] : [product]
  const sortedOffers = [...allOffers].sort((a, b) => a.currentPrice - b.currentPrice)
  const bestOffer = sortedOffers[0]
  const highestOffer = sortedOffers[sortedOffers.length - 1]
  const savings = hasComparisons ? highestOffer.currentPrice - bestOffer.currentPrice : 0

  const prices = history.map((h) => h.newPrice ?? h.price).filter(Boolean)
  const lowestEver = prices.length > 0 ? Math.min(...prices) : null
  const highestEver = prices.length > 0 ? Math.max(...prices) : null

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const recentHistory = history.filter((h) => new Date(h.detectedAt || h.date) >= thirtyDaysAgo)
  const firstRecent = recentHistory.length > 0 ? recentHistory[recentHistory.length - 1] : null
  const lastRecent = recentHistory.length > 0 ? recentHistory[0] : null
  const change30d = firstRecent && lastRecent
    ? (lastRecent.newPrice ?? lastRecent.price) - (firstRecent.newPrice ?? firstRecent.price)
    : null

  const lastUpdated = product?.lastChecked
    ? new Date(product.lastChecked).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  const chartData = history.map((h) => ({ date: h.detectedAt || h.date, price: h.newPrice ?? h.price }))

  if (loading) {
    return (
      <div className="page">
        <div className="skeleton-detail">
          <div className="skeleton-line w-25" />
          <div className="skeleton-row">
            <div className="skeleton-img" />
            <div className="skeleton-body">
              <div className="skeleton-line w-75" />
              <div className="skeleton-line w-50" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) return <p className="text-muted">Failed to load product.</p>
  if (!product) return <p className="text-muted">Product not found.</p>

  return (
    <div className="page">
      <Link to="/products" className="back-link">
        <ArrowLeft size={16} /> Back to Products
      </Link>

      {/* ── TOP SECTION: Image + Info + Current Store Price + Buy ── */}
      <div className="pd-top">
        <div className="pd-top-img">
          <ProductImage src={product.image} name={product.name} />
        </div>
        <div className="pd-top-info">
          <h1 className="pd-title">{product.name}</h1>
          <div className="pd-badges">
            <span className="badge badge-category">{product.category}</span>
            {product.brand && <span className="badge badge-brand">{product.brand}</span>}
          </div>
          {product.rating && (
            <div className="pd-rating">
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              <span>{product.rating}</span>
              {product.reviewCount > 0 && <span className="text-muted">({product.reviewCount} reviews)</span>}
            </div>
          )}
          <div className="pd-top-price-row">
            <span className={`pd-store-badge store-${product.store}`}>{product.store}</span>
            <span className="pd-top-price">₹{product.currentPrice?.toFixed(0)}</span>
            {product.originalPrice > product.currentPrice && (
              <span className="pd-top-orig"><s>₹{product.originalPrice.toFixed(0)}</s></span>
            )}
          </div>
          {product.url && (
            <a href={product.url} target="_blank" rel="noopener noreferrer" className="pd-top-buy">
              <ShoppingBag size={15} /> Buy on {product.store}
            </a>
          )}
        </div>
      </div>

      {/* ── TABS ── */}
      <div className="pd-tabs">
        <button className={`pd-tab ${tab === 'deal' ? 'pd-tab-active' : ''}`} onClick={() => setTab('deal')}>
          <Tag size={15} /> Best Deal
        </button>
        <button className={`pd-tab ${tab === 'history' ? 'pd-tab-active' : ''}`} onClick={() => setTab('history')}>
          <Activity size={15} /> Price History
        </button>
      </div>

      {tab === 'deal' ? (
        <>
          {/* ── MULTI-STORE: Best Deal Banner + Compare Table ── */}
          {hasComparisons && bestOffer ? (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
              <div className="pd-best-deal">
                <div className="pd-best-deal-label">Best Deal Available</div>
                <div className="pd-best-deal-body">
                  <span className={`pd-store-badge store-${bestOffer.store}`}>{bestOffer.store}</span>
                  <span className="pd-best-deal-price">₹{bestOffer.currentPrice.toFixed(0)}</span>
                </div>
                {savings > 0 && (
                  <div className="pd-best-deal-save">Save ₹{savings.toFixed(0)} compared to the highest-priced store.</div>
                )}
                {bestOffer.url && (
                  <a href={bestOffer.url} target="_blank" rel="noopener noreferrer" className="pd-best-deal-btn">
                    <ShoppingBag size={15} /> Buy on {bestOffer.store}
                  </a>
                )}
              </div>

              <div className="pd-compare">
                <h2 className="pd-compare-title">Compare Prices</h2>
                <div className="pd-compare-table">
                  <div className="pd-compare-head">
                    <span className="pd-compare-col-store">Store</span>
                    <span className="pd-compare-col-price">Price</span>
                    <span className="pd-compare-col-rating">Rating</span>
                    <span className="pd-compare-col-action">Action</span>
                  </div>
                  {sortedOffers.map((offer) => {
                    const isBest = offer._id === bestOffer._id
                    const hasRating = offer.rating != null && offer.rating > 0
                    return (
                      <div key={offer._id} className={`pd-compare-row ${isBest ? 'pd-compare-row-best' : ''}`}>
                        <span className="pd-compare-col-store">
                          <span className={`pd-store-badge store-${offer.store}`}>{offer.store}</span>
                          {isBest && <span className="pd-compare-best-tag">BEST</span>}
                        </span>
                        <span className="pd-compare-col-price">
                          <span className="pd-compare-price">₹{offer.currentPrice?.toFixed(0)}</span>
                          {offer.originalPrice > offer.currentPrice && (
                            <span className="pd-compare-orig"><s>₹{offer.originalPrice.toFixed(0)}</s></span>
                          )}
                        </span>
                        <span className="pd-compare-col-rating">
                          {hasRating ? (
                            <span className="pd-compare-rating">
                              <Star size={11} fill="#f59e0b" color="#f59e0b" /> {offer.rating}
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </span>
                        <span className="pd-compare-col-action">
                          {offer.url ? (
                            <a href={offer.url} target="_blank" rel="noopener noreferrer" className="pd-compare-buy">
                              Buy <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
              <div className="pd-single">
                <div className="pd-single-header">
                  Available only on <strong>{product.store}</strong>
                </div>
                <div className="pd-single-price">
                  <span className={`pd-store-badge store-${product.store}`}>{product.store}</span>
                  <span className="pd-single-amount">₹{product.currentPrice?.toFixed(0)}</span>
                </div>
                {product.url && (
                  <a href={product.url} target="_blank" rel="noopener noreferrer" className="pd-single-buy">
                    <ShoppingBag size={15} /> Buy on {product.store}
                  </a>
                )}
                <p className="pd-single-note">No cross-store comparison available.</p>
              </div>
            </motion.div>
          )}

          {/* ── PRICE ALERT ── */}
          <div className="pd-alert">
            <Bell size={14} />
            <span>Get alerted when price drops to</span>
            <div className="pd-alert-input">
              <span className="pd-alert-currency">₹</span>
              <input
                type="number"
                placeholder={product.currentPrice?.toFixed(0)}
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
              />
            </div>
            <button className={`btn-sm ${watchActive ? 'btn-success' : 'btn-primary'}`} onClick={handleWatch} disabled={watchActive}>
              {watchActive ? <BellOff size={13} /> : <Bell size={13} />}
              {watchActive ? 'Alert Set' : 'Alert Me'}
            </button>
            {watchMsg && <span className="pd-alert-msg">{watchMsg}</span>}
            <button className="pd-share-btn" onClick={handleCopyLink}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>
        </>
      ) : (
        <motion.div className="pd-history" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          <div className="pd-history-title"><BarChart3 size={18} /> Price History</div>

          <div className="pd-hist-stats">
            <div className="pd-hist-stat">
              <span className="pd-hist-stat-label">Current Price</span>
              <span className="pd-hist-stat-value">₹{product.currentPrice?.toFixed(0)}</span>
            </div>
            <div className="pd-hist-stat">
              <span className="pd-hist-stat-label">Lowest Price</span>
              <span className="pd-hist-stat-value">₹{lowestEver?.toFixed(0) || '—'}</span>
            </div>
            <div className="pd-hist-stat">
              <span className="pd-hist-stat-label">Highest Price</span>
              <span className="pd-hist-stat-value">₹{highestEver?.toFixed(0) || '—'}</span>
            </div>
          </div>

          {change30d !== null && (
            <div className="pd-change-banner">
              {change30d < 0 ? (
                <span className="pd-change-badge down"><TrendingDown size={14} /> Price dropped ₹{Math.abs(change30d).toFixed(0)} in the last 30 days</span>
              ) : change30d > 0 ? (
                <span className="pd-change-badge up"><TrendingUp size={14} /> Price increased ₹{change30d.toFixed(0)} in the last 30 days</span>
              ) : (
                <span className="pd-change-badge flat">Price unchanged in the last 30 days</span>
              )}
              {lastUpdated && <span className="pd-change-updated">Last updated {lastUpdated}</span>}
            </div>
          )}

          {chartData.length > 0 ? (
            <div className="pd-chart-wrap">
              <PriceHistoryChart data={chartData} />
            </div>
          ) : (
            <div className="empty-state">
              <BarChart3 size={32} />
              <p className="text-muted">Price history will appear after the next scrape detects changes.</p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
