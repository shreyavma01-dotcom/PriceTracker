import { useState, useEffect } from 'react'
import { getProducts } from '../services/api'

export function useProducts(params) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    getProducts(params)
      .then((res) => setData(res.data.products || res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [JSON.stringify(params)])

  return { data, loading, error }
}
