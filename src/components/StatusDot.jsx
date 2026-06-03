import React from 'react'

export default function StatusDot({ status }) {
  const colors = { online: '#10B981', offline: '#F59E0B', unknown: '#EF4444', checking: '#9CA3AF' }
  const color = colors[status] || colors.unknown
  return (
    <span style={{
      display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
      background: color, boxShadow: `0 0 6px ${color}`,
      animation: status === 'online' ? 'pulseGlow 2s ease-in-out infinite' : 'none'
    }} />
  )
}
