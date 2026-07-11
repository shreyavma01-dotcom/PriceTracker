import { useState } from 'react'
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import ComparePage from './pages/ComparePage'
import Reports from './pages/Reports'
import PriceDrops from './pages/PriceDrops'
import Logs from './pages/Logs'
import Settings from './pages/Settings'
import Login from './pages/Login'
import Register from './pages/Register'
import { lookupUrl } from './services/api'
import { useAuth } from './contexts/AuthContext'
import '../App.css'

const STORE_PATTERNS = [/amazon\.(in|com)\//, /flipkart\.com\//, /croma\.com\//]

function isStoreUrl(text) {
  return STORE_PATTERNS.some((p) => p.test(text))
}

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
}

function AnimatedPage({ children }) {
  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.div>
  )
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return children
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/" replace />
  return children
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [globalSearch, setGlobalSearch] = useState('')
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'

  const handleSearch = async (query) => {
    if (isStoreUrl(query)) {
      try {
        const res = await lookupUrl(query)
        if (res.data.product) {
          navigate(`/products/${res.data.product._id}`)
          return
        }
        if (res.data.products?.length) {
          navigate(`/products/${res.data.products[0]._id}`)
          return
        }
      } catch {}
    }
    setGlobalSearch(query)
    navigate('/products')
  }

  return (
    <div className="app-layout">
      {!isAuthPage && <Navbar onSearch={handleSearch} />}
      <main className={`main-content${isAuthPage ? ' main-content--auth' : ''}`}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<ProtectedRoute><AnimatedPage><Dashboard onSearch={handleSearch} /></AnimatedPage></ProtectedRoute>} />
            <Route path="/products" element={<ProtectedRoute><AnimatedPage><Products globalSearch={globalSearch} /></AnimatedPage></ProtectedRoute>} />
            <Route path="/products/:id" element={<ProtectedRoute><AnimatedPage><ProductDetail /></AnimatedPage></ProtectedRoute>} />
            <Route path="/compare/:id" element={<ProtectedRoute><AnimatedPage><ComparePage /></AnimatedPage></ProtectedRoute>} />
            <Route path="/compare" element={<Navigate to="/products" replace />} />
            <Route path="/price-drops" element={<ProtectedRoute><AnimatedPage><PriceDrops /></AnimatedPage></ProtectedRoute>} />
            <Route path="/reports" element={<AdminRoute><AnimatedPage><Reports /></AnimatedPage></AdminRoute>} />
            <Route path="/logs" element={<AdminRoute><AnimatedPage><Logs /></AnimatedPage></AdminRoute>} />
            <Route path="/settings" element={<ProtectedRoute><AnimatedPage><Settings /></AnimatedPage></ProtectedRoute>} />
            <Route path="/login" element={<GuestRoute><AnimatedPage><Login /></AnimatedPage></GuestRoute>} />

            <Route path="/register" element={<GuestRoute><AnimatedPage><Register /></AnimatedPage></GuestRoute>} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  )
}

export default App
