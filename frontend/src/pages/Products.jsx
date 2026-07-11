import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, X, SlidersHorizontal, ShoppingBag, ChevronRight, ChevronLeft, LayoutGrid, Columns, GitCompare, ChevronDown, RotateCcw, Star } from 'lucide-react'
import { getProducts } from '../services/api'
import ProductImage from '../components/ProductImage'
import StoreLogo from '../components/StoreLogo'

const VIEWS = [
  { key: 'grid', icon: LayoutGrid, label: 'Grid' },
  { key: 'grouped', icon: Columns, label: 'Grouped' },
]

const SORT_OPTIONS = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'price_asc', label: 'Price: Low \u2192 High' },
  { key: 'price_desc', label: 'Price: High \u2192 Low' },
  { key: 'discount', label: 'Biggest Discount' },
  { key: 'rating', label: 'Highest Rating' },
]

const DISCOUNT_OPTIONS = [10, 20, 30]
const RATING_OPTIONS = [4, 3]
const SHOW_LIMIT = 6

export default function Products({ globalSearch }) {
  const [searchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(globalSearch || searchParams.get('search') || '')
  const [category, setCategory] = useState(searchParams.get('category') || '')

  const [showFilters, setShowFilters] = useState(false)
  const [view, setView] = useState('grid')
  const [matchGroups, setMatchGroups] = useState([])
  const [groupsLoading, setGroupsLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [categories, setCategories] = useState([])
  const [stores, setStores] = useState([])
  const [brands, setBrands] = useState([])
  const [showAllBrands, setShowAllBrands] = useState(false)

  const [selectedBrands, setSelectedBrands] = useState([])
  const [selectedStores, setSelectedStores] = useState([])
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('relevance')
  const [selectedDiscount, setSelectedDiscount] = useState(null)
  const [selectedRating, setSelectedRating] = useState(null)

  const LIMIT = 24
  const MAX_PRICE = 250000

  const hasActiveFilters = selectedBrands.length || selectedStores.length || minPrice || maxPrice || sort !== 'relevance' || selectedDiscount || selectedRating

  useEffect(() => {
    if (globalSearch) { setSearch(globalSearch); setPage(1) }
  }, [globalSearch])

  useEffect(() => {
    const cat = searchParams.get('category') || ''
    const q = searchParams.get('search') || ''
    setCategory(cat)
    if (q) setSearch(q)
    setPage(1)
  }, [searchParams])

  useEffect(() => { setPage(1) }, [search, category, JSON.stringify(selectedBrands), JSON.stringify(selectedStores), minPrice, maxPrice, sort, selectedDiscount, selectedRating])

  useEffect(() => {
    setLoading(true)
    const params = { page, limit: LIMIT }
    if (search) params.search = search
    if (category) params.category = category
    if (selectedBrands.length) params.brand = selectedBrands.join(',')
    if (selectedStores.length) params.store = selectedStores.join(',')
    if (minPrice) params.minPrice = minPrice
    if (maxPrice) params.maxPrice = maxPrice
    if (sort !== 'relevance') params.sort = sort
    if (selectedDiscount) params.minDiscount = selectedDiscount
    if (selectedRating) params.minRating = selectedRating
    getProducts(params)
      .then((res) => {
        setProducts(res.data.products || [])
        setTotalPages(res.data.totalPages || 1)
        if (res.data.categories) setCategories(res.data.categories)
        if (res.data.stores) setStores(res.data.stores)
        if (res.data.brands) setBrands(res.data.brands)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [search, category, page, selectedBrands, selectedStores, minPrice, maxPrice, sort, selectedDiscount, selectedRating])

  useEffect(() => {
    setGroupsLoading(true)
    const params = { search, category, page: 1, limit: 200 }
    if (selectedBrands.length) params.brand = selectedBrands.join(',')
    if (selectedStores.length) params.store = selectedStores.join(',')
    if (minPrice) params.minPrice = minPrice
    if (maxPrice) params.maxPrice = maxPrice
    if (sort !== 'relevance') params.sort = sort
    if (selectedDiscount) params.minDiscount = selectedDiscount
    if (selectedRating) params.minRating = selectedRating
    getProducts(params)
      .then((res) => setMatchGroups(res.data.products || []))
      .catch(() => {})
      .finally(() => setGroupsLoading(false))
  }, [search, category, selectedBrands, selectedStores, minPrice, maxPrice, sort, selectedDiscount, selectedRating])

  const toggleBrand = (b) => {
    setSelectedBrands(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b])
  }

  const toggleStore = (s) => {
    setSelectedStores(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  const clearFilters = () => {
    setSelectedBrands([])
    setSelectedStores([])
    setMinPrice('')
    setMaxPrice('')
    setSort('relevance')
    setSelectedDiscount(null)
    setSelectedRating(null)
  }

  const isGrid = view === 'grid'
  const showLoading = loading || (isGrid ? false : groupsLoading)

  const displayedBrands = showAllBrands ? brands : brands.slice(0, SHOW_LIMIT)
  const hasMoreBrands = brands.length > SHOW_LIMIT

  const FilterSection = ({ title, children }) => (
    <div className="ps-filter-section">
      <div className="ps-filter-title">{title}</div>
      {children}
    </div>
  )

  const filterContent = (
    <div className="ps-filter-body">
      <FilterSection title="Brand">
        {displayedBrands.map(b => (
          <label key={b} className="ps-check-row">
            <input type="checkbox" checked={selectedBrands.includes(b)} onChange={() => toggleBrand(b)} />
            <span>{b}</span>
          </label>
        ))}
        {hasMoreBrands && (
          <button className="ps-show-more" onClick={() => setShowAllBrands(!showAllBrands)}>
            {showAllBrands ? 'Show Less' : `Show More...`} <ChevronDown size={14} style={{ transform: showAllBrands ? 'rotate(180deg)' : '' }} />
          </button>
        )}
      </FilterSection>

      <FilterSection title="Price">
        <div className="ps-price-range">
          <span className="ps-price-label">₹0</span>
          <div className="ps-price-track">
            <div className="ps-price-fill" style={{ left: `${(Number(minPrice) || 0) / MAX_PRICE * 100}%`, right: `${100 - (Number(maxPrice) || MAX_PRICE) / MAX_PRICE * 100}%` }} />
            <input
              type="range" min={0} max={MAX_PRICE} step={1000}
              value={minPrice || 0}
              onChange={e => setMinPrice(e.target.value === '0' ? '' : e.target.value)}
              className="ps-range-input ps-range-min"
            />
            <input
              type="range" min={0} max={MAX_PRICE} step={1000}
              value={maxPrice || MAX_PRICE}
              onChange={e => setMaxPrice(e.target.value === String(MAX_PRICE) ? '' : e.target.value)}
              className="ps-range-input ps-range-max"
            />
          </div>
          <span className="ps-price-label">₹{MAX_PRICE.toLocaleString()}</span>
        </div>
        <div className="ps-price-inputs">
          <div className="ps-price-field">
            <span className="ps-price-field-label">Min</span>
            <input type="text" inputMode="numeric" placeholder="0" value={minPrice} onChange={e => setMinPrice(e.target.value.replace(/\D/g, ''))} />
          </div>
          <span className="ps-price-sep">—</span>
          <div className="ps-price-field">
            <span className="ps-price-field-label">Max</span>
            <input type="text" inputMode="numeric" placeholder="2,50,000" value={maxPrice} onChange={e => setMaxPrice(e.target.value.replace(/\D/g, ''))} />
          </div>
        </div>
      </FilterSection>

      <FilterSection title="Sort By">
        {SORT_OPTIONS.map(opt => (
          <label key={opt.key} className="ps-radio-row">
            <input type="radio" name="sort" checked={sort === opt.key} onChange={() => setSort(opt.key)} />
            <span>{opt.label}</span>
          </label>
        ))}
      </FilterSection>

      <FilterSection title="Store">
        {stores.map(s => (
          <label key={s} className="ps-check-row">
            <input type="checkbox" checked={selectedStores.includes(s)} onChange={() => toggleStore(s)} />
            <span className="ps-store-label">{s.charAt(0).toUpperCase() + s.slice(1)}</span>
          </label>
        ))}
      </FilterSection>

      <FilterSection title="Discount">
        <div className="ps-chip-group">
          {DISCOUNT_OPTIONS.map(d => (
            <button key={d} className={`ps-toggle-chip ${selectedDiscount === d ? 'active' : ''}`} onClick={() => setSelectedDiscount(selectedDiscount === d ? null : d)}>
              {d}%+
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Rating">
        {RATING_OPTIONS.map(r => (
          <label key={r} className="ps-check-row">
            <input type="checkbox" checked={selectedRating === r} onChange={() => setSelectedRating(selectedRating === r ? null : r)} />
            <span className="ps-rating-label">
              {r}★ & Above <Star size={12} fill="currentColor" />
            </span>
          </label>
        ))}
      </FilterSection>

      {hasActiveFilters && (
        <button className="ps-clear-btn" onClick={clearFilters}>
          <RotateCcw size={14} /> Clear All
        </button>
      )}
    </div>
  )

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

        <button className={`toolbar-filter-btn ${showFilters || hasActiveFilters ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={16} />
          Filters
          {hasActiveFilters && <span className="filter-badge" />}
        </button>
      </div>

      <div className="ps-layout">
        <aside className={`ps-sidebar ${showFilters ? 'ps-sidebar-open' : ''}`}>
          <div className="ps-sidebar-header">
            <span>Filters</span>
            <button className="ps-sidebar-close" onClick={() => setShowFilters(false)}><X size={16} /></button>
          </div>
          {filterContent}
        </aside>

        {showFilters && <div className="ps-overlay" onClick={() => setShowFilters(false)} />}

        <main className="ps-main">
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
                <div key={item._id} className="product-card-wrap">
                  <Link to={`/products/${item._id}`} className="product-card">
                    <div className="product-card-img-wrap">
                      {item.originalPrice > item.currentPrice && (
                        <div className="product-card-discount">
                          {Math.round((1 - item.currentPrice / item.originalPrice) * 100)}% OFF
                        </div>
                      )}
                      <ProductImage src={item.image} name={item.name} className="product-image" />
                    </div>
                    <div className="product-info">
                      <h3 className="product-name">{item.name}</h3>
                      <div className="product-specs">
                        {item.processor && <span className="spec-chip">{item.processor}</span>}
                        {item.ram && <span className="spec-chip">{item.ram}</span>}
                        {item.storage && <span className="spec-chip">{item.storage}</span>}
                        {item.screenSize && <span className="spec-chip">{item.screenSize}</span>}
                      </div>
                      <div className="product-price-row">
                        <span className="current-price">₹{item.currentPrice?.toFixed(0)}</span>
                        {item.originalPrice > item.currentPrice && (
                          <span className="original-price"><s>₹{item.originalPrice.toFixed(0)}</s></span>
                        )}
                      </div>
                    </div>
                  </Link>
                  <Link to={`/compare/${item._id}`} className="product-card-compare-btn" title="Compare prices across stores">
                    <GitCompare size={13} /> Compare
                  </Link>
                </div>
              ))}
            </motion.div>
          ) : null}

          {isGrid && totalPages > 1 && !loading && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={16} /> Prev
              </button>
              <div className="page-numbers">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 2)
                  .map((n, idx, arr) => (
                    <span key={n} style={{ display: 'contents' }}>
                      {idx > 0 && arr[idx - 1] !== n - 1 && <span className="page-num" style={{ border: 'none', cursor: 'default' }}>...</span>}
                      <button className={`page-num ${page === n ? 'active' : ''}`} onClick={() => setPage(n)} style={page === n ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' } : {}}>
                        {n}
                      </button>
                    </span>
                  ))}
              </div>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}

          {!isGrid && (
            <motion.div className="ps-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {matchGroups.map((item) => (
                <div key={item._id} className="product-card-wrap">
                  <Link to={`/products/${item._id}`} className="ps-card">
                    <div className="ps-card-img">
                      <ProductImage src={item.image} name={item.name} />
                    </div>
                    <div className="ps-card-body">
                      <h3 className="ps-card-name">{item.name}</h3>
                      <div className="ps-card-specs">
                        {item.processor && <span className="spec-chip spec-chip-sm">{item.processor}</span>}
                        {item.ram && <span className="spec-chip spec-chip-sm">{item.ram}</span>}
                        {item.storage && <span className="spec-chip spec-chip-sm">{item.storage}</span>}
                        {item.screenSize && <span className="spec-chip spec-chip-sm">{item.screenSize}</span>}
                      </div>
                      <div className="ps-card-price">
                        <span className="ps-card-price-amount">₹{item.currentPrice?.toFixed(0)}</span>
                        <StoreLogo store={item.store} size={12} label={item.store} />
                      </div>
                      <div className="ps-card-footer">
                        <span className="ps-card-link">
                          View Details <ChevronRight size={14} />
                        </span>
                      </div>
                    </div>
                  </Link>
                  <Link to={`/compare/${item._id}`} className="product-card-compare-btn" title="Compare prices across stores">
                    <GitCompare size={13} /> Compare
                  </Link>
                </div>
              ))}
            </motion.div>
          )}
        </main>
      </div>
    </div>
  )
}
