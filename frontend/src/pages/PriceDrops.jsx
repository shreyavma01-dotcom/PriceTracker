import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getProducts } from '../services/api'
import ProductImage from '../components/ProductImage'
import StoreLogo from '../components/StoreLogo'

export default function PriceDrops() {
  const [products, setProducts] = useState([])

  useEffect(() => {
    getProducts({ sort: 'priceChange', limit: 20 })
      .then((res) => setProducts(res.data.products || res.data || []))
      .catch(() => {})
  }, [])

  return (
    <div className="page">
      <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>Price Drops</motion.h1>
      <p className="text-muted" style={{ marginBottom: 24 }}>Products with the biggest price decreases.</p>

      {products.length === 0 ? (
        <p className="text-muted">No data yet.</p>
      ) : (
        <motion.div className="product-grid" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}>
          {products.filter((p) => p.priceChange < 0).map((p) => (
            <motion.div key={p._id} variants={{ hidden: { opacity: 0, scale: 0.95 }, show: { opacity: 1, scale: 1 } }} whileHover={{ y: -4 }}>
              <Link to={`/products/${p._id}`} className="product-card">
                <div className="product-card-img-wrap">
                  <div className="product-card-discount">{Math.abs(p.priceChange).toFixed(0)}% OFF</div>
                  <ProductImage src={p.image} name={p.name} />
                </div>
                <div className="product-info">
                  <StoreLogo store={p.store} size={12} label={p.store} />
                  <h3 className="product-name">{p.name}</h3>
                  <div className="product-price-row">
                    <span className="current-price">₹{p.currentPrice?.toFixed(2)}</span>
                    <span className="price-change down">▼ {Math.abs(p.priceChange).toFixed(1)}%</span>
                  </div>
                  {p.url && (
                    <span
                      className="store-link"
                      onClick={(e) => { e.stopPropagation(); e.preventDefault(); window.open(p.url, '_blank', 'noopener') }}
                      role="link"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); window.open(p.url, '_blank', 'noopener') } }}
                    >
                      View on {p.store}
                    </span>
                  )}
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
