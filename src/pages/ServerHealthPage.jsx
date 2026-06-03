import React, { useContext, useEffect, useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence, useMotionValue, animate } from 'motion/react'
import { AuthContext } from '../App'

// ─── UTILS ──────────────────────────────────────────────────────────────
const fmt = {
  bytes: b => {
    if (b >= 1e12) return (b/1e12).toFixed(2)+' TB'
    if (b >= 1e9)  return (b/1e9).toFixed(1)+' GB'
    if (b >= 1e6)  return (b/1e6).toFixed(0)+' MB'
    return (b/1e3).toFixed(0)+' KB'
  },
  speed: b => {
    if (b >= 1e6) return (b/1e6).toFixed(1)+' MB/s'
    if (b >= 1e3) return (b/1e3).toFixed(0)+' KB/s'
    return b+' B/s'
  },
  mbps: b => (b/1e6*8).toFixed(1)+' Mbps',
  temp: t => t != null ? t.toFixed(1)+'°C' : '—',
  pct: p => Math.round(p)+'%',
}

const diskColor = pct => {
  if (pct >= 95) return 'var(--danger)'
  if (pct >= 80) return 'var(--warning)'
  return 'var(--success)'
}

const tempColor = t => {
  if (!t) return 'var(--accent)'
  if (t >= 80) return 'var(--danger)'
  if (t >= 65) return 'var(--warning)'
  return 'var(--success)'
}

// ─── ANIMATED NUMBER ────────────────────────────────────────────────────
function AnimNum({ value, decimals = 0, suffix = '' }) {
  const [display, setDisplay] = useState(value)
  const prev = useRef(value)
  useEffect(() => {
    const from = prev.current
    prev.current = value
    if (from === value) return
    let start = null
    const step = ts => {
      if (!start) start = ts
      const p = Math.min((ts - start) / 600, 1)
      const ease = 1 - Math.pow(1 - p, 3)
      setDisplay(+(from + (value - from) * ease).toFixed(decimals))
      if (p < 1) requestAnimationFrame(step)
      else setDisplay(value)
    }
    requestAnimationFrame(step)
  }, [value])
  return <span>{decimals > 0 ? display.toFixed(decimals) : display}{suffix}</span>
}

// ─── CIRCULAR GAUGE ─────────────────────────────────────────────────────
function CircleGauge({ value, max, color, size = 100, stroke = 6, label, center, unit = '%' }) {
  const r = (size - stroke * 2) / 2
  const circ = 2 * Math.PI * r
  const pct = Math.min(1, value / max)
  const offset = circ * (1 - pct)
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke="rgba(255,255,255,0.05)" strokeWidth={stroke} />
        <motion.circle
          cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
          style={{ filter: `drop-shadow(0 0 4px ${color}88)` }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ fontSize: 15, fontWeight: 700, fontFamily: 'var(--font-mono)', color, lineHeight: 1 }}>
          <AnimNum value={value} />{unit}
        </div>
        {center && <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>{center}</div>}
      </div>
      {label && <div style={{ textAlign: 'center', fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', marginTop: 4 }}>{label}</div>}
    </div>
  )
}

// ─── SECTION HEADER ─────────────────────────────────────────────────────
function SectionHeader({ icon, title, badge }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      <span style={{ fontSize: 14 }}>{icon}</span>
      <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '2px', color: 'var(--accent)', fontWeight: 600 }}>{title}</span>
      {badge && <span style={{
        fontSize: 9, fontFamily: 'var(--font-mono)',
        color: 'var(--text-dim)', background: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)', padding: '2px 8px', borderRadius: 4,
      }}>{badge}</span>}
      <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, var(--border), transparent)' }} />
    </div>
  )
}

// ─── PANEL CARD ─────────────────────────────────────────────────────────
function Panel({ children, delay = 0, style = {} }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 16, padding: '20px 22px',
        position: 'relative', overflow: 'hidden',
        ...style,
      }}
    >
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 1,
        background: 'linear-gradient(90deg, var(--accent), transparent 60%)',
      }} />
      {children}
    </motion.div>
  )
}

// ─── NET SPEED BAR ───────────────────────────────────────────────────────
function SpeedBar({ value, max, color, label }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>{label}</span>
        <span style={{ fontSize: 11, color, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{fmt.speed(value)}</span>
      </div>
      <div style={{ height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' }}>
        <motion.div
          animate={{ width: pct + '%' }}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          style={{ height: '100%', background: color, borderRadius: 2, boxShadow: `0 0 6px ${color}88` }}
        />
      </div>
    </div>
  )
}

// ─── REBOOT MODAL ────────────────────────────────────────────────────────
function RebootModal({ onConfirm, onCancel, loading }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.85, opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg-surface)', border: '1px solid var(--danger)',
          borderRadius: 20, padding: '32px 36px', maxWidth: 360, width: '90%',
          textAlign: 'center',
          boxShadow: '0 0 60px rgba(255,51,102,0.2)',
        }}
      >
        <motion.div
          animate={{ rotate: [0, -5, 5, -5, 0] }}
          transition={{ duration: 0.5, delay: 0.2 }}
          style={{ fontSize: 40, marginBottom: 16 }}
        >⚡</motion.div>
        <div style={{ fontSize: 13, fontFamily: 'var(--font-mono)', letterSpacing: '2px', color: 'var(--danger)', marginBottom: 8 }}>
          CONFERMA RIAVVIO
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 28, lineHeight: 1.6 }}>
          Il server verrà riavviato. Tutti i servizi saranno temporaneamente offline.
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={onCancel}
            style={{
              padding: '10px 24px', borderRadius: 10,
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-secondary)', cursor: 'pointer',
              fontSize: 12, fontFamily: 'var(--font-mono)', letterSpacing: '1px',
            }}
          >ANNULLA</motion.button>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={onConfirm}
            disabled={loading}
            style={{
              padding: '10px 24px', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg, var(--danger), #cc0033)',
              color: '#fff', cursor: 'pointer',
              fontSize: 12, fontFamily: 'var(--font-mono)', letterSpacing: '1px',
              opacity: loading ? 0.6 : 1,
            }}
          >{loading ? 'RIAVVIO…' : 'RIAVVIA ORA'}</motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────
export default function ServerHealthPage() {
  const { apiFetch } = useContext(AuthContext)
  const [data, setData] = useState(null)
  const [netSpeed, setNetSpeed] = useState({ rx: 0, tx: 0 })
  const [speedtest, setSpeedtest] = useState({ status: 'idle', cached: null })
  const [pingResult, setPingResult] = useState(null)
  const [rebootModal, setRebootModal] = useState(false)
  const [rebooting, setRebooting] = useState(false)
  const [rebootDone, setRebootDone] = useState(false)
  const [error, setError] = useState(null)
  const [jellyfinLogs, setJellyfinLogs] = useState([])
  const [lastUpdate, setLastUpdate] = useState(null)
  const speedtestPollRef = useRef(null)

  const loadJellyfin = useCallback(async () => {
    const r = await apiFetch('/server/jellyfin-logs')
    if (r?.ok) {
      const d = await r.json()
      setJellyfinLogs(d.lines || [])
    }
  }, [apiFetch])

  const loadHealth = useCallback(async () => {
    const r = await apiFetch('/server/health')
    if (r?.ok) {
      const d = await r.json()
      setData(d)
      setLastUpdate(new Date())
      setError(null)
    } else {
      setError('Impossibile caricare i dati del server')
    }
  }, [apiFetch])

  const loadNetSpeed = useCallback(async () => {
    const r = await apiFetch('/server/netspeed')
    if (r?.ok) setNetSpeed(await r.json())
  }, [apiFetch])

  const loadPing = useCallback(async () => {
    const r = await apiFetch('/server/ping')
    if (r?.ok) setPingResult(await r.json())
  }, [apiFetch])

  const checkSpeedtest = useCallback(async () => {
    const r = await apiFetch('/server/speedtest')
    if (r?.ok) {
      const d = await r.json()
      setSpeedtest(d)
      if (d.status === 'running') {
        speedtestPollRef.current = setTimeout(checkSpeedtest, 2000)
      }
    }
  }, [apiFetch])

  const startSpeedtest = async () => {
    setSpeedtest({ status: 'running', cached: speedtest.cached })
    const r = await apiFetch('/server/speedtest', { method: 'POST' })
    if (r?.ok) {
      speedtestPollRef.current = setTimeout(checkSpeedtest, 3000)
    }
  }

  useEffect(() => {
    loadHealth()
    loadPing()
    checkSpeedtest()
    loadJellyfin()
    const t1 = setInterval(loadHealth, 8000)
    const t4 = setInterval(loadJellyfin, 15000)
    const t2 = setInterval(loadNetSpeed, 1500)
    const t3 = setInterval(loadPing, 30000)
    return () => {
      clearInterval(t1); clearInterval(t2); clearInterval(t3)
      clearInterval(t4)
      if (speedtestPollRef.current) clearTimeout(speedtestPollRef.current)
    }
  }, [])

  const doReboot = async () => {
    setRebooting(true)
    await apiFetch('/server/reboot', { method: 'POST' })
    setRebootDone(true)
    setRebooting(false)
    setRebootModal(false)
  }

  const cpu = data?.cpu
  const ram = data?.ram
  const swap = data?.swap
  const disks = data?.disks || []
  const uptime = data?.uptime
  const os_ = data?.os
  const journal = data?.journal || []
  const st = speedtest.cached

  // Max speed ref for bar scaling
  const maxNetSpeed = Math.max(netSpeed.rx, netSpeed.tx, 1000000) * 1.2

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100, margin: '0 auto' }}>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4,0,0.2,1] }}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}
      >
        <div>
          <div style={{ fontSize: 9, color: 'var(--accent)', letterSpacing: '3px', fontFamily: 'var(--font-mono)', marginBottom: 8, opacity: 0.7 }}>
            DIAGNOSTICA
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '1px', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
            SERVER HEALTH
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
            {lastUpdate && (
              <span style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                AGG. {lastUpdate.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
            <motion.div
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 6px var(--success)' }}
            />
            <span style={{ fontSize: 10, color: 'var(--success)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>LIVE</span>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <motion.button
            whileHover={{ scale: 1.04, borderColor: 'var(--accent)' }}
            whileTap={{ scale: 0.96 }}
            onClick={loadHealth}
            style={{
              padding: '9px 18px', borderRadius: 10,
              border: '1px solid var(--border)', background: 'var(--bg-surface)',
              color: 'var(--text-secondary)', cursor: 'pointer',
              fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '1.5px',
              transition: 'border-color 0.2s',
            }}
          >↻ REFRESH</motion.button>

          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setRebootModal(true)}
            style={{
              padding: '9px 18px', borderRadius: 10,
              border: '1px solid rgba(255,51,102,0.3)', background: 'rgba(255,51,102,0.07)',
              color: 'var(--danger)', cursor: 'pointer',
              fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '1.5px',
            }}
          >⏻ RIAVVIA</motion.button>
        </div>
      </motion.div>

      {/* Reboot done banner */}
      <AnimatePresence>
        {rebootDone && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              background: 'rgba(255,51,102,0.1)', border: '1px solid var(--danger)',
              borderRadius: 12, padding: '12px 18px', marginBottom: 20,
              fontSize: 12, color: 'var(--danger)', fontFamily: 'var(--font-mono)',
              letterSpacing: '1px',
            }}
          >⚡ RIAVVIO AVVIATO — il server sarà offline per ~30s</motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div style={{ background: 'rgba(255,51,102,0.08)', border: '1px solid rgba(255,51,102,0.2)', borderRadius: 12, padding: '12px 18px', marginBottom: 20, fontSize: 12, color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>
          {error}
        </div>
      )}

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>

        {/* CPU Panel */}
        <Panel delay={0.05}>
          <SectionHeader icon="⚡" title="CPU" badge={cpu?.model?.split('@')[0]?.trim() || '—'} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, justifyContent: 'center', paddingTop: 8 }}>
            <CircleGauge
              value={cpu?.load ?? 0} max={100}
              color="var(--secondary)" size={100} label="LOAD"
            />
            <div style={{ flex: 1 }}>
              {[
                { label: 'CLOCK', value: cpu ? `${cpu.mhz} MHz` : '—', color: 'var(--accent)' },
                { label: 'CORES', value: cpu ? `${cpu.cores} core` : '—', color: 'var(--text-primary)' },
                { label: 'TEMP', value: cpu ? fmt.temp(cpu.temp) : '—', color: tempColor(cpu?.temp) },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>{row.label}</span>
                  <span style={{ fontSize: 12, color: row.color, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{row.value}</span>
                </div>
              ))}
              {/* Temp bar */}
              {cpu?.temp != null && (
                <div>
                  <div style={{ height: 3, background: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' }}>
                    <motion.div
                      animate={{ width: Math.min(100, (cpu.temp / 100) * 100) + '%' }}
                      transition={{ duration: 1 }}
                      style={{ height: '100%', background: tempColor(cpu.temp), borderRadius: 2 }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </Panel>

        {/* RAM Panel */}
        <Panel delay={0.1}>
          <SectionHeader icon="🧠" title="MEMORIA" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, justifyContent: 'center', paddingTop: 8 }}>
            <CircleGauge
              value={ram?.pct ?? 0} max={100}
              color="var(--accent)" size={100} label="RAM"
            />
            <div style={{ flex: 1 }}>
              {[
                { label: 'USATA', value: ram ? fmt.bytes(ram.used) : '—', color: 'var(--accent)' },
                { label: 'LIBERA', value: ram ? fmt.bytes(ram.avail) : '—', color: 'var(--success)' },
                { label: 'TOTALE', value: ram ? fmt.bytes(ram.total) : '—', color: 'var(--text-primary)' },
                { label: 'SWAP', value: swap ? `${fmt.bytes(swap.used)} / ${fmt.bytes(swap.total)}` : '—', color: swap?.pct > 50 ? 'var(--warning)' : 'var(--text-secondary)' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>{row.label}</span>
                  <span style={{ fontSize: 12, color: row.color, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        {/* Network real-time */}
        <Panel delay={0.15}>
          <SectionHeader icon="📡" title="RETE LIVE" badge="enp1s0f1" />
          <SpeedBar value={netSpeed.rx} max={maxNetSpeed} color="var(--accent)" label="↓ DOWNLOAD" />
          <SpeedBar value={netSpeed.tx} max={maxNetSpeed} color="var(--secondary)" label="↑ UPLOAD" />
          {pingResult && !pingResult.error && (
            <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                ['PING AVG', `${pingResult.avg.toFixed(1)} ms`, 'var(--accent)'],
                ['JITTER', `${pingResult.jitter.toFixed(1)} ms`, 'var(--warning)'],
                ['MIN', `${pingResult.min.toFixed(1)} ms`, 'var(--success)'],
                ['MAX', `${pingResult.max.toFixed(1)} ms`, 'var(--text-secondary)'],
              ].map(([l,v,c]) => (
                <div key={l} style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '8px 12px' }}>
                  <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', marginBottom: 3 }}>{l}</div>
                  <div style={{ fontSize: 13, color: c, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{v}</div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Speedtest */}
        <Panel delay={0.2}>
          <SectionHeader icon="🚀" title="SPEED TEST" badge={st ? new Date(st.ts).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}) : 'NON ESEGUITO'} />
          {st ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                ['↓ DOWN', fmt.mbps(st.download), 'var(--accent)'],
                ['↑ UP', fmt.mbps(st.upload), 'var(--secondary)'],
                ['PING', `${st.ping.toFixed(0)} ms`, 'var(--success)'],
                ['ISP', st.isp || '—', 'var(--text-secondary)'],
              ].map(([l,v,c]) => (
                <div key={l} style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '10px 12px' }}>
                  <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', marginBottom: 3 }}>{l}</div>
                  <div style={{ fontSize: 12, color: c, fontFamily: 'var(--font-mono)', fontWeight: 700, wordBreak: 'break-all' }}>{v}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '16px 0 20px', fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>
              Nessun test eseguito
            </div>
          )}
          <motion.button
            whileHover={{ scale: speedtest.status === 'running' ? 1 : 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={startSpeedtest}
            disabled={speedtest.status === 'running'}
            style={{
              width: '100%', padding: '11px',
              borderRadius: 10, border: '1px solid var(--border)',
              background: speedtest.status === 'running' ? 'rgba(0,212,255,0.08)' : 'var(--bg-elevated)',
              color: speedtest.status === 'running' ? 'var(--accent)' : 'var(--text-secondary)',
              cursor: speedtest.status === 'running' ? 'wait' : 'pointer',
              fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '2px',
              transition: 'all 0.2s',
            }}
          >
            {speedtest.status === 'running' ? (
              <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1, repeat: Infinity }}>
                ⟳ TEST IN CORSO (~20s)…
              </motion.span>
            ) : '▶ AVVIA SPEED TEST'}
          </motion.button>
        </Panel>

        {/* Dischi */}
        <Panel delay={0.25} style={{ gridColumn: disks.length > 4 ? 'span 2' : 'span 1' }}>
          <SectionHeader icon="💾" title="STORAGE" badge={`${disks.length} VOLUMI`} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {disks.length === 0 && <div style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>Nessun disco rilevato</div>}
            {disks.map((d, i) => (
              <motion.div
                key={d.device}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.06 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: 11, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{d.device}</span>
                    <span style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginLeft: 8 }}>{d.mount}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 11, color: diskColor(d.pct), fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{d.pct}%</span>
                    <span style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginLeft: 8 }}>{fmt.bytes(d.avail)} liberi</span>
                  </div>
                </div>
                <div style={{ height: 5, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: d.pct + '%' }}
                    transition={{ duration: 0.8, delay: 0.3 + i * 0.06, ease: [0.4,0,0.2,1] }}
                    style={{
                      height: '100%', borderRadius: 3,
                      background: d.pct >= 95 ? 'linear-gradient(90deg, var(--danger), #ff6680)' : d.pct >= 80 ? 'var(--warning)' : 'linear-gradient(90deg, var(--accent), var(--secondary))',
                      boxShadow: d.pct >= 95 ? '0 0 8px var(--danger)' : 'none',
                    }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </Panel>

        {/* OS + Uptime + Journal — stessa riga */}
        <Panel delay={0.3} style={{ gridColumn: '1 / -1' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
            {/* Colonna sinistra: OS */}
            <div>
              <SectionHeader icon="🖥" title="SISTEMA" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  ['OS', os_?.pretty || '—', 'var(--text-primary)'],
                  ['KERNEL', os_?.kernel || '—', 'var(--accent)'],
                  ['UPTIME', uptime ? `${uptime.days}g ${uptime.hours}h ${uptime.mins}m` : '—', 'var(--success)'],
                  ['HOST', 'pioserver', 'var(--text-secondary)'],
                ].map(([l,v,c]) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <span style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>{l}</span>
                    <span style={{ fontSize: 11, color: c, fontFamily: 'var(--font-mono)', fontWeight: 600, textAlign: 'right', maxWidth: '65%', wordBreak: 'break-word' }}>{v}</span>
                  </div>
                ))}
                {uptime && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {Array.from({ length: Math.min(uptime.days, 45) }).map((_, i) => (
                        <motion.div key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
                          transition={{ delay: 0.4 + i * 0.015 }}
                          style={{ flex: 1, height: 18, background: 'var(--success)', borderRadius: 2, opacity: 0.5 + (i / 45) * 0.5, originY: 1 }}
                        />
                      ))}
                    </div>
                    <div style={{ fontSize: 8, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: 4, letterSpacing: '1px' }}>
                      {uptime.days} GIORNI DI UPTIME
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Colonna destra: Log di sistema */}
            <div>
              <SectionHeader icon="📋" title="LOG DI SISTEMA" badge={`ULTIMI ${journal.length}`} />
              {journal.length === 0 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0' }}
                >
                  <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }} style={{ fontSize: 16 }}>✅</motion.span>
                  <span style={{ fontSize: 11, color: 'var(--success)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>SISTEMA IN SALUTE</span>
                </motion.div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 260, overflowY: 'auto' }}>
                  {journal.map((entry, i) => {
                    const e = typeof entry === 'string' ? { line: entry, level: 'INF' } : entry
                    const levelColor = e.level === 'ERR' ? 'var(--danger)' : e.level === 'WRN' ? 'var(--warning)' : e.level === 'DBG' ? 'var(--text-dim)' : 'var(--accent)'
                    return (
                      <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 + i * 0.03 }}
                        style={{ padding: '6px 10px', borderRadius: 7, background: 'var(--bg-elevated)', border: `1px solid ${e.level === 'ERR' ? 'rgba(255,51,102,0.15)' : e.level === 'WRN' ? 'rgba(255,184,0,0.12)' : 'var(--border-subtle)'}`, fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all', lineHeight: 1.5, display: 'flex', gap: 8, alignItems: 'flex-start' }}
                      >
                        <span style={{ color: levelColor, flexShrink: 0, fontWeight: 700, minWidth: 28 }}>{e.level}</span>
                        <span>{e.line}</span>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </Panel>

        {/* Log Jellyfin */}
        <Panel delay={0.4} style={{ gridColumn: '1 / -1' }}>
          <SectionHeader icon="🎬" title="LOG JELLYFIN" badge="ULTIMI 20 EVENTI" />
          {jellyfinLogs.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', padding: '10px 0' }}
            >Nessun log disponibile</motion.div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {jellyfinLogs.map((entry, i) => {
                const levelColor = entry.level === 'ERR' ? 'var(--danger)' : entry.level === 'WRN' ? 'var(--warning)' : entry.level === 'DBG' ? 'var(--text-dim)' : 'var(--accent)'
                return (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.45 + i * 0.03 }}
                    style={{ padding: '6px 12px', borderRadius: 7, background: 'var(--bg-elevated)', border: `1px solid ${entry.level === 'ERR' ? 'rgba(255,51,102,0.15)' : entry.level === 'WRN' ? 'rgba(255,184,0,0.12)' : 'var(--border-subtle)'}`, fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', lineHeight: 1.5, wordBreak: 'break-all', display: 'flex', gap: 8, alignItems: 'flex-start' }}
                  >
                    <span style={{ color: levelColor, flexShrink: 0, fontWeight: 700, minWidth: 28 }}>{entry.level}</span>
                    <span>{entry.line.replace(/^\[\d{2}:\d{2}:\d{2}\]\s*\[\w+\]\s*/, '')}</span>
                  </motion.div>
                )
              })}
            </div>
          )}
        </Panel>
      </div>

      {/* Reboot modal */}
      <AnimatePresence>
        {rebootModal && (
          <RebootModal
            onConfirm={doReboot}
            onCancel={() => setRebootModal(false)}
            loading={rebooting}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
