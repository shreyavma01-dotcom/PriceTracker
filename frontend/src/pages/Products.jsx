import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, X, SlidersHorizontal, ShoppingBag, Store, ChevronRight, LayoutGrid, Columns } from 'lucide-react'
import { getProducts, getProductGroups } from '../services/api'
import ProductImage from '../components/ProductImage'

const VIEWS = [
  { key: 'grid', icon: LayoutGrid, label: 'Grid' },
  { key: 'grouped', icon: Columns, label: 'Grouped' },
]

export default function Products({ globalSearch }) {
  const [searchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(globalSearch || searchParams.get('search') || '')
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [store, setStore] = useState('')
  const [categories, setCategories] = useState([])
  const [stores, setStores] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [view, setView] = useState('grid')
  const [matchGroups, setMatchGroups] = useState([])
  const [groupsLoading, setGroupsLoading] = useState(false)

  useEffect(() => {
    if (globalSearch) setSearch(globalSearch)
  }, [globalSearch])

  useEffect(() => {
    const cat = searchParams.get('category') || ''
    const q = searchParams.get('search') || ''
    setCategory(cat)
    if (q) setSearch(q)
  }, [searchParams])

  useEffect(() => {
    setLoading(true)
  }, [search, category, store])

  useEffect(() => {
    setLoading(true)
    const params = { page: 1, limit: 200 }
    if (search) params.search = search
    if (category) params.category = category
    if (store) params.store = store
    getProducts(params)
      .then((res) => {
        const data = res.data.products || res.data || []
        setProducts(data)
        if (res.data.categories) setCategories(res.data.categories)
        if (res.data.stores) setStores(res.data.stores)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [search, category, store])

  useEffect(() => {
    setGroupsLoading(true)
    getProductGroups({ search, category, store })
      .then((res) => setMatchGroups(res.data.groups || []))
      .catch(() => {})
      .finally(() => setGroupsLoading(false))
  }, [search, category, store])

  const isGrid = view === 'grid'
  const showLoading = loading || (isGrid ? false : groupsLoading)

  return (
    <div className="page">
      <div className="page-header-row">
        <h1>Products</h1>
      </div>

      <div className="products-toolbar">
        <div className="search-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search products across stores..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className="search-clear" onClick={() => setSearch('')}>
              <X size={16} />
            </button>
          )}
        </div>

        <div className="pv-view-toggle">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              className={`pv-view-btn ${view === v.key ? 'active' : ''}`}
              onClick={() => setView(v.key)}
              title={v.label}
            >
              <v.icon size={16} />
            </button>
          ))}
        </div>

        <button className={`toolbar-filter-btn ${showFilters || category || store ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={16} />
          Filters
        </button>
      </div>

      {showFilters && (
        <motion.div className="filter-panel" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
          <div className="filter-group">
            <label>Category</label>
            <div className="filter-chips">
              <button className={`chip ${!category ? 'chip-active' : ''}`} onClick={() => setCategory('')}>All</button>
              {categories.map((c) => (
                <button key={c} className={`chip ${category === c ? 'chip-active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label>Store</label>
            <div className="filter-chips">
              <button className={`chip ${!store ? 'chip-active' : ''}`} onClick={() => setStore('')}>All</button>
              {stores.map((s) => (
                <button key={s} className={`chip ${store === s ? 'chip-active' : ''}`} onClick={() => setStore(s)}>{s}</button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {showLoading ? (
        <div className={isGrid ? 'product-grid' : 'ps-grid'}>
          {[1,2,3,4,5,6].map((i) => (
            isGrid ? (
              <div key={i} className="skeleton-card">
                <div className="skeleton-img" />
                <div className="skeleton-body">
                  <div className="skeleton-line w-75" />
                  <div className="skeleton-line w-50" />
                </div>
              </div>
            ) : (
              <div key={i} className="ps-card skeleton">
                <div className="ps-card-img skeleton-img" />
                <div className="ps-card-body">
                  <div className="skeleton-line w-75" />
                  <div className="skeleton-line w-50" />
                  <div className="skeleton-line w-25" />
                </div>
              </div>
            )
          ))}
        </div>
      ) : isGrid && products.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={40} />
          <h3>No products found</h3>
          <p className="text-muted">Try a different search or filter.</p>
        </div>
      ) : !isGrid && matchGroups.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={40} />
          <h3>No products found</h3>
          <p className="text-muted">Try a different search or filter.</p>
        </div>
      ) : isGrid ? (
        <motion.div className="product-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {products.map((item) => (
            <Link key={item._id} to={`/products/${item._id}`} className="product-card">
              <div className="product-card-img-wrap">
                {item.originalPrice > item.currentPrice && (
                  <div className="product-card-discount">
                    {Math.round((1 - item.currentPrice / item.originalPrice) * 100)}% OFF
                  </div>
                )}
                <ProductImage src={item.image} name={item.name} className="product-image" />
              </div>
              <div className="product-info">
                <span className={`deal-store-badge store-${item.store}`}>{item.store}</span>
                <h3 className="product-name">{item.name}</h3>
                <div className="product-price-row">
                  <span className="current-price">₹{item.currentPrice?.toFixed(0)}</span>
                  {item.originalPrice > item.currentPrice && (
                    <span className="original-price"><s>₹{item.originalPrice.toFixed(0)}</s></span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </motion.div>
      ) : (
        <motion.div className="ps-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {matchGroups.map((group) => {
            const first = group.items[0]
            const isMulti = group.hasComparisons
            const best = group.best || first
            return (
              <Link
                key={group.key}
                to={`/products/${best._id}`}
                className="ps-card"
              >
                <div className="ps-card-img">
                  <ProductImage src={first.image} name={first.name} />
                </div>
                <div className="ps-card-body">
                  <h3 className="ps-card-name">{first.name}</h3>
                  <div className="ps-card-price">
                    <span className="ps-card-price-amount">₹{best.currentPrice?.toFixed(0)}</span>
                    {isMulti && (
                      <span className={`ps-card-store store-${best.store}`}>{best.store}</span>
                    )}
                  </div>
                  {isMulti ? (
                    <div className="ps-card-footer">
                      <span className="ps-card-stores">
                        <Store size={12} /> {group.storeCount} {group.storeCount === 1 ? 'Store' : 'Stores'}
                      </span>
                      <span className="ps-card-link">
                        View Comparison <ChevronRight size={14} />
                      </span>
                    </div>
                  ) : (
                    <div className="ps-card-footer">
                      <span className="ps-card-single-note">
                        Available on <strong>{first.store}</strong> only
                      </span>
                      <span className="ps-card-link">
                        View Details <ChevronRight size={14} />
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            )
          })}
        </motion.div>
      )}
    </div>
  )
}
