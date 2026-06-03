import React, { useContext, useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'motion/react'
import { AuthContext } from '../App'

const STORAGE_KEY = 'phd_pcs'
function loadPcs() {
  try { const s = localStorage.getItem(STORAGE_KEY); return s ? JSON.parse(s) : [] } catch { return [] }
}
function savePcs(pcs) { localStorage.setItem(STORAGE_KEY, JSON.stringify(pcs)) }
const emptyForm = { name: '', ip: '', mac: '', broadcast: '192.168.1.255', pin: '' }

/* ── Modal add/edit ──────────────────────────────────────── */
function AddEditModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || emptyForm)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300 }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.85, opacity: 0, y: 30 }}
          transition={{ type: 'spring', stiffness: 340, damping: 28 }}
          onClick={e => e.stopPropagation()}
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 24, padding: 32, width: '100%', maxWidth: 400, boxShadow: '0 0 60px rgba(0,0,0,0.6)' }}
        >
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            {initial ? 'Modifica dispositivo' : 'Nuovo dispositivo'}
          </h2>
          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 22, fontFamily: 'var(--font-mono)' }}>
            {initial ? initial.name : 'Aggiungi un PC alla tua rete'}
          </p>
          {[
            { key: 'name', label: 'Nome', placeholder: 'es. PC Studio' },
            { key: 'ip',   label: 'IP',   placeholder: 'es. 192.168.1.100' },
            { key: 'mac',  label: 'MAC',  placeholder: 'aa:bb:cc:dd:ee:ff' },
            { key: 'broadcast', label: 'Broadcast', placeholder: '192.168.1.255' },
            { key: 'pin',  label: 'PIN (opzionale)', placeholder: 'PIN schermo' },
          ].map((f, i) => (
            <motion.div key={f.key} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
              <label style={{ fontSize: 10, color: 'var(--text-secondary)', display: 'block', marginBottom: 4, fontFamily: 'var(--font-mono)', letterSpacing: '0.8px', textTransform: 'uppercase' }}>{f.label}</label>
              <input
                value={form[f.key]} placeholder={f.placeholder}
                onChange={e => set(f.key, e.target.value)}
                style={{ width: '100%', padding: '10px 13px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)', fontSize: 13, fontFamily: 'var(--font-mono)', outline: 'none', marginBottom: 11, transition: 'border-color 0.2s, box-shadow 0.2s' }}
                onFocus={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 2px var(--accent-dim)' }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
              />
            </motion.div>
          ))}
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onClose}
              style={{ flex: 1, padding: 11, borderRadius: 11, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, fontFamily: 'var(--font-display)' }}>
              Annulla
            </motion.button>
            <motion.button whileHover={{ scale: 1.02, boxShadow: '0 0 20px var(--accent-glow)' }} whileTap={{ scale: 0.97 }}
              onClick={() => { if (form.name && form.ip && form.mac) onSave(form) }}
              style={{ flex: 2, padding: 11, borderRadius: 11, border: '1px solid var(--accent)', background: 'var(--accent-dim)', color: 'var(--accent)', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              Salva
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

/* ── Gauge circolare mini ────────────────────────────────── */
function MiniGauge({ value, max = 100, color, label, unit = '%', size = 72 }) {
  const r = (size - 12) / 2
  const circ = 2 * Math.PI * r
  const [anim, setAnim] = useState(0)
  useEffect(() => {
    const to = Math.min(1, (value || 0) / max)
    let raf, start = null
    const step = ts => {
      if (!start) start = ts
      const p = Math.min((ts - start) / 900, 1)
      setAnim((1 - Math.pow(1 - p, 3)) * to)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return (
    <div style={{ textAlign: 'center', position: 'relative' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6"/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - anim)} strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}/>
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 14, fontWeight: 700, color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{unit === '%' ? Math.round(anim * max) : (anim * max).toFixed(0)}{unit}</span>
        <span style={{ fontSize: 8, color: 'var(--text-secondary)', marginTop: 1, fontFamily: 'var(--font-mono)' }}>{label}</span>
      </div>
    </div>
  )
}

/* ── Selettore ruota ─────────────────────────────────────── */
function WheelSelector({ pcs, selected, onSelect, onAdd }) {
  // Mostra fino a 5 slot visibili centrati sull'item selezionato
  const VISIBLE = 5
  const total = pcs.length

  // dragX per swipe
  const dragX = useMotionValue(0)
  const containerRef = useRef(null)

  const prev = () => onSelect((selected - 1 + total) % total)
  const next = () => onSelect((selected + 1) % total)

  const ITEM_W = 72   // larghezza slot
  const GAP = 14

  // posizioni relative all'item centrale
  const getSlotProps = (offset) => {
    const absOff = Math.abs(offset)
    const scale = absOff === 0 ? 1 : absOff === 1 ? 0.78 : 0.58
    const opacity = absOff === 0 ? 1 : absOff === 1 ? 0.65 : 0.3
    const y = absOff === 0 ? 0 : absOff === 1 ? 10 : 18
    const zIndex = 5 - absOff
    return { scale, opacity, y, zIndex }
  }

  // indici da mostrare: 2 prima, selected, 2 dopo
  const slots = [-2, -1, 0, 1, 2].map(off => {
    const idx = ((selected + off) % total + total) % total
    return { off, idx, pc: pcs[idx] }
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32, userSelect: 'none' }}>
      {/* Label sopra */}
      <motion.div
        key={selected}
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.22 }}
        style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 18 }}
      >
        {total > 1 ? `${selected + 1} / ${total}` : 'il tuo PC'}
      </motion.div>

      {/* Ruota */}
      <div
        ref={containerRef}
        style={{ position: 'relative', height: ITEM_W + 24, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', maxWidth: 360 }}
      >
        {/* Freccia sx */}
        {total > 1 && (
          <motion.button
            whileHover={{ scale: 1.15, x: -2 }} whileTap={{ scale: 0.9 }}
            onClick={prev}
            style={{ position: 'absolute', left: 0, zIndex: 10, width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15,18 9,12 15,6"/></svg>
          </motion.button>
        )}

        {/* Slots */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: GAP, height: '100%', paddingTop: 12 }}>
          {slots.map(({ off, idx, pc }) => {
            const { scale, opacity, y, zIndex } = getSlotProps(off)
            const isCenter = off === 0
            const statusColor = isCenter ? null : 'transparent'
            return (
              <motion.div
                key={idx}
                animate={{ scale, opacity, y }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                onClick={() => !isCenter && onSelect(idx)}
                style={{
                  width: ITEM_W, flexShrink: 0,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  cursor: isCenter ? 'default' : 'pointer',
                  zIndex,
                }}
              >
                {/* Icona PC */}
                <motion.div
                  animate={{
                    borderColor: isCenter ? 'var(--accent)' : 'var(--border-subtle)',
                    boxShadow: isCenter ? '0 0 20px var(--accent-glow), 0 0 40px var(--accent-dim)' : 'none',
                    background: isCenter ? 'var(--accent-dim)' : 'var(--bg-surface)',
                  }}
                  transition={{ duration: 0.35 }}
                  style={{ width: ITEM_W, height: ITEM_W, borderRadius: 20, border: '1.5px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 4, position: 'relative', overflow: 'hidden' }}
                >
                  {/* Scanline interna se attivo */}
                  {isCenter && (
                    <div style={{ position: 'absolute', inset: 0, borderRadius: 18, background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)', pointerEvents: 'none' }} />
                  )}
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={isCenter ? 'var(--accent)' : 'var(--text-secondary)'} strokeWidth="1.5" style={{ filter: isCenter ? 'drop-shadow(0 0 6px var(--accent))' : 'none', transition: 'stroke 0.3s' }}>
                    <rect x="2" y="3" width="20" height="14" rx="2"/>
                    <line x1="8" y1="21" x2="16" y2="21"/>
                    <line x1="12" y1="17" x2="12" y2="21"/>
                  </svg>
                  {/* Iniziale nome */}
                  <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: isCenter ? 'var(--accent)' : 'var(--text-secondary)', letterSpacing: '0.5px', lineHeight: 1 }}>
                    {pc.name.slice(0, 3).toUpperCase()}
                  </span>
                </motion.div>
                {/* Nome sotto solo per centrale */}
                <AnimatePresence>
                  {isCenter && (
                    <motion.span
                      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                      style={{ fontSize: 11, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', fontWeight: 600, textAlign: 'center', whiteSpace: 'nowrap', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis' }}
                    >{pc.name}</motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

        {/* Freccia dx */}
        {total > 1 && (
          <motion.button
            whileHover={{ scale: 1.15, x: 2 }} whileTap={{ scale: 0.9 }}
            onClick={next}
            style={{ position: 'absolute', right: 0, zIndex: 10, width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9,18 15,12 9,6"/></svg>
          </motion.button>
        )}
      </div>

      {/* Dots indicatori */}
      {total > 1 && (
        <div style={{ display: 'flex', gap: 5, marginTop: 14 }}>
          {pcs.map((_, i) => (
            <motion.div
              key={i}
              onClick={() => onSelect(i)}
              animate={{ width: i === selected ? 18 : 5, background: i === selected ? 'var(--accent)' : 'var(--border)' }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              style={{ height: 5, borderRadius: 3, cursor: 'pointer', boxShadow: i === selected ? '0 0 8px var(--accent-glow)' : 'none' }}
            />
          ))}
        </div>
      )}

      {/* Bottone aggiungi */}
      <motion.button
        whileHover={{ scale: 1.04, boxShadow: '0 0 18px var(--accent-glow)' }}
        whileTap={{ scale: 0.96 }}
        onClick={onAdd}
        style={{ marginTop: 18, padding: '7px 20px', borderRadius: 20, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 6, letterSpacing: '0.5px', transition: 'color 0.2s, border-color 0.2s' }}
        onMouseEnter={e => { e.currentTarget.style.color = 'var(--accent)'; e.currentTarget.style.borderColor = 'var(--border)' }}
        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border)' }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Aggiungi PC
      </motion.button>
    </div>
  )
}

/* ── Pannello PC selezionato — stile home ────────────────── */
function PcHomePanel({ pc, index }) {
  const [status, setStatus] = useState('checking')
  const [loading, setLoading] = useState(false)
  const [sysInfo, setSysInfo] = useState(null)
  const [loadingSys, setLoadingSys] = useState(false)

  const checkStatus = useCallback(async () => {
    setStatus('checking')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 4500)
    try {
      const token = localStorage.getItem('phd_token')
      const r = await fetch('/api/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ipAddress: pc.ip, macAddress: pc.mac }),
        signal: controller.signal,
      })
      clearTimeout(timeout)
      const text = await r.text()
      setStatus(text.toLowerCase().includes('online') ? 'online' : 'offline')
    } catch { clearTimeout(timeout); setStatus('offline') }
  }, [pc.ip, pc.mac])

  useEffect(() => {
    setSysInfo(null)
    setStatus('checking')
    checkStatus()
    const iv = setInterval(checkStatus, 30000)
    return () => clearInterval(iv)
  }, [pc.ip])

  // Auto-carica sysinfo quando online
  useEffect(() => {
    if (status === 'online' && !sysInfo && !loadingSys) {
      loadSysInfo()
    }
  }, [status])

  const loadSysInfo = async () => {
    setLoadingSys(true)
    try {
      const token = localStorage.getItem('phd_token')
      const r = await fetch('/api/systemInfo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ipAddress: pc.ip }),
      })
      if (r && r.ok) setSysInfo(await r.json())
    } catch {}
    setLoadingSys(false)
  }

  const handlePower = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('phd_token')
      if (status === 'online') {
        await fetch('/api/shutdown', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ ipAddress: pc.ip }) })
      } else {
        await fetch('/api/wol', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ macAddress: pc.mac, broadcastAddress: pc.broadcast || '192.168.1.255', ipAddress: pc.ip, pin: pc.pin || '' }) })
      }
      setTimeout(() => { checkStatus(); setLoading(false) }, 3200)
    } catch { setLoading(false) }
  }

  const isOnline = status === 'online'
  const isChecking = status === 'checking'

  const parsePercent = s => typeof s === 'number' ? s : parseFloat((s||'').replace('%','').trim()) || 0
  const parseMB = s => !s ? 0 : parseFloat(s.replace(/[^0-9.]/g,'')) || 0

  const cpu = sysInfo ? parsePercent(sysInfo.cpuUsage) : 0
  const ram = sysInfo ? parsePercent(sysInfo.ramUsage) : 0
  const available = sysInfo ? parseMB(sysInfo.availableRam) : 0
  const total = sysInfo ? parseMB(sysInfo.totalRam) : 0
  const ping = sysInfo?.ping ? sysInfo.ping.replace(' ms','').trim() : null

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pc.ip}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -16, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        style={{ maxWidth: 460, margin: '0 auto', padding: '0 4px' }}
      >
        {/* Card principale */}
        <motion.div
          animate={{
            borderColor: isOnline ? 'rgba(16,185,129,0.25)' : 'var(--border-subtle)',
            boxShadow: isOnline ? '0 0 40px rgba(16,185,129,0.07)' : 'none',
          }}
          transition={{ duration: 0.6 }}
          style={{ background: 'var(--bg-elevated)', border: '1.5px solid var(--border-subtle)', borderRadius: 28, overflow: 'hidden' }}
        >
          {/* Strip top colorata */}
          <motion.div
            animate={{
              opacity: isOnline ? 1 : isChecking ? 0.5 : 0,
              background: isOnline
                ? 'linear-gradient(90deg, transparent, #10B981 40%, #10B981 60%, transparent)'
                : 'linear-gradient(90deg, transparent, #F59E0B 40%, #F59E0B 60%, transparent)',
            }}
            style={{ height: 2, backgroundSize: '200% 100%', animation: 'shimmer 2s linear infinite' }}
          />

          <div style={{ padding: '28px 28px 24px' }}>
            {/* Header: nome + status */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', marginBottom: 3 }}>{pc.name}</h2>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{pc.ip}</div>
              </div>
              {/* Pill status */}
              <motion.div
                animate={{
                  background: isOnline ? 'rgba(16,185,129,0.12)' : isChecking ? 'rgba(245,158,11,0.1)' : 'rgba(107,114,128,0.1)',
                  borderColor: isOnline ? 'rgba(16,185,129,0.35)' : isChecking ? 'rgba(245,158,11,0.35)' : 'rgba(107,114,128,0.25)',
                }}
                transition={{ duration: 0.4 }}
                style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 14px', borderRadius: 50, border: '1px solid' }}
              >
                {/* Dot */}
                <motion.div
                  animate={{
                    background: isOnline ? '#10B981' : isChecking ? '#F59E0B' : '#6B7280',
                    scale: isOnline ? [1, 1.4, 1] : 1,
                    boxShadow: isOnline ? ['0 0 4px #10B981', '0 0 10px #10B981', '0 0 4px #10B981'] : 'none',
                  }}
                  transition={{ duration: 1.8, repeat: isOnline ? Infinity : 0 }}
                  style={{ width: 7, height: 7, borderRadius: '50%' }}
                />
                <span style={{ fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-mono)', letterSpacing: '1px', color: isOnline ? '#10B981' : isChecking ? '#F59E0B' : '#6B7280' }}>
                  {isChecking ? 'cerca...' : isOnline ? 'online' : 'offline'}
                </span>
              </motion.div>
            </div>

            {/* Pulsante power — grande e centrale */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 28 }}>
              <div style={{ position: 'relative' }}>
                {/* Anello glow esterno */}
                <motion.div
                  animate={{ scale: [1, 1.12, 1], opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                  style={{
                    position: 'absolute', inset: -16, borderRadius: '50%',
                    background: `radial-gradient(circle, ${isOnline ? 'rgba(239,68,68,0.18)' : 'rgba(16,185,129,0.18)'}, transparent 70%)`,
                    pointerEvents: 'none',
                  }}
                />
                <motion.button
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handlePower}
                  disabled={loading || isChecking}
                  style={{
                    width: 80, height: 80, borderRadius: '50%',
                    border: `2px solid ${isOnline ? 'rgba(239,68,68,0.5)' : 'rgba(16,185,129,0.5)'}`,
                    background: isOnline ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                    color: isOnline ? '#EF4444' : '#10B981',
                    cursor: (loading || isChecking) ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    opacity: (loading || isChecking) ? 0.6 : 1,
                    boxShadow: isOnline ? '0 0 20px rgba(239,68,68,0.2)' : '0 0 20px rgba(16,185,129,0.2)',
                  }}
                >
                  {loading
                    ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                        style={{ width: 24, height: 24, border: `2.5px solid ${isOnline ? '#EF4444' : '#10B981'}`, borderTopColor: 'transparent', borderRadius: '50%' }} />
                    : <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M18.36 6.64a9 9 0 11-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>
                      </svg>
                  }
                </motion.button>
              </div>
              <motion.div style={{ marginTop: 14, textAlign: 'center' }} key={status + loading}>
                <div style={{ fontSize: 14, fontWeight: 600, color: isOnline ? '#EF4444' : '#10B981', fontFamily: 'var(--font-display)' }}>
                  {loading ? (isOnline ? 'Spegnimento in corso…' : 'Accensione in corso…') : isOnline ? 'Spegni' : 'Accendi'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                  {isOnline ? 'Shutdown remoto' : 'Wake on LAN'}
                </div>
              </motion.div>
            </div>

            {/* Sysinfo — stile home, non tecnico */}
            <AnimatePresence mode="wait">
              {isOnline && (
                <motion.div
                  key="sysinfo"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  {loadingSys && !sysInfo ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
                      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                        style={{ width: 22, height: 22, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} />
                    </div>
                  ) : sysInfo && !sysInfo.error ? (
                    <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 22 }}>
                      {/* Gauges CPU + RAM + Ping */}
                      <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 20 }}>
                        <MiniGauge value={cpu} color="var(--secondary)" label="CPU" size={72} />
                        <MiniGauge value={ram} color="var(--accent)" label="RAM" size={72} />
                        {ping && (
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ width: 72, height: 72, borderRadius: '50%', border: '6px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 14px rgba(16,185,129,0.1)' }}>
                              <span style={{ fontSize: 14, fontWeight: 700, color: '#10B981', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{ping}</span>
                              <span style={{ fontSize: 8, color: 'var(--text-secondary)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>ms</span>
                            </div>
                            <span style={{ fontSize: 8, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', display: 'block', marginTop: 5 }}>PING</span>
                          </div>
                        )}
                      </div>

                      {/* Info friendly */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        {[
                          { icon: '🧠', label: 'Processore', value: `${cpu}% uso` },
                          { icon: '💾', label: 'Memoria', value: total > 0 ? `${Math.round(parseMB(sysInfo.totalRam) - parseMB(sysInfo.availableRam))} / ${Math.round(parseMB(sysInfo.totalRam))} MB` : `${ram}% uso` },
                          ...(ping ? [{ icon: '📡', label: 'Latenza rete', value: `${ping} ms` }] : []),
                          ...(sysInfo.os ? [{ icon: '💻', label: 'Sistema', value: sysInfo.os.split(' ').slice(0,2).join(' ') }] : []),
                        ].map((item, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.06 }}
                            style={{ background: 'var(--bg-surface)', borderRadius: 12, padding: '10px 13px', border: '1px solid var(--border-subtle)' }}
                          >
                            <div style={{ fontSize: 16, marginBottom: 4 }}>{item.icon}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginBottom: 2 }}>{item.label}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{item.value}</div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </motion.div>
              )}
              {!isOnline && !isChecking && (
                <motion.div
                  key="offline-msg"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 22, textAlign: 'center' }}
                >
                  <div style={{ fontSize: 32, marginBottom: 10 }}>😴</div>
                  <div style={{ fontSize: 14, color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', marginBottom: 4 }}>{pc.name} è spento</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>Premi il pulsante per accenderlo con Wake on LAN</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Azioni secondarie fuori dalla card */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 16 }}>
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={checkStatus}
            style={{ padding: '7px 16px', borderRadius: 20, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,4 23,10 17,10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
            Aggiorna
          </motion.button>
          {isOnline && sysInfo && (
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={loadSysInfo}
              style={{ padding: '7px 16px', borderRadius: 20, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 010 14.14"/><path d="M4.93 4.93a10 10 0 000 14.14"/></svg>
              Ricarica stats
            </motion.button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

/* ── Stato vuoto ─────────────────────────────────────────── */
function EmptyState({ onAdd }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      style={{ textAlign: 'center', padding: '60px 32px', maxWidth: 360, margin: '0 auto' }}
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ fontSize: 56, marginBottom: 20 }}
      >🖥️</motion.div>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, fontFamily: 'var(--font-display)' }}>Nessun PC configurato</div>
      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 28, fontFamily: 'var(--font-mono)', lineHeight: 1.6 }}>
        Aggiungi i tuoi PC per accenderli, spegnerli e monitorarli da qui
      </div>
      <motion.button
        whileHover={{ scale: 1.04, boxShadow: '0 0 24px var(--accent-glow)' }}
        whileTap={{ scale: 0.97 }}
        onClick={onAdd}
        style={{ padding: '12px 28px', borderRadius: 14, border: '1px solid var(--accent)', background: 'var(--accent-dim)', color: 'var(--accent)', cursor: 'pointer', fontSize: 14, fontWeight: 700, fontFamily: 'var(--font-display)' }}
      >+ Aggiungi il primo PC</motion.button>
    </motion.div>
  )
}

/* ── Pagina principale ───────────────────────────────────── */
export default function PcControlPage() {
  const { apiFetch } = useContext(AuthContext)
  const [pcs, setPcs] = useState(loadPcs)
  const [selected, setSelected] = useState(0)
  const [modal, setModal] = useState(null)

  // Aggiusta selected se pcs cambia
  useEffect(() => {
    if (selected >= pcs.length && pcs.length > 0) setSelected(pcs.length - 1)
  }, [pcs.length])

  const save = (form) => {
    let updated
    if (modal.mode === 'add') {
      updated = [...pcs, { ...form, id: Date.now() }]
      setSelected(updated.length - 1) // vai al nuovo
    } else {
      updated = pcs.map((p, i) => i === modal.index ? { ...p, ...form } : p)
    }
    savePcs(updated); setPcs(updated); setModal(null)
  }
  const del = () => {
    const u = pcs.filter((_, i) => i !== selected)
    savePcs(u); setPcs(u)
    setSelected(Math.max(0, selected - 1))
  }

  return (
    <div style={{ padding: '24px 20px 100px', maxWidth: 520, margin: '0 auto', minHeight: '100vh' }}>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 36 }}
      >
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', marginBottom: 3 }}>PC Control</h1>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>I tuoi dispositivi di casa</p>
        </div>
        {/* Edit + delete del PC selezionato */}
        {pcs.length > 0 && (
          <div style={{ display: 'flex', gap: 8 }}>
            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
              onClick={() => setModal({ mode: 'edit', pc: pcs[selected], index: selected })}
              style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.08, borderColor: 'rgba(239,68,68,0.5)', color: '#EF4444' }} whileTap={{ scale: 0.92 }}
              onClick={del}
              style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.05)', color: '#EF4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
            </motion.button>
          </div>
        )}
      </motion.div>

      {pcs.length === 0 ? (
        <EmptyState onAdd={() => setModal({ mode: 'add' })} />
      ) : (
        <>
          {/* Selettore ruota */}
          <WheelSelector
            pcs={pcs}
            selected={selected}
            onSelect={setSelected}
            onAdd={() => setModal({ mode: 'add' })}
          />
          {/* Pannello PC */}
          <PcHomePanel pc={pcs[selected]} index={selected} />
        </>
      )}

      <AnimatePresence>
        {modal && (
          <AddEditModal
            initial={modal.mode === 'edit' ? modal.pc : null}
            onSave={save}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
