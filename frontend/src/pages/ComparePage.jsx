import { useParams, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ExternalLink, ShoppingBag, Cpu, Store } from 'lucide-react'
import { getProductCompare, getProductById } from '../services/api'
import ProductImage from '../components/ProductImage'
import StoreLogo from '../components/StoreLogo'

const SPEC_FIELDS = [
  { key: 'brand', label: 'Brand' },
  { key: 'series', label: 'Series' },
  { key: 'modelNumber', label: 'Model Number' },
  { key: 'processor', label: 'Processor' },
  { key: 'gpu', label: 'GPU' },
  { key: 'ram', label: 'RAM' },
  { key: 'storage', label: 'Storage' },
  { key: 'screenSize', label: 'Display Size' },
  { key: 'resolution', label: 'Resolution' },
  { key: 'refreshRate', label: 'Refresh Rate' },
  { key: 'panelType', label: 'Panel Type' },
  { key: 'os', label: 'Operating System' },
  { key: 'battery', label: 'Battery' },
  { key: 'camera', label: 'Camera' },
  { key: 'connectivity', label: 'Connectivity' },
  { key: 'network', label: 'Network' },
  { key: 'color', label: 'Color' },
  { key: 'weight', label: 'Weight' },
  { key: 'dimensions', label: 'Dimensions' },
]

export default function ComparePage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('price')

  useEffect(() => {
    setLoading(true)
    Promise.all([
      getProductById(id).then(r => setProduct(r.data)),
      getProductCompare(id).then(r => setComparison(r.data)),
    ]).catch(err => {
      setError(err?.response?.data?.message || 'Failed to load comparison')
    }).finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="page">
      <div className="skeleton-detail">
        <div className="skeleton-line w-25" />
        <div className="skeleton-row"><div className="skeleton-img" /><div className="skeleton-body"><div className="skeleton-line w-75" /><div className="skeleton-line w-50" /></div></div>
      </div>
    </div>
  )
  if (error) return <div className="page"><p className="text-muted">{error}</p></div>
  if (!product) return <div className="page"><p className="text-muted">Product not found.</p></div>

  const p = comparison?.product || product
  const bestPrice = comparison?.priceComparison?.bestPrice || p.currentPrice
  const highestPrice = comparison?.priceComparison?.highestPrice || p.currentPrice
  const hasCrossStore = comparison?.priceComparison?.hasCrossStoreMatch || false
  const allOffers = [
    { store: p.store, price: p.currentPrice, originalPrice: p.originalPrice, url: p.url, image: p.image, rating: p.rating, inStock: p.inStock, availability: p.inStock !== false, seller: p.seller, delivery: p.delivery },
    ...(comparison?.matches || []).map(m => ({
      store: m.store, price: m.currentPrice, originalPrice: m.originalPrice, url: m.url, image: m.image, rating: m.rating, inStock: m.inStock, availability: m.inStock !== false, seller: m.seller, delivery: m.delivery, matchMethod: m.matchMethod, matchConfidence: m.matchConfidence,
    }))
  ].filter(o => o?.store && Number.isFinite(Number(o.price)))
   .sort((a, b) => Number(a.price) - Number(b.price))
  const offers = allOffers
  const stores = [...new Set(offers.map(o => o.store))]
  const bestOffer = offers[0] || null
  const priceMin = bestPrice
  const priceMax = highestPrice
  const priceRange = { min: priceMin, max: priceMax, spread: Math.max(0, priceMax - priceMin) }

  const specFieldsAvailable = SPEC_FIELDS.filter(f => p[f.key] && p[f.key] !== '')

  function priceForStore(storeName) {
    const o = offers.find(x => x.store === storeName)
    return o ? o.price : null
  }

  function originalPriceForStore(storeName) {
    const o = offers.find(x => x.store === storeName)
    return o ? o.originalPrice : null
  }

  function discountForStore(storeName) {
    const o = offers.find(x => x.store === storeName)
    if (!o) return 0
    return o.originalPrice > o.price ? Math.round((1 - o.price / o.originalPrice) * 100) : 0
  }

  function availabilityForStore(storeName) {
    const o = offers.find(x => x.store === storeName)
    if (!o) return null
    return o.availability !== false && o.inStock !== false
  }

  return (
    <div className="page">
      <Link to={`/products/${id}`} className="back-link">
        <ArrowLeft size={16} /> Back to Product Details
      </Link>

      <div className="cp-header">
        <div className="cp-header-img">
          <ProductImage src={p.image} name={p.name} />
        </div>
        <div className="cp-header-info">
          <h1 className="cp-title">{p.name}</h1>
          <div className="cp-badges">
            {p.brand && <span className="badge badge-brand">{p.brand}</span>}
            {p.category && <span className="badge badge-category">{p.category}</span>}
            {p.modelNumber && <span className="badge">{p.modelNumber}</span>}
          </div>
          {hasCrossStore && bestOffer && (
            <div className="cp-best-banner">
              <ShoppingBag size={16} />
              <span>Best price <strong>₹{bestOffer.price.toFixed(0)}</strong></span>
              <StoreLogo store={bestOffer.store} size={16} />
              <span className="cp-best-seller">{bestOffer.seller && `via ${bestOffer.seller}`}</span>
              {bestOffer.discount > 0 && <span className="badge badge-discount">-{bestOffer.discount}%</span>}
            </div>
          )}
        </div>
      </div>

      <div className="pd-tabs">
        <button className={`pd-tab ${activeTab === 'price' ? 'pd-tab-active' : ''}`} onClick={() => setActiveTab('price')}>
          <Store size={15} /> Price Comparison
        </button>
        <button className={`pd-tab ${activeTab === 'specs' ? 'pd-tab-active' : ''}`} onClick={() => setActiveTab('specs')}>
          <Cpu size={15} /> Side-by-Side Specs
        </button>
      </div>

      {activeTab === 'price' && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          {hasCrossStore && bestOffer ? (
            <>
              <div className="pd-best-deal pd-best-deal-premium">
                <div className="pd-best-deal-ribbon">Best Price</div>
                <div className="pd-best-deal-body">
                  <div className="pd-best-deal-store-row">
                    <StoreLogo store={bestOffer.store} size={22} />
                    <span className={`pd-store-label store-${bestOffer.store}`}>{bestOffer.store}</span>
                  </div>
                  <div className="pd-best-deal-price-row">
                    <span className="pd-best-deal-price">₹{bestOffer.price.toFixed(0)}</span>
                    {bestOffer.originalPrice > bestOffer.price && (
                      <span className="pd-best-deal-orig"><s>₹{bestOffer.originalPrice.toFixed(0)}</s></span>
                    )}
                    {bestOffer.discount > 0 && <span className="pd-best-deal-discount">-{bestOffer.discount}%</span>}
                  </div>
                  {priceRange.spread > 0 && (
                    <div className="pd-best-deal-save">Save ₹{priceRange.spread.toFixed(0)} vs other stores</div>
                  )}
                  <div className="pd-best-deal-meta">
                    {bestOffer.seller && <span className="pd-best-deal-meta-item">Seller: {bestOffer.seller}</span>}
                    {bestOffer.rating > 0 && <span className="pd-best-deal-meta-item">★ {bestOffer.rating}</span>}
                    {bestOffer.delivery && <span className="pd-best-deal-meta-item">{bestOffer.delivery}</span>}
                  </div>
                  {bestOffer.url && (
                    <a href={bestOffer.url} target="_blank" rel="noopener noreferrer" className="pd-best-deal-btn">
                      <ShoppingBag size={15} /> Buy Now
                    </a>
                  )}
                </div>
              </div>

              <div className="pd-price-range">
                <div className="pd-price-range-header">
                  <span>Price Range</span>
                  <span>₹{priceRange.min.toFixed(0)} – ₹{priceRange.max.toFixed(0)}</span>
                </div>
                <div className="pd-price-range-track">
                  <div className="pd-price-range-fill" style={{ width: `${priceRange.max > 0 ? ((priceRange.max - priceRange.min) / priceRange.max) * 100 : 0}%` }} />
                </div>
                <div className="pd-price-range-labels">
                  <span className="pd-price-range-low">₹{priceRange.min.toFixed(0)}</span>
                  <span className="pd-price-range-high">₹{priceRange.max.toFixed(0)}</span>
                </div>
              </div>

              <div className="pd-compare">
                <h2 className="pd-compare-title">All Offers</h2>
                <div className="pd-compare-table">
                  <div className="pd-compare-head">
                    <span className="pd-compare-col-store">Store</span>
                    <span className="pd-compare-col-price">Price</span>
                    <span className="pd-compare-col-save">Savings</span>
                    <span className="pd-compare-col-action">Action</span>
                  </div>
                  {offers.map((offer, idx) => {
                    const isBest = offer.store === bestOffer.store && offer.price === bestOffer.price
                    const saveAmt = offer.price - bestOffer.price
                    const savePct = bestOffer.price > 0 ? Math.round((saveAmt / offer.price) * 100) : 0
                    const discount = offer.originalPrice > offer.price ? Math.round((1 - offer.price / offer.originalPrice) * 100) : 0
                    return (
                      <div key={offer.productId || idx} className={`pd-compare-row ${isBest ? 'pd-compare-row-best' : ''}`}>
                        <span className="pd-compare-col-store">
                          <StoreLogo store={offer.store} size={24} />
                          {isBest && <span className="pd-compare-best-tag">BEST</span>}
                          <span className="pd-compare-store-meta">
                            {offer.seller && <span className="pd-compare-seller-name">{offer.seller}</span>}
                            {offer.rating > 0 && <span className="pd-compare-store-rating">★ {offer.rating}</span>}
                          </span>
                        </span>
                        <span className="pd-compare-col-price">
                          <span className="pd-compare-price">₹{offer.price?.toFixed(0)}</span>
                          {discount > 0 && <span className="pd-compare-discount">-{discount}%</span>}
                          {offer.originalPrice > offer.price && (
                            <span className="pd-compare-orig-label"><s>₹{offer.originalPrice.toFixed(0)}</s></span>
                          )}
                        </span>
                        <span className={`pd-compare-col-save ${saveAmt > 0 ? 'pd-save-positive' : 'pd-save-none'}`}>
                          {saveAmt > 0 ? (
                            <><span className="pd-save-amt">+₹{saveAmt.toFixed(0)}</span><span className="pd-save-pct">({savePct}%)</span></>
                          ) : isBest ? <span className="pd-best-label">Best Price</span> : '—'}
                        </span>
                        <span className="pd-compare-col-action">
                          {offer.url && offer.inStock !== false ? (
                            <a href={offer.url} target="_blank" rel="noopener noreferrer" className="pd-compare-buy" style={{background:'var(--primary)'}}>
                              Buy Now <ExternalLink size={11} />
                            </a>
                          ) : offer.url ? (
                            <a href={offer.url} target="_blank" rel="noopener noreferrer" className="pd-compare-buy" style={{background:'#6b7280'}}>
                              View <ExternalLink size={11} />
                            </a>
                          ) : <span className="text-muted">—</span>}
                          {offer.availability === false && <span className="pd-compare-oos">Out of Stock</span>}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="pd-single">
              <div className="pd-single-header">Available only on <strong>{p.store}</strong></div>
              <div className="pd-single-price">
                <span className={`pd-store-badge store-${p.store}`}>{p.store}</span>
                <span className="pd-single-amount">₹{p.currentPrice?.toFixed(0)}</span>
              </div>
              <p className="pd-single-note">No cross-store comparison available.</p>
            </div>
          )}
        </motion.div>
      )}

      {activeTab === 'specs' && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="cp-section-title">Side-by-Side Specification Comparison</h2>
          <div className="sc-table">
            <div className="sc-head">
              <span className="sc-col-spec">Specification</span>
              {stores.map(s => (
                <span key={s} className="sc-col-store"><StoreLogo store={s} size={15} label={s} /></span>
              ))}
            </div>

            <div className="sc-row">
              <span className="sc-col-spec sc-label">Price</span>
              {stores.map(s => {
                const price = priceForStore(s)
                const orig = originalPriceForStore(s)
                const disc = discountForStore(s)
                const avail = availabilityForStore(s)
                const isBest = bestOffer && s === bestOffer.store && price === bestOffer.price
                return (
                  <span key={s} className={`sc-col-store sc-value ${isBest ? 'sc-value-best' : ''}`}>
                    {price != null ? (
                      <>
                        <span className="sc-price">₹{price.toFixed(0)}</span>
                        {disc > 0 && <span className="sc-discount">-{disc}%</span>}
                        {orig > price && <span className="sc-orig"><s>₹{orig.toFixed(0)}</s></span>}
                        {avail === false && <span className="sc-avail">Out of stock</span>}
                      </>
                    ) : '—'}
                  </span>
                )
              })}
            </div>

            {specFieldsAvailable.map(f => (
              <div key={f.key} className="sc-row">
                <span className="sc-col-spec sc-label">{f.label}</span>
                {stores.map(s => (
                  <span key={s} className="sc-col-store sc-value">{p[f.key]}</span>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
