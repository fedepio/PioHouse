import React, { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { AuthContext } from '../App'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [focusedField, setFocusedField] = useState(null)
  const { login } = useContext(AuthContext)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Errore di accesso'); setLoading(false); return }
      login(data.token, data.username)
      navigate('/')
    } catch {
      setError('Errore di connessione')
      setLoading(false)
    }
  }

  const fields = [
    { id: 'username', type: 'text', placeholder: 'Username', value: username, onChange: setUsername },
    { id: 'password', type: 'password', placeholder: 'Password', value: password, onChange: setPassword },
  ]

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-display)',
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
        style={{ width: '100%', maxWidth: 380, padding: '0 24px', textAlign: 'center' }}
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.1 }}
          style={{ marginBottom: 32 }}
        >
          <div style={{
            width: 80, height: 80, borderRadius: 24, margin: '0 auto 20px',
            background: 'linear-gradient(135deg, var(--accent), var(--secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 34, fontWeight: 700, color: '#fff',
            boxShadow: '0 0 40px var(--accent-glow)',
          }}>P</div>

          <h1 style={{
            fontSize: 26, fontWeight: 600, letterSpacing: '3px',
            color: 'var(--text-primary)', marginBottom: 6,
            fontFamily: 'var(--font-display)',
          }}>PIO HOUSE</h1>
          <p style={{
            fontSize: 11, color: 'var(--accent)', letterSpacing: '4px',
            fontFamily: 'var(--font-mono)', opacity: 0.8,
          }}>SISTEMA DI CONTROLLO</p>
        </motion.div>

        {/* Form card */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 20, padding: 28,
            boxShadow: '0 0 40px rgba(0,212,255,0.04)',
          }}
        >
          {/* Fields with stagger */}
          {fields.map((field, i) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.08, duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              style={{ marginBottom: 12 }}
            >
              <input
                type={field.type}
                placeholder={field.placeholder}
                value={field.value}
                onChange={e => field.onChange(e.target.value)}
                required
                onFocus={() => setFocusedField(field.id)}
                onBlur={() => setFocusedField(null)}
                style={{
                  width: '100%', padding: '13px 16px',
                  background: 'var(--bg-elevated)',
                  border: `1px solid ${focusedField === field.id ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 12,
                  boxShadow: focusedField === field.id ? '0 0 0 2px var(--accent-dim)' : 'none',
                  color: 'var(--text-primary)', fontSize: 14,
                  fontFamily: 'var(--font-display)',
                  transition: 'border 0.2s, box-shadow 0.2s',
                  display: 'block',
                }}
              />
            </motion.div>
          ))}

          {/* Error message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.22 }}
                style={{
                  color: 'var(--danger)', fontSize: 12,
                  fontFamily: 'var(--font-mono)',
                  marginBottom: 14, marginTop: 4,
                  padding: '8px 12px',
                  background: 'rgba(255,51,102,0.08)',
                  border: '1px solid rgba(255,51,102,0.2)',
                  borderRadius: 8,
                }}
              >{error}</motion.div>
            )}
          </AnimatePresence>

          {/* Submit button */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.3 }}
            style={{ marginTop: 8 }}
          >
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              style={{
                width: '100%', padding: '13px',
                borderRadius: 12, border: 'none', cursor: loading ? 'wait' : 'pointer',
                background: 'linear-gradient(135deg, var(--accent), var(--secondary))',
                color: '#fff', fontSize: 14, fontWeight: 600,
                letterSpacing: '1px', fontFamily: 'var(--font-mono)',
                opacity: loading ? 0.6 : 1,
                transition: 'opacity 0.2s',
              }}
            >
              {loading ? 'ACCESSO...' : 'ACCEDI'}
            </motion.button>

            {/* Loading progress bar */}
            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{
                    marginTop: 10, height: 1,
                    background: 'var(--bg-elevated)',
                    borderRadius: 1, overflow: 'hidden',
                  }}
                >
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      height: '100%', width: '40%',
                      background: 'var(--accent)',
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.form>
      </motion.div>
    </div>
  )
}
