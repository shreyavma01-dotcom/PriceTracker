import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const getProducts = (params) => api.get('/products', { params })
export const getProductById = (id) => api.get(`/products/${id}`)
export const getPriceHistory = (id) => api.get(`/products/${id}/history`)
export const getProductCompare = (id) => api.get(`/products/${id}/compare`)
export const getSimilarProducts = (id) => api.get(`/products/${id}/similar`)
export const getSavingsOpportunities = (params) => api.get('/products/savings', { params })
export const getPriceChangeEvents = (params) => api.get('/products/changes', { params })
export const getReports = () => api.get('/reports')
export const getTrends = (params) => api.get('/reports/trends', { params })
export const getCrossStoreSavings = (params) => api.get('/reports/cross-store-savings', { params })
export const getStores = (params) => api.get('/stores', { params })
export const triggerScrape = (store) => api.post('/scrape', null, { params: { store } })

export const getScrapeLogs = (params) => api.get('/scrape/logs', { params })
export const lookupUrl = (url) => api.post('/lookup', { url })
export const createWatch = (productId, targetPrice, email) => api.post('/watches', { productId, targetPrice, email })
export const getWatches = (productId) => api.get(`/watches/${productId}`)
export const deleteWatch = (id) => api.delete(`/watches/${id}`)
export const refreshImages = () => api.post('/images/refresh')
export const refreshProductImage = (id) => api.post(`/images/refresh/${id}`)
export const authRegister = (data) => api.post('/auth/register', data)
export const authLogin = (data) => api.post('/auth/login', data)
export const authMe = () => api.get('/auth/me')
export const changePassword = (data) => api.put('/auth/password', data)
export const getTriggeredAlerts = () => api.get('/alerts/triggered')

export default api
