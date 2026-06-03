import React, { useContext, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { AuthContext } from '../App'

export default function ShoppingListPage() {
  const { apiFetch } = useContext(AuthContext)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [newItem, setNewItem] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [focused, setFocused] = useState(false)
  const username = localStorage.getItem('phd_user') || 'user'

  const load = async () => {
    const r = await apiFetch('/api/shopping-list')
    if (r && r.ok) setItems(await r.json())
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const addItem = async () => {
    if (!newItem.trim()) return
    await apiFetch('/api/shopping-list', { method: 'POST', body: JSON.stringify({ name: newItem.trim(), quantity: 1, checked: false }) })
    setNewItem(''); setShowAdd(false); load()
  }

  const toggle = async id => { await apiFetch(`/api/shopping-list/${id}/toggle`, { method: 'PUT' }); load() }
  const del = async id => { await apiFetch(`/api/shopping-list/${id}`, { method: 'DELETE' }); load() }
  const plusOne = async id => { await apiFetch(`/api/shopping-list/${id}/plusone`, { method: 'PUT', body: JSON.stringify({ username }) }); load() }
  const minusOne = async id => { await apiFetch(`/api/shopping-list/${id}/plusone`, { method: 'DELETE', body: JSON.stringify({ username }) }); load() }

  const remaining = items.filter(i => !i.checked).length
  const total = items.length

  return (
    <div style={{ padding: '28px 32px', maxWidth: 700, margin: '0 auto' }}>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4,0,0.2,1] }}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}
      >
        <div>
          <div style={{ fontSize: 9, color: 'var(--accent)', letterSpacing: '3px', fontFamily: 'var(--font-mono)', marginBottom: 8, opacity: 0.7 }}>
            MODULO
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '1px', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
            SHOPPING LIST
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            <div style={{
              fontSize: 10, fontFamily: 'var(--font-mono)',
              color: remaining > 0 ? 'var(--warning)' : 'var(--success)',
              background: remaining > 0 ? 'rgba(255,184,0,0.1)' : 'rgba(0,255,136,0.1)',
              border: `1px solid ${remaining > 0 ? 'rgba(255,184,0,0.25)' : 'rgba(0,255,136,0.25)'}`,
              padding: '3px 10px', borderRadius: 6, letterSpacing: '1px',
            }}>
              {remaining}/{total} RIMANENTI
            </div>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={() => setShowAdd(v => !v)}
          style={{
            padding: '10px 20px', borderRadius: 12,
            border: '1px solid var(--border)',
            background: showAdd ? 'rgba(0,212,255,0.1)' : 'var(--bg-surface)',
            color: showAdd ? 'var(--accent)' : 'var(--text-secondary)',
            cursor: 'pointer', fontSize: 12, fontWeight: 600,
            letterSpacing: '1.5px', fontFamily: 'var(--font-mono)',
            transition: 'all 0.2s',
          }}
        >{showAdd ? '✕ CHIUDI' : '+ AGGIUNGI'}</motion.button>
      </motion.div>

      {/* Add form */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.4,0,0.2,1] }}
            style={{ overflow: 'hidden', marginBottom: 20 }}
          >
            <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
              <input
                autoFocus
                value={newItem}
                onChange={e => setNewItem(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addItem()}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Nome articolo..."
                style={{
                  flex: 1, padding: '12px 16px',
                  background: 'var(--bg-elevated)',
                  border: `1px solid ${focused ? 'var(--accent)' : 'var(--border)'}`,
                  boxShadow: focused ? '0 0 0 2px rgba(0,212,255,0.15)' : 'none',
                  borderRadius: 12, color: 'var(--text-primary)',
                  fontSize: 14, fontFamily: 'var(--font-display)',
                  transition: 'border 0.2s, box-shadow 0.2s',
                }}
              />
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={addItem}
                style={{
                  padding: '12px 24px', borderRadius: 12, border: 'none',
                  background: 'linear-gradient(135deg, var(--accent), var(--secondary))',
                  color: '#fff', fontSize: 12, fontWeight: 700,
                  letterSpacing: '1.5px', fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                }}
              >OK</motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Divider */}
      <motion.div
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
        transition={{ delay: 0.2, duration: 0.5, ease: [0.4,0,0.2,1] }}
        style={{ height: 1, background: 'linear-gradient(90deg, var(--accent) 0%, transparent 60%)', marginBottom: 16, originX: 0 }}
      />

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <motion.div
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '3px' }}
          >CARICAMENTO…</motion.div>
        </div>
      ) : (
        <motion.div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <AnimatePresence mode="popLayout">
            {items.map((item, i) => {
              const qty = (item.plusOnes?.length || 0) + 1
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: item.checked ? 0.45 : 1, x: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.28, ease: [0.4,0,0.2,1] }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    background: 'var(--bg-surface)',
                    border: `1px solid ${item.checked ? 'var(--border-subtle)' : 'var(--border)'}`,
                    borderRadius: 14, padding: '13px 16px',
                    position: 'relative', overflow: 'hidden',
                  }}
                >
                  {/* Left accent */}
                  {!item.checked && (
                    <div style={{
                      position: 'absolute', left: 0, top: '20%', bottom: '20%',
                      width: 2, background: 'var(--accent)',
                      borderRadius: '0 2px 2px 0',
                    }} />
                  )}

                  {/* Checkbox */}
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => toggle(item.id)}
                    style={{
                      width: 22, height: 22, borderRadius: 7, flexShrink: 0,
                      border: `1.5px solid ${item.checked ? 'var(--success)' : 'var(--border)'}`,
                      background: item.checked ? 'var(--success)' : 'transparent',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.2s',
                    }}
                  >
                    <AnimatePresence>
                      {item.checked && (
                        <motion.span
                          initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                          style={{ color: '#000', fontSize: 12, fontWeight: 700, lineHeight: 1 }}
                        >✓</motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>

                  {/* Name */}
                  <span style={{
                    flex: 1, fontSize: 14, color: 'var(--text-primary)',
                    textDecoration: item.checked ? 'line-through' : 'none',
                    fontFamily: 'var(--font-display)',
                  }}>{item.name}</span>

                  {/* Quantity */}
                  <span style={{
                    fontSize: 12, color: 'var(--accent)', fontFamily: 'var(--font-mono)',
                    minWidth: 24, textAlign: 'center', fontWeight: 600,
                  }}>x{qty}</span>

                  {/* Controls */}
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[
                      { onClick: () => plusOne(item.id), label: '+', color: 'var(--success)' },
                      { onClick: () => minusOne(item.id), label: '−', color: 'var(--text-secondary)' },
                      { onClick: () => del(item.id), label: '✕', color: 'var(--danger)' },
                    ].map(btn => (
                      <motion.button
                        key={btn.label}
                        whileHover={{ scale: 1.15, color: btn.color }}
                        whileTap={{ scale: 0.9 }}
                        onClick={btn.onClick}
                        style={{
                          width: 28, height: 28, borderRadius: 8,
                          border: '1px solid var(--border-subtle)',
                          background: 'transparent', color: 'var(--text-dim)',
                          cursor: 'pointer', fontSize: 14, fontFamily: 'var(--font-mono)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'color 0.15s',
                        }}
                      >{btn.label}</motion.button>
                    ))}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>

          {items.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{
                textAlign: 'center', padding: '48px 0',
                fontSize: 11, color: 'var(--text-dim)',
                fontFamily: 'var(--font-mono)', letterSpacing: '3px',
              }}
            >LISTA VUOTA</motion.div>
          )}
        </motion.div>
      )}
    </div>
  )
}
