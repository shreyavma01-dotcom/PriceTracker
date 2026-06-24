import { useState, useEffect } from 'react'
import { getProductById, getPriceHistory } from '../services/api'

export function useProductDetail(id) {
  const [product, setProduct] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    Promise.all([getProductById(id), getPriceHistory(id)])
      .then(([prod, hist]) => {
        setProduct(prod.data)
        setHistory(hist.data)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  return { product, history, loading, error }
}
