import { useParams, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ExternalLink, TrendingDown, TrendingUp, BarChart3, Star, Bell, BellOff, Copy, Check, Tag, Cpu, GitCompare, Truck, ChevronDown, ChevronUp, Store, Zap, Clock, RefreshCw, ShoppingBag } from 'lucide-react'
import { useProductDetail } from '../hooks/useProductDetail'
import { getProductCompare, createWatch, getWatches, getSimilarProducts } from '../services/api'
import ProductImage from '../components/ProductImage'
import StoreLogo from '../components/StoreLogo'
import { PriceHistoryChart } from '../components/Charts'

const storeTheme = {
  amazon: { bg: '#ff9900', text: '#000', name: 'Amazon' },
  flipkart: { bg: '#2874f0', text: '#fff', name: 'Flipkart' },
  croma: { bg: '#e42525', text: '#fff', name: 'Croma' },
}

export default function ProductDetail() {
  const { id } = useParams()
  const { product, history, loading, error } = useProductDetail(id)
  const [comparison, setComparison] = useState(null)
  const [comparisonLoading, setComparisonLoading] = useState(false)
  const [comparisonError, setComparisonError] = useState(null)
  const [targetPrice, setTargetPrice] = useState('')
  const [watchActive, setWatchActive] = useState(false)
  const [watchMsg, setWatchMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState('deal')
  const [expandedSpecs, setExpandedSpecs] = useState(false)
  const [selectedImage, setSelectedImage] = useState(0)
  const [touchStart, setTouchStart] = useState(null)
  const [similarProducts, setSimilarProducts] = useState([])

  useEffect(() => {
    if (!product) return
    setComparisonLoading(true)
    setComparisonError(null)
    getProductCompare(id)
      .then((res) => setComparison(res.data))
      .catch((err) => setComparisonError(err?.response?.data?.message || null))
      .finally(() => setComparisonLoading(false))
    getWatches(id).then((res) => {
      if (res.data.watches?.length) setWatchActive(true)
    }).catch(() => {})
    getSimilarProducts(id).then(r => setSimilarProducts(Array.isArray(r.data) ? r.data : [])).catch(() => {})
  }, [product, id])

  const handleWatch = async () => {
    const price = parseFloat(targetPrice)
    if (!price || price <= 0) { setWatchMsg('Enter a valid target price'); setTimeout(() => setWatchMsg(''), 3000); return }
    try {
      await createWatch(id, price, '')
      setWatchActive(true)
      setWatchMsg(`Alert set at ₹${price.toFixed(0)}`)
      setTimeout(() => setWatchMsg(''), 3000)
    } catch (err) {
      setWatchMsg(err?.response?.data?.error || 'Failed to set alert')
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  const bestPrice = comparison?.priceComparison?.bestPrice || product?.currentPrice || 0
  const bestStore = comparison?.priceComparison?.cheapestStore || product?.store || ''
  const highestPrice = comparison?.priceComparison?.highestPrice || product?.currentPrice || 0
  const maxSavings = comparison?.priceComparison?.maximumSavings || 0
  const hasCrossStore = comparison?.priceComparison?.hasCrossStoreMatch || false
  const storeCount = comparison?.priceComparison?.storeCount || 1
  const allOffers = comparison ? [
    { store: comparison.product?.store, price: comparison.product?.currentPrice, originalPrice: comparison.product?.originalPrice, url: comparison.product?.url, image: comparison.product?.image, rating: comparison.product?.rating, inStock: comparison.product?.inStock, availability: comparison.product?.inStock !== false, seller: comparison.product?.seller, discount: comparison.product?.originalPrice > comparison.product?.currentPrice ? Math.round((1 - comparison.product?.currentPrice / comparison.product?.originalPrice) * 100) : 0 },
    ...(comparison?.matches || []).map(m => ({
      store: m.store, price: m.currentPrice, originalPrice: m.originalPrice, url: m.url, image: m.image, rating: m.rating, inStock: m.inStock, availability: m.inStock !== false, seller: m.seller, discount: m.originalPrice > m.currentPrice ? Math.round((1 - m.currentPrice / m.originalPrice) * 100) : 0,
    }))
  ] : []
  const offers = allOffers.filter(o => o?.store).sort((a, b) => a.price - b.price)

  const allImages = [
    ...(comparison?.product?.images || product?.images || []),
    product?.image,
  ].filter(Boolean)
  const uniqueImages = [...new Set(allImages)]

  const handleTouchStart = (e) => setTouchStart(e.touches[0].clientX)
  const handleTouchEnd = (e) => {
    if (!touchStart || uniqueImages.length < 2) return
    const diff = touchStart - e.changedTouches[0].clientX
    if (Math.abs(diff) > 60) {
      if (diff > 0) setSelectedImage(i => Math.min(i + 1, uniqueImages.length - 1))
      else setSelectedImage(i => Math.max(i - 1, 0))
    }
    setTouchStart(null)
  }
  const handlePrevImage = () => setSelectedImage(i => i > 0 ? i - 1 : uniqueImages.length - 1)
  const handleNextImage = () => setSelectedImage(i => i < uniqueImages.length - 1 ? i + 1 : 0)

  const prices = history.map((h) => h.newPrice ?? h.price).filter(Boolean)
  const lowestEver = prices.length > 0 ? Math.min(...prices) : null
  const highestEver = prices.length > 0 ? Math.max(...prices) : null

  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const recentHistory = history.filter((h) => new Date(h.detectedAt || h.date) >= thirtyDaysAgo)
  const firstRecent = recentHistory.length > 0 ? recentHistory[recentHistory.length - 1] : null
  const lastRecent = recentHistory.length > 0 ? recentHistory[0] : null
  const change30d = firstRecent && lastRecent
    ? (lastRecent.newPrice ?? lastRecent.price) - (firstRecent.newPrice ?? firstRecent.price) : null

  const lastUpdated = product?.lastChecked
    ? new Date(product.lastChecked).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : null

  const chartData = history.map((h) => ({ date: h.detectedAt || h.date, price: h.newPrice ?? h.price }))

  const CATEGORY_SPECS = {
    Laptops: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'series', label: 'Series' },
      { key: 'processor', label: 'Processor' },
      { key: 'processorGeneration', label: 'Processor Generation' },
      { key: 'gpu', label: 'GPU' },
      { key: 'ram', label: 'RAM' },
      { key: 'ramType', label: 'RAM Type' },
      { key: 'ramExpandable', label: 'RAM Expandable' },
      { key: 'storage', label: 'Storage' },
      { key: 'storageType', label: 'Storage Type' },
      { key: 'displaySize', label: 'Display Size' },
      { key: 'resolution', label: 'Resolution' },
      { key: 'refreshRate', label: 'Refresh Rate' },
      { key: 'displayType', label: 'Display Type' },
      { key: 'brightness', label: 'Brightness' },
      { key: 'keyboard', label: 'Keyboard' },
      { key: 'operatingSystem', label: 'Operating System' },
      { key: 'webcam', label: 'Webcam' },
      { key: 'battery', label: 'Battery' },
      { key: 'fastCharging', label: 'Fast Charging' },
      { key: 'wifi', label: 'Wi-Fi' },
      { key: 'bluetooth', label: 'Bluetooth' },
      { key: 'ports', label: 'Ports' },
      { key: 'weight', label: 'Weight' },
      { key: 'color', label: 'Color' },
      { key: 'warranty', label: 'Warranty' },
    ],
    TVs: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'series', label: 'Series' },
      { key: 'screenSize', label: 'Screen Size' },
      { key: 'displayTechnology', label: 'Display Technology' },
      { key: 'resolution', label: 'Resolution' },
      { key: 'refreshRate', label: 'Refresh Rate' },
      { key: 'hdrSupport', label: 'HDR Support' },
      { key: 'operatingSystem', label: 'Operating System' },
      { key: 'processor', label: 'Processor' },
      { key: 'ram', label: 'RAM' },
      { key: 'storage', label: 'Storage' },
      { key: 'audioOutput', label: 'Audio Output' },
      { key: 'speakerConfig', label: 'Speaker Configuration' },
      { key: 'hdmiPorts', label: 'HDMI Ports' },
      { key: 'usbPorts', label: 'USB Ports' },
      { key: 'wifi', label: 'Wi-Fi' },
      { key: 'bluetooth', label: 'Bluetooth' },
      { key: 'chromecastAirplay', label: 'Chromecast / AirPlay' },
      { key: 'voiceAssistant', label: 'Voice Assistant' },
      { key: 'powerConsumption', label: 'Power Consumption' },
      { key: 'wallMountSupport', label: 'Wall Mount Support' },
      { key: 'dimensions', label: 'Dimensions' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Mobiles: [
      { key: 'brand', label: 'Brand' },
      { key: 'model', label: 'Model' },
      { key: 'color', label: 'Color' },
      { key: 'storage', label: 'Storage' },
      { key: 'ram', label: 'RAM' },
      { key: 'displaySize', label: 'Display Size' },
      { key: 'displayType', label: 'Display Type' },
      { key: 'resolution', label: 'Resolution' },
      { key: 'refreshRate', label: 'Refresh Rate' },
      { key: 'processor', label: 'Processor' },
      { key: 'chipset', label: 'Chipset' },
      { key: 'rearCamera', label: 'Rear Camera' },
      { key: 'frontCamera', label: 'Front Camera' },
      { key: 'battery', label: 'Battery' },
      { key: 'fastCharging', label: 'Fast Charging' },
      { key: 'wirelessCharging', label: 'Wireless Charging' },
      { key: 'operatingSystem', label: 'Operating System' },
      { key: 'simType', label: 'SIM Type' },
      { key: 'g5Support', label: '5G Support' },
      { key: 'fingerprintSensor', label: 'Fingerprint Sensor' },
      { key: 'faceUnlock', label: 'Face Unlock' },
      { key: 'ipRating', label: 'IP Rating' },
      { key: 'weight', label: 'Weight' },
      { key: 'dimensions', label: 'Dimensions' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Beauty: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'applianceType', label: 'Appliance Type' },
      { key: 'power', label: 'Power' },
      { key: 'tempSettings', label: 'Temperature Settings' },
      { key: 'speedSettings', label: 'Speed Settings' },
      { key: 'plateMaterial', label: 'Plate Material' },
      { key: 'bladeMaterial', label: 'Blade Material' },
      { key: 'battery', label: 'Battery' },
      { key: 'runtime', label: 'Runtime' },
      { key: 'chargingTime', label: 'Charging Time' },
      { key: 'cordLength', label: 'Cord Length' },
      { key: 'waterproof', label: 'Waterproof' },
      { key: 'attachments', label: 'Attachments Included' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Washing Machine': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'loadingType', label: 'Loading Type' },
      { key: 'washPrograms', label: 'Wash Programs' },
      { key: 'spinSpeed', label: 'Spin Speed' },
      { key: 'drumMaterial', label: 'Drum Material' },
      { key: 'energyRating', label: 'Energy Rating' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'dimensions', label: 'Dimensions' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Refrigerator: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'doorType', label: 'Door Type' },
      { key: 'frostType', label: 'Frost Type' },
      { key: 'compressorType', label: 'Compressor Type' },
      { key: 'shelfMaterial', label: 'Shelf Material' },
      { key: 'energyRating', label: 'Energy Rating' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'dimensions', label: 'Dimensions' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Electronics: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'battery', label: 'Battery' },
      { key: 'batteryLife', label: 'Battery Life' },
      { key: 'driverUnit', label: 'Driver Unit' },
      { key: 'frequencyResponse', label: 'Frequency Response' },
      { key: 'impedance', label: 'Impedance' },
      { key: 'noiseCancellation', label: 'Noise Cancellation' },
      { key: 'waterResistance', label: 'Water Resistance' },
      { key: 'sensor', label: 'Sensor' },
      { key: 'zoom', label: 'Zoom' },
      { key: 'megapixel', label: 'Megapixel' },
      { key: 'compatibility', label: 'Compatibility' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Air Conditioner': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'energyRating', label: 'Energy Rating' },
      { key: 'compressorType', label: 'Compressor Type' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Monitor: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'screenSize', label: 'Screen Size' },
      { key: 'resolution', label: 'Resolution' },
      { key: 'refreshRate', label: 'Refresh Rate' },
      { key: 'displayType', label: 'Display Type' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Printer: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Speaker: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'battery', label: 'Battery' },
      { key: 'batteryLife', label: 'Battery Life' },
      { key: 'waterResistance', label: 'Water Resistance' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Soundbar: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'audioOutput', label: 'Audio Output' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Earbuds: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'battery', label: 'Battery' },
      { key: 'batteryLife', label: 'Battery Life' },
      { key: 'noiseCancellation', label: 'Noise Cancellation' },
      { key: 'waterResistance', label: 'Water Resistance' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Headphones: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'battery', label: 'Battery' },
      { key: 'batteryLife', label: 'Battery Life' },
      { key: 'driverUnit', label: 'Driver Unit' },
      { key: 'frequencyResponse', label: 'Frequency Response' },
      { key: 'impedance', label: 'Impedance' },
      { key: 'noiseCancellation', label: 'Noise Cancellation' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Smart Watch': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'displaySize', label: 'Display Size' },
      { key: 'battery', label: 'Battery' },
      { key: 'batteryLife', label: 'Battery Life' },
      { key: 'waterResistance', label: 'Water Resistance' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Camera: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'sensor', label: 'Sensor' },
      { key: 'megapixel', label: 'Megapixel' },
      { key: 'zoom', label: 'Zoom' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Tablet: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'displaySize', label: 'Display Size' },
      { key: 'resolution', label: 'Resolution' },
      { key: 'processor', label: 'Processor' },
      { key: 'ram', label: 'RAM' },
      { key: 'storage', label: 'Storage' },
      { key: 'operatingSystem', label: 'Operating System' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'battery', label: 'Battery' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Air Cooler': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Tank Capacity' },
      { key: 'power', label: 'Power' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Water Purifier': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Vacuum Cleaner': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'power', label: 'Power' },
      { key: 'capacity', label: 'Dust Capacity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Dishwasher: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Place Settings' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Router: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'WiFi Standard' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    'Power Bank': [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'capacity', label: 'Battery Capacity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Keyboard: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
    Mouse: [
      { key: 'brand', label: 'Brand' },
      { key: 'modelNumber', label: 'Model Number' },
      { key: 'connectivity', label: 'Connectivity' },
      { key: 'color', label: 'Color' },
      { key: 'weight', label: 'Weight' },
      { key: 'warranty', label: 'Warranty' },
    ],
  }

  // Determine category
  const CATEGORY_KEY_MAP = {
    laptops: 'Laptops',
    mobile: 'Mobiles',
    tv: 'TVs',
    washingmachine: 'Washing Machine',
    refrigerator: 'Refrigerator',
    airconditioner: 'Air Conditioner',
    microwave: 'Microwave',
    monitor: 'Monitor',
    printer: 'Printer',
    speaker: 'Speaker',
    soundbar: 'Soundbar',
    earbuds: 'Earbuds',
    headphones: 'Headphones',
    smartwatch: 'Smart Watch',
    camera: 'Camera',
    tablet: 'Tablet',
    aircooler: 'Air Cooler',
    waterpurifier: 'Water Purifier',
    vacuumcleaner: 'Vacuum Cleaner',
    dishwasher: 'Dishwasher',
    router: 'Router',
    powerbank: 'Power Bank',
    keyboard: 'Keyboard',
    mouse: 'Mouse',
    electronics: 'Electronics',
  }
  const prodCat = (comparison?.product?.category || product?.category || '').toLowerCase().replace(/\s+/g, '')
  const categoryKey = CATEGORY_KEY_MAP[prodCat] || 'Electronics'
  const categorySpecs = CATEGORY_SPECS[categoryKey] || CATEGORY_SPECS.Electronics

  const availableSpecs = categorySpecs.filter(f => {
    const val = comparison?.product?.[f.key] || product?.[f.key]
    return val && val !== '' && val !== false && val !== 0 && val !== 'N/A' && val !== 'n/a'
  })
  const displaySpecs = expandedSpecs ? availableSpecs : availableSpecs.slice(0, 8)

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
              <div className="skeleton-line w-33" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) return <div className="page"><p className="text-muted">Failed to load product.</p></div>
  if (!product) return <div className="page"><p className="text-muted">Product not found.</p></div>

  const p = comparison?.product || product

  return (
    <div className="page">
      <div className="pd-breadcrumb">
        <Link to="/" className="pd-breadcrumb-link">Home</Link>
        <span className="pd-breadcrumb-sep">/</span>
        <Link to="/products" className="pd-breadcrumb-link">Products</Link>
        <span className="pd-breadcrumb-sep">/</span>
        <span className="pd-breadcrumb-current">{product.category}</span>
      </div>

      {/* ── HERO SECTION ── */}
      <div className="pd-hero">
          <div className="pd-hero-gallery">
            <div className="pd-hero-main-img"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {uniqueImages.length > 1 && (
                <>
                  <button className="pd-gallery-arrow pd-gallery-arrow-left" onClick={handlePrevImage} aria-label="Previous image">‹</button>
                  <button className="pd-gallery-arrow pd-gallery-arrow-right" onClick={handleNextImage} aria-label="Next image">›</button>
                </>
              )}
              <ProductImage src={uniqueImages[selectedImage] || product.image} name={product.name} />
            </div>
            {uniqueImages.length > 1 && (
              <div className="pd-hero-thumbs">
                {uniqueImages.map((img, i) => (
                  <button key={i} className={`pd-hero-thumb ${i === selectedImage ? 'active' : ''}`} onClick={() => setSelectedImage(i)}>
                    <ProductImage src={img} name={product.name} />
                  </button>
                ))}
              </div>
            )}
          </div>

        <div className="pd-hero-info">
          <div className="pd-hero-badges">
            <span className="badge badge-category">{product.category}</span>
            {product.brand && <span className="badge badge-brand">{product.brand}</span>}
            {hasCrossStore && <span className="badge badge-cross-store">Cross-Store</span>}
          </div>

          <h1 className="pd-hero-title">{p.name || product.name}</h1>

          {p.modelNumber && <div className="pd-hero-model">Model: {p.modelNumber}</div>}

          <div className="pd-hero-rating">
            <div className="pd-hero-stars">
              {[1, 2, 3, 4, 5].map(s => (
                <Star key={s} size={16} fill={(p.rating || 0) >= s ? '#f59e0b' : 'none'} color={p.rating >= s ? '#f59e0b' : '#d1d5db'} />
              ))}
            </div>
            <span className="pd-hero-rating-num">{p.rating || '—'}</span>
            <span className="pd-hero-reviews">({(p.reviewCount || 0).toLocaleString()} reviews)</span>
          </div>

          <div className="pd-hero-price-section">
            <div className="pd-hero-price-row">
              <span className="pd-hero-price">₹{bestPrice?.toFixed(0)}</span>
              {offers[0]?.originalPrice > bestPrice && (
                <>
                  <span className="pd-hero-orig"><s>₹{offers[0].originalPrice.toFixed(0)}</s></span>
                  <span className="pd-hero-discount">-{offers[0].discount}%</span>
                </>
              )}
            </div>
            {maxSavings > 0 && (
              <div className="pd-hero-savings">
                <Zap size={14} /> Save ₹{maxSavings.toFixed(0)} across {storeCount} stores
              </div>
            )}
          </div>

          <div className="pd-hero-actions">
            <div className="pd-hero-buy-btns">
                {offers.slice(0, 3).map((offer, i) => {
                  const theme = storeTheme[offer.store] || {}
                  const isBest = offer.price === bestPrice
                  const savings = bestPrice > 0 ? offer.price - bestPrice : 0
                  return (
                    <div key={i} className={`pd-hero-buy-card ${isBest ? 'pd-hero-buy-card-best' : ''}`}>
                      {isBest && <span className="pd-hero-buy-best-badge">BEST DEAL</span>}
                      {savings > 0 && <span className="pd-hero-buy-save-badge">+₹{savings.toFixed(0)}</span>}
                      {offer.url ? (
                        <a href={offer.url} target="_blank" rel="noopener noreferrer"
                          className="pd-hero-buy-btn"
                          style={{ '--store-bg': theme.bg, '--store-text': theme.text }}>
                          <StoreLogo store={offer.store} size={16} />
                          <span className="pd-hero-buy-store">{theme.name || offer.store}</span>
                          <span className="pd-hero-buy-price">₹{offer.price?.toFixed(0)}</span>
                        </a>
                      ) : (
                        <div className="pd-hero-buy-btn" style={{ '--store-bg': theme.bg, '--store-text': theme.text, opacity: 0.6 }}>
                          <StoreLogo store={offer.store} size={16} />
                          <span className="pd-hero-buy-store">{theme.name || offer.store}</span>
                          <span className="pd-hero-buy-price">₹{offer.price?.toFixed(0)}</span>
                        </div>
                      )}
                      <div className="pd-hero-buy-meta">
                        {offer.discount > 0 && <span className="pd-hero-buy-discount">-{offer.discount}%</span>}
                        {offer.rating > 0 && <span className="pd-hero-buy-rating">★ {offer.rating}</span>}
                        {offer.seller && <span className="pd-hero-buy-seller">{offer.seller}</span>}
                        {offer.availability === false && <span className="pd-hero-buy-oos">Out of stock</span>}
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>

          <div className="pd-hero-meta">
            {product.seller && (
              <div className="pd-hero-meta-item"><Store size={14} /> Seller: {product.seller}</div>
            )}
            {product.delivery && (
              <div className="pd-hero-meta-item"><Truck size={14} /> {product.delivery}</div>
            )}
            <div className="pd-alert-section">
                  <div className="pd-alert-section-left">
                    <Bell size={16} />
                    <span>Get notified when price drops</span>
                  </div>
                  <div className="pd-alert-section-right">
                    <div className="pd-alert-input-group">
                      <span className="pd-alert-currency">₹</span>
                      <input type="number" placeholder={bestPrice?.toFixed(0)} value={targetPrice} onChange={(e) => setTargetPrice(e.target.value)} />
                    </div>
                    <button className={`btn-sm ${watchActive ? 'btn-success' : 'btn-primary'}`} onClick={handleWatch} disabled={watchActive}>
                      {watchActive ? <BellOff size={13} /> : <Bell size={13} />}
                      {watchActive ? 'Alert Set' : 'Alert Me'}
                    </button>
                    <button className="pd-share-btn" onClick={handleCopyLink}>
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  {watchMsg && <div className="pd-alert-msg-bar">{watchMsg}</div>}
                </div>
            <div className="pd-hero-meta-item">
              <Clock size={14} /> Last updated {lastUpdated || 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* ── PRICE COMPARISON TABLE ── */}
      {comparisonLoading ? (
        <div className="pd-card"><div className="skeleton-line w-50" /><div className="skeleton-line w-75" /></div>
      ) : comparisonError ? null : offers.length > 0 ? (
        <motion.div className="pd-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="pd-card-header">
            <GitCompare size={18} /> Price Comparison
            <span className="pd-card-badge">{storeCount} store{storeCount !== 1 ? 's' : ''}</span>
          </div>

          <div className="pd-compare-table-wrap">
            <table className="pd-compare-table">
              <thead>
                <tr>
                  <th>Store</th>
                  <th>Price</th>
                  <th>Original Price</th>
                  <th>Discount</th>
                  <th>Savings</th>
                  <th>Seller / Rating</th>
                  <th>Availability</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer, idx) => {
                  const isCheapest = offer.price === bestPrice
                  const savings = bestPrice > 0 ? offer.price - bestPrice : 0
                  return (
                    <tr key={idx} className={isCheapest ? 'pd-compare-row-cheapest' : ''}>
                      <td className="pd-compare-store-cell">
                        <div className="pd-compare-store">
                          <StoreLogo store={offer.store} size={20} />
                          <span className="pd-compare-store-name">{(storeTheme[offer.store] || {}).name || offer.store}</span>
                          {isCheapest && <span className="pd-cheapest-badge">Lowest</span>}
                        </div>
                      </td>
                      <td className="pd-compare-price-cell">
                        <span className="pd-compare-price">₹{offer.price?.toFixed(0)}</span>
                      </td>
                      <td className="pd-compare-orig-cell">
                        {offer.originalPrice > offer.price ? (
                          <span className="pd-compare-orig"><s>₹{offer.originalPrice.toFixed(0)}</s></span>
                        ) : <span className="text-muted">—</span>}
                      </td>
                      <td className="pd-compare-discount-cell">
                        {offer.discount > 0 ? (
                          <span className="pd-compare-discount-badge">-{offer.discount}%</span>
                        ) : <span className="text-muted">—</span>}
                      </td>
                      <td className="pd-compare-savings-cell">
                        {savings > 0 ? (
                          <span className="pd-compare-savings">Save ₹{savings.toFixed(0)}</span>
                        ) : isCheapest ? (
                          <span className="pd-compare-best-tag">Best</span>
                        ) : <span className="text-muted">—</span>}
                      </td>
                      <td className="pd-compare-seller-cell">
                        {offer.seller && <div className="pd-compare-seller">{offer.seller}</div>}
                        {offer.rating > 0 && <div className="pd-compare-rating">★ {offer.rating} {offer.reviewCount > 0 ? `(${offer.reviewCount})` : ''}</div>}
                        {offer.delivery && <div className="pd-compare-delivery">{offer.delivery}</div>}
                      </td>
                      <td className="pd-compare-avail-cell">
                        {offer.availability !== false && offer.inStock !== false ? (
                          <span className="pd-instock-badge">In Stock</span>
                        ) : <span className="pd-outstock-badge">Out of Stock</span>}
                      </td>
                      <td className="pd-compare-action-cell">
                        {offer.url ? (
                          <a href={offer.url} target="_blank" rel="noopener noreferrer" className="pd-compare-buy-btn">
                            Buy <ExternalLink size={12} />
                          </a>
                        ) : <span className="text-muted">—</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {comparison?.matchDetails?.method !== 'none' && (
            <div className="pd-compare-meta">
              <RefreshCw size={12} /> Matched via <strong>{comparison.matchDetails.method}</strong>
              {' · '}{comparison.matchDetails.confidence || 0}% confidence
            </div>
          )}
        </motion.div>
      ) : null}

      {/* ── TABS: Best Deal | Price History | Specifications | Reviews ── */}
      <div className="pd-tabs">
        {['deal', 'history', 'specs'].map(t => (
          <button key={t} className={`pd-tab ${tab === t ? 'pd-tab-active' : ''}`} onClick={() => setTab(t)}>
            {t === 'deal' && <Tag size={15} />}
            {t === 'history' && <BarChart3 size={15} />}
            {t === 'specs' && <Cpu size={15} />}
            {t === 'deal' && 'Best Deal'}
            {t === 'history' && 'Price History'}
            {t === 'specs' && 'Specifications'}
            {t==='similar'&& 'Similar Products'&&<Tag size={15} />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'deal' && (
          <motion.div key="deal" className="pd-tab-content" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            {offers.length > 1 ? (
              <div className="pd-deal-detailed">
                <div className="pd-deal-summary-cards">
                  <div className="pd-deal-summary-card pd-deal-summary-card-best">
                    <div className="pd-deal-summary-label">Lowest Price</div>
                    <div className="pd-deal-summary-value">₹{bestPrice.toFixed(0)}</div>
                    <div className="pd-deal-summary-store">
                      <StoreLogo store={bestStore} size={25} />
                      on {storeTheme[bestStore]?.name || bestStore}
                    </div>
                  </div>
                  <div className="pd-deal-summary-card">
                    <div className="pd-deal-summary-label">Highest Price</div>
                    <div className="pd-deal-summary-value">₹{highestPrice.toFixed(0)}</div>
                    {offers.find(o => o.price === highestPrice) && (
                      <div className="pd-deal-summary-store">
                        <StoreLogo store={offers.find(o => o.price === highestPrice).store} size={14} />
                      </div>
                    )}
                  </div>
                  <div className="pd-deal-summary-card">
                    <div className="pd-deal-summary-label">Maximum Savings</div>
                    <div className="pd-deal-summary-value pd-deal-save-amount">₹{maxSavings.toFixed(0)}</div>
                    <div className="pd-deal-summary-pct">{highestPrice > 0 ? Math.round((maxSavings / highestPrice) * 100) : 0}% off</div>
                  </div>
                  <div className="pd-deal-summary-card">
                    <div className="pd-deal-summary-label">Stores</div>
                    <div className="pd-deal-summary-value">{storeCount}</div>
                    <div className="pd-deal-summary-stores">
                      {offers.map((o, i) => (
                        <StoreLogo key={i} store={o.store} size={20} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pd-price-range-bar">
                  <div className="pd-price-range-track">
                    <div className="pd-price-range-fill" style={{
                      width: `${(highestPrice > bestPrice) ? ((highestPrice - bestPrice) / highestPrice) * 100 : 0}%`,
                      left: `${(bestPrice / highestPrice) * 100}%`,
                    }} />
                  </div>
                  <div className="pd-price-range-labels">
                    <span className="pd-price-range-low">₹{bestPrice.toFixed(0)}</span>
                    <span className="pd-price-range-high">₹{highestPrice.toFixed(0)}</span>
                  </div>
                </div>

                
              </div>
            ) : (
              <div className="empty-state">
                <ShoppingBag size={32} />
                <p className="text-muted">No other stores currently offer this product.</p>
              </div>
            )}
          </motion.div>
        )}

        {tab === 'history' && (
          <motion.div key="history" className="pd-tab-content" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <div className="pd-hist-header">
              <BarChart3 size={18} /> Price History
            </div>
            <div className="pd-hist-stats">
              <div className="pd-hist-stat">
                <span className="pd-hist-stat-label">Current</span>
                <span className="pd-hist-stat-value">₹{product.currentPrice?.toFixed(0)}</span>
              </div>
              <div className="pd-hist-stat">
                <span className="pd-hist-stat-label">Lowest Ever</span>
                <span className="pd-hist-stat-value pd-green">₹{lowestEver?.toFixed(0) || '—'}</span>
              </div>
              <div className="pd-hist-stat">
                <span className="pd-hist-stat-label">Highest Ever</span>
                <span className="pd-hist-stat-value pd-red">₹{highestEver?.toFixed(0) || '—'}</span>
              </div>
            </div>
            {change30d !== null && (
              <div className="pd-change-banner">
                {change30d < 0 ? (
                  <span className="pd-change-badge down"><TrendingDown size={14} /> Dropped ₹{Math.abs(change30d).toFixed(0)} in 30 days</span>
                ) : change30d > 0 ? (
                  <span className="pd-change-badge up"><TrendingUp size={14} /> Increased ₹{change30d.toFixed(0)} in 30 days</span>
                ) : (
                  <span className="pd-change-badge flat">Unchanged in 30 days</span>
                )}
              </div>
            )}
            {chartData.length > 0 ? (
              <div className="pd-chart-wrap"><PriceHistoryChart data={chartData} /></div>
            ) : (
              <div className="empty-state"><BarChart3 size={32} /><p className="text-muted">Price history will appear after the next scrape.</p></div>
            )}
          </motion.div>
        )}

        {tab === 'specs' && (
          <motion.div key="specs" className="pd-tab-content" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            {availableSpecs.length > 0 ? (
              <>
                <div className="pd-spec-header">
                  <Cpu size={18} /> {categoryKey} Specifications
                </div>
                <div className="pd-specs-grid pd-specs-grid-2col">
                  {displaySpecs.map(f => {
                    const val = comparison?.product?.[f.key] || product?.[f.key]
                    return (
                      <div key={f.key} className="pd-spec-item">
                        <span className="pd-spec-label">{f.label}</span>
                        <span className="pd-spec-value">{val?.toString?.()}</span>
                      </div>
                    )
                  })}
                </div>
                {availableSpecs.length > 8 && (
                  <button className="pd-specs-toggle" onClick={() => setExpandedSpecs(!expandedSpecs)}>
                    {expandedSpecs ? 'Show Less' : `Show All ${availableSpecs.length} Specifications`}
                    {expandedSpecs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                )}
              </>
            ) : (
              <div className="empty-state"><Cpu size={32} /><p className="text-muted">No specifications available yet. Specifications are extracted during detail scraping and will appear after the next scrape.</p></div>
            )}
          </motion.div>
        )}



                    {tab === "similar" && (
  <motion.div
    key="similar"
    className="pd-tab-content"
    initial={{ opacity: 0, y: 4 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -4 }}
  >
    {similarProducts.length > 0 ? (
      <div className="pd-related-grid">
        {similarProducts.map((sp) => (
          <Link
            key={sp._id}
            to={`/products/${sp._id}`}
            className="pd-related-item"
          >
            <div className="pd-related-img">
              <ProductImage src={sp.image} name={sp.name} />
            </div>

            <div className="pd-related-info">
              <div className="pd-related-brand">
                {sp.brand}
              </div>

              <div className="pd-related-name">
                {sp.name}
              </div>

              <div className="pd-related-price">
                ₹{Number(sp.currentPrice || 0).toLocaleString()}
              </div>

              <div className="pd-related-rating">
                <Star
                  size={14}
                  fill="#f59e0b"
                  color="#f59e0b"
                />
                {sp.rating || "N/A"}
              </div>
            </div>
          </Link>
        ))}
      </div>
    ) : (
      <div className="pd-empty-state">
        <Tag size={40} />
        <h3>No Similar Products Found</h3>
        <p>We'll show related products when available.</p>
      </div>
    )}
  </motion.div>
)}
        
      </AnimatePresence>

    
       <div className="pd-footer-actions">
        <button className="pd-share-btn" onClick={handleCopyLink}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Link Copied!' : 'Share Product'}
        </button>
        <Link to="/products" className="pd-back-btn">
          <ArrowLeft size={14} /> Back to Products
        </Link>
      </div>
    </div>
  )
}
