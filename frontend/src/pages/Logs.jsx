import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getScrapeLogs } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

const statusIcon = {
  success: <CheckCircle size={16} />,
  partial: <AlertTriangle size={16} />,
  failed: <XCircle size={16} />,
}

const statusClass = {
  success: 'status-success',
  partial: 'status-partial',
  failed: 'status-failed',
}

const STORE_LABELS = {
  amazon: { label: 'Amazon', color: '#ff9900' },
  flipkart: { label: 'Flipkart', color: '#2874f0' },
  croma: { label: 'Croma', color: '#e42525' },
}

function storeBadge(store) {
  const info = STORE_LABELS[store]
  if (!info) return <span className="log-store-badge">{store}</span>
  return <span className="log-store-badge" style={{ borderColor: info.color, color: info.color }}>{info.label}</span>
}

export default function Logs() {
  const { user } = useAuth()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  if (user?.role !== 'admin') return <Navigate to="/" replace />

  useEffect(() => {
    getScrapeLogs({ limit: 50 })
      .then((res) => setLogs(res.data.logs || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="page">
      <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>Scrape Logs</motion.h1>

      {loading ? (
        <p className="text-muted">Loading logs...</p>
      ) : logs.length === 0 ? (
        <div className="empty-state">
          <Clock size={40} />
          <h3>No logs yet</h3>
          <p className="text-muted">Logs will appear after the first scrape run.</p>
        </div>
      ) : (
        <motion.div className="logs-list" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.03 } } }}>
          {logs.map((log, i) => (
            <motion.div
              key={log._id || i}
              className={`log-item ${statusClass[log.status] || ''}`}
              variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } }}
            >
              <div className="log-header">
                <span className="log-status-icon">{statusIcon[log.status] || <Clock size={16} />}</span>
                <span className="log-status-badge">{log.status}</span>
                {storeBadge(log.store)}
                <span className="log-time">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
              <div className="log-details">
                <span>{log.itemsScraped} items</span>
                <span>{(log.duration / 1000).toFixed(1)}s</span>
                {log.message && <span className="log-message">{log.message}</span>}
                {log.failures?.length > 0 && <span className="log-errors">{log.failures.length} errors</span>}
              </div>
              {log.storeBreakdown?.length > 0 && (
                <div className="log-breakdown">
                  {log.storeBreakdown.map((b, i) => (
                    <span key={i} className="log-breakdown-item">
                      {storeBadge(b.store)} {b.itemsScraped} items{b.errorCount > 0 ? `, ${b.errorCount} errors` : ''}
                    </span>
                  ))}
                </div>
              )}
              {log.failures?.length > 0 && (
                <details className="log-failures">
                  <summary>View errors</summary>
                  {log.failures.map((f, j) => (
                    <div key={j} className="log-failure-item">{f.message}</div>
                  ))}
                </details>
              )}
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
