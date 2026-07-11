import { useEffect, useState, useRef } from 'react'
import { Bell, BellRing, ExternalLink, X } from 'lucide-react'
import { getTriggeredAlerts } from '../services/api'
import { Link } from 'react-router-dom'

export default function PriceAlerts() {
  const [alerts, setAlerts] = useState([])
  const [open, setOpen] = useState(false)
  const ref = useRef()

  useEffect(() => {
    getTriggeredAlerts().then(res => setAlerts(res.data.alerts || [])).catch(() => {})
    const interval = setInterval(() => {
      getTriggeredAlerts().then(res => setAlerts(res.data.alerts || [])).catch(() => {})
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    function handleClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="price-alerts-wrapper" ref={ref}>
      <button className="price-alerts-bell" onClick={() => setOpen(!open)}>
        {alerts.length > 0 ? <BellRing size={18} /> : <Bell size={18} />}
        {alerts.length > 0 && <span className="price-alerts-count">{alerts.length}</span>}
      </button>
      {open && (
        <div className="price-alerts-dropdown">
          <div className="price-alerts-header">
            <span>Price Alerts</span>
            <button onClick={() => setOpen(false)}><X size={14} /></button>
          </div>
          {alerts.length === 0 ? (
            <div className="price-alerts-empty">No alerts triggered yet</div>
          ) : (
            <div className="price-alerts-list">
              {alerts.map((a, i) => (
                <Link key={a._id || i} to={`/products/${a.productId?._id || a.productId}`} className="price-alerts-item" onClick={() => setOpen(false)}>
                  <div className="price-alerts-item-info">
                    <span className="price-alerts-item-name">{(a.productId?.name || a.productName || '').substring(0, 40)}</span>
                    <span className="price-alerts-item-price">
                      Target: ₹{a.targetPrice?.toFixed(0)} → <strong>₹{a.currentPrice?.toFixed(0)}</strong>
                    </span>
                  </div>
                  <ExternalLink size={12} />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
