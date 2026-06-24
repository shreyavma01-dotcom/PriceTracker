import { useState } from 'react'

const COLORS = [
  ['#6366f1', '#4f46e5'],
  ['#3B82F6', '#2563EB'],
  ['#ec4899', '#db2777'],
  ['#f43f5e', '#e11d48'],
  ['#14b8a6', '#0d9488'],
  ['#f59e0b', '#d97706'],
]

function hashColor(name) {
  let hash = 0
  for (let i = 0; i < (name || '').length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return COLORS[Math.abs(hash) % COLORS.length]
}

function initials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function ProductImage({ src, name, className }) {
  const [failed, setFailed] = useState(false)
  const [c1, c2] = hashColor(name)

  if (!src || failed) {
    return (
      <div className={`product-image product-image-placeholder ${className || ''}`}
        style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
      >
        <span className="product-initials">{initials(name)}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={name}
      className={`product-image ${className || ''}`}
      onError={() => setFailed(true)}
    />
  )
}
