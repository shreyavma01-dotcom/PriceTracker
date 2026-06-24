import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'

export function PriceHistoryChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString()} />
        <YAxis domain={['auto', 'auto']} tickFormatter={(v) => `₹${v}`} />
        <Tooltip
          labelFormatter={(d) => new Date(d).toLocaleDateString()}
          formatter={(v) => [`₹${Number(v).toFixed(2)}`, 'Price']}
        />
        <Line type="monotone" dataKey="price" stroke="#6366f1" dot={false} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  )
}

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '…' : str
}

const DROP_GRADIENT = ['#22c55e', '#16a34a']
const RISE_GRADIENT = ['#ef4444', '#dc2626']

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  const isDrop = d.priceChange < 0
  return (
    <div style={{
      background: '#1e293b', border: '1px solid #334155',
      borderRadius: 8, padding: '10px 14px', fontSize: 13,
      boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
    }}>
      <div style={{ fontWeight: 600, color: '#f1f5f9', marginBottom: 6, maxWidth: 240, lineHeight: 1.3 }}>
        {d.displayName || d.name}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{
          padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700,
          textTransform: 'uppercase',
          background: d.store === 'amazon' ? '#ff990015' : d.store === 'flipkart' ? '#2874f015' : '#e4252515',
          color: d.store === 'amazon' ? '#ff9900' : d.store === 'flipkart' ? '#2874f0' : '#e42525',
        }}>{d.store}</span>
        <span style={{ color: '#94a3b8', fontSize: 12 }}>₹{d.currentPrice?.toFixed(0)}</span>
      </div>
      <div style={{
        fontSize: 14, fontWeight: 700,
        color: isDrop ? '#22c55e' : '#ef4444',
      }}>
        {isDrop ? '▼' : '▲'} {Math.abs(d.priceChange).toFixed(1)}%
      </div>
    </div>
  )
}

export function TopMoversChart({ data, type = 'up' }) {
  const isDrop = type === 'down'
  const chartData = data.map(d => ({
    ...d,
    displayName: truncate(d.name, 40),
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData} layout="vertical" barCategoryGap={6} margin={{ left: 0, right: 8 }}>
        <defs>
          <linearGradient id="dropGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={DROP_GRADIENT[0]} />
            <stop offset="100%" stopColor={DROP_GRADIENT[1]} />
          </linearGradient>
          <linearGradient id="riseGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={RISE_GRADIENT[0]} />
            <stop offset="100%" stopColor={RISE_GRADIENT[1]} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={(v) => `${Math.abs(v).toFixed(0)}%`}
          tick={{ fontSize: 11 }}
        />
        <YAxis
          type="category"
          dataKey="displayName"
          width={160}
          tick={{ fontSize: 11 }}
          tickFormatter={(v) => truncate(v, 22)}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar
          dataKey="priceChange"
          fill={isDrop ? 'url(#dropGrad)' : 'url(#riseGrad)'}
          radius={[0, 4, 4, 0]}
          maxBarSize={20}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
