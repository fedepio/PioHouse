import React, { useContext, useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'motion/react'
import { AuthContext } from '../App'

const tiles = [
  {
    path: '/pc', label: 'PC CONTROL', desc: 'Wake · Shutdown · Monitor',
    color: '#7C3AED', tag: 'SYS',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`
  },
  {
    path: '/shopping', label: 'SHOPPING', desc: 'Lista della spesa',
    color: '#00FF88', tag: 'LIST',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>`
  },
  {
    path: '/stream', label: 'STREAM', desc: 'IP Camera live',
    color: '#00D4FF', tag: 'CAM',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`
  },
  {
    path: '/server', label: 'SERVER HEALTH', desc: 'CPU · RAM · Disco · Rete',
    color: '#00D4FF', tag: 'SRV',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>`
  },
  {
    path: '/files', label: 'FILES', desc: 'Filebrowser NAS',
    color: '#FFB800', tag: 'NAS',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>`
  },
]

const weatherCodes = {
  113:{icon:'☀️',label:'Soleggiato'},116:{icon:'⛅',label:'Parz. nuvoloso'},
  119:{icon:'☁️',label:'Nuvoloso'},122:{icon:'☁️',label:'Coperto'},
  143:{icon:'🌫️',label:'Nebbia'},176:{icon:'🌦️',label:'Pioggia locale'},
  185:{icon:'🌧️',label:'Pioggia'},200:{icon:'⛈️',label:'Temporale'},
  227:{icon:'🌨️',label:'Neve'},230:{icon:'❄️',label:'Bufera'},
  263:{icon:'🌦️',label:'Pioggerella'},266:{icon:'🌧️',label:'Pioggia leggera'},
  293:{icon:'🌧️',label:'Pioggia leggera'},296:{icon:'🌧️',label:'Pioggia'},
  305:{icon:'🌧️',label:'Pioggia intensa'},320:{icon:'🌨️',label:'Neve leggera'},
  386:{icon:'⛈️',label:'Temporale'},395:{icon:'⛈️',label:'Temporale+neve'},
}
const getWIcon = c => weatherCodes[c] || {icon:'🌡️',label:'Meteo'}

// Tile con effetto parallax 3D al mouse
function Tile({ tile, index }) {
  const navigate = useNavigate()
  const ref = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotateX = useTransform(y, [-0.5, 0.5], [6, -6])
  const rotateY = useTransform(x, [-0.5, 0.5], [-6, 6])

  const handleMouseMove = e => {
    const rect = ref.current.getBoundingClientRect()
    x.set((e.clientX - rect.left) / rect.width - 0.5)
    y.set((e.clientY - rect.top) / rect.height - 0.5)
  }
  const handleMouseLeave = () => { x.set(0); y.set(0) }

  const handleClick = () => {
    if (tile.external) window.open(tile.external, '_blank')
    else navigate(tile.path)
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.07, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      style={{ perspective: 800 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        onClick={handleClick}
        whileTap={{ scale: 0.97 }}
        whileHover={{
          scale: 1.03,
          borderColor: tile.color + '55',
          boxShadow: `0 8px 32px ${tile.color}18, 0 0 0 1px ${tile.color}22`,
        }}
        style={{
          rotateX, rotateY,
          transformStyle: 'preserve-3d',
          cursor: 'pointer',
          position: 'relative',
          background: 'var(--bg-surface)',
          border: `1px solid ${tile.color}22`,
          borderRadius: 16,
          padding: '20px 22px',
          overflow: 'hidden',
          boxShadow: `0 4px 24px rgba(0,0,0,0.3)`,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {/* Top accent line */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 2,
          background: `linear-gradient(90deg, ${tile.color}, transparent)`,
          borderRadius: '16px 16px 0 0',
        }} />

        {/* Tag badge */}
        <div style={{
          position: 'absolute', top: 14, right: 14,
          fontSize: 9, fontFamily: 'var(--font-mono)', letterSpacing: '1.5px',
          color: tile.color, opacity: 0.6,
          background: tile.color + '15',
          border: `1px solid ${tile.color}30`,
          padding: '2px 7px', borderRadius: 4,
        }}>{tile.tag}</div>

        {/* Glow blob */}
        <div style={{
          position: 'absolute', bottom: -20, right: -20,
          width: 100, height: 100, borderRadius: '50%',
          background: `radial-gradient(circle, ${tile.color}18, transparent)`,
          pointerEvents: 'none', filter: 'blur(8px)',
        }} />

        {/* Icon */}
        <div style={{
          width: 42, height: 42, borderRadius: 12, marginBottom: 16,
          background: tile.color + '18',
          border: `1px solid ${tile.color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ width: 20, height: 20, color: tile.color, display: 'block' }}
            dangerouslySetInnerHTML={{ __html: tile.icon }} />
        </div>

        <div style={{
          fontSize: 13, fontWeight: 700, letterSpacing: '1.5px',
          color: 'var(--text-primary)', marginBottom: 5,
          fontFamily: 'var(--font-mono)',
        }}>{tile.label}</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {tile.desc}
        </div>

        {/* Arrow */}
        <motion.div
          style={{
            position: 'absolute', bottom: 16, right: 16,
            color: tile.color, opacity: 0, fontSize: 14,
          }}
          whileHover={{ opacity: 1, x: 3 }}
        >→</motion.div>
      </motion.div>
    </motion.div>
  )
}

// ─── PioFlix Widget (mini, cliccabile) ───────────────────────
// ─── AnimatedClock ──────────────────────────────────────────
function AnimatedClock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const pad = n => String(n).padStart(2, '0')
  const parts = [pad(time.getHours()), ':', pad(time.getMinutes()), ':', pad(time.getSeconds())]
  return (
    <div style={{ textAlign: 'right' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 1, justifyContent: 'flex-end' }}>
        {parts.map((p, i) => (
          <motion.span
            key={i + p}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            style={{
              fontSize: p === ':' ? 22 : 28,
              fontWeight: p === ':' ? 300 : 200,
              fontFamily: 'var(--font-mono)',
              color: p === ':' ? 'var(--accent)' : 'var(--text-primary)',
              opacity: p === ':' ? 0.5 : 1,
              lineHeight: 1,
            }}
          >{p}</motion.span>
        ))}
      </div>
      <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', letterSpacing: '2px', marginTop: 4 }}>
        {time.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()}
      </div>
    </div>
  )
}

// ─── WeatherCard ─────────────────────────────────────────────

function WeatherCard() {
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('https://wttr.in/Lacedonia?format=j1')
      .then(r => r.json())
      .then(data => {
        const cur = data.current_condition[0]
        const today = data.weather[0]
        setWeather({
          temp: cur.temp_C, feelsLike: cur.FeelsLikeC,
          humidity: cur.humidity, wind: cur.windspeedKmph,
          windDir: cur.winddir16Point, code: parseInt(cur.weatherCode),
          desc: cur.weatherDesc[0].value,
          maxTemp: today.maxtempC, minTemp: today.mintempC,
          hourly: today.hourly.slice(0,4).map(h => ({
            time: h.time === '0' ? '00:00' : h.time.padStart(4,'0').slice(0,2)+':00',
            temp: h.tempC, code: parseInt(h.weatherCode),
          }))
        })
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const { icon, label } = weather ? getWIcon(weather.code) : { icon:'🌡️', label:'' }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05, duration: 0.5, ease: [0.4,0,0.2,1] }}
      style={{
        position: 'relative', overflow: 'hidden',
        background: 'var(--bg-surface)',
        border: '1px solid rgba(0,212,255,0.15)',
        borderRadius: 20, padding: '28px 32px', marginBottom: 20,
        boxShadow: '0 0 40px rgba(0,212,255,0.04)',
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, var(--accent), transparent 60%)' }} />
      <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,212,255,0.06), transparent)', pointerEvents: 'none' }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', letterSpacing: '2px', color: 'var(--accent)', opacity: 0.7, background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', padding: '2px 8px', borderRadius: 4 }}>METEO</div>
        <div style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>LACEDONIA, AV</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ fontSize: 56, lineHeight: 1 }}>{loading ? '…' : icon}</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <motion.span key={weather?.temp} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                style={{ fontSize: 56, fontWeight: 100, color: 'var(--text-primary)', lineHeight: 1, fontFamily: 'var(--font-mono)' }}>
                {loading ? '--' : weather?.temp}
              </motion.span>
              <span style={{ fontSize: 22, color: 'var(--accent)', fontWeight: 300 }}>°C</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{loading ? 'Caricamento…' : label}</div>
          </div>
        </div>
        {weather && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px', minWidth: 200 }}>
            {[
              ['PERCEPITA', `${weather.feelsLike}°C`],
              ['UMIDITÀ', `${weather.humidity}%`],
              ['VENTO', `${weather.wind} km/h`],
              ['MIN / MAX', `${weather.minTemp}° / ${weather.maxTemp}°`],
            ].map(([k, v]) => (
              <div key={k}>
                <div style={{ fontSize: 9, color: 'var(--text-dim)', letterSpacing: '1px', fontFamily: 'var(--font-mono)', marginBottom: 2 }}>{k}</div>
                <div style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {weather?.hourly && (
        <div style={{ display: 'flex', gap: 8, marginTop: 20, borderTop: '1px solid var(--border-subtle)', paddingTop: 18 }}>
          {weather.hourly.map((h, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }}
              style={{ flex: 1, textAlign: 'center', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: '10px 6px' }}>
              <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>{h.time}</div>
              <div style={{ fontSize: 18, marginBottom: 4 }}>{getWIcon(h.code).icon}</div>
              <div style={{ fontSize: 13, color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontWeight: 500 }}>{h.temp}°</div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  )
}


function PioFlixWidget() {
  const { apiFetch } = useContext(AuthContext)
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [jellyOpen, setJellyOpen] = useState(false)
  const [jellyItemId, setJellyItemId] = useState(null)
  const [jellyHome, setJellyHome] = useState(false)
  useEffect(() => {
    apiFetch('/jellyfin/latest')
      .then(r => r?.json())
      .then(data => { setItems(Array.isArray(data) ? data.slice(0, 8) : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [apiFetch])

  const openItem = (item) => {
    setJellyItemId(item.Id)
    setJellyOpen(true)
  }

  const imgUrl = (id, type, tag) => tag ? `/jellyfin/img/${id}/${type}?tag=${tag}` : null

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.5, ease: [0.4,0,0.2,1] }}
        style={{
          position: 'relative', overflow: 'hidden',
          background: 'var(--bg-surface)',
          border: '1px solid rgba(255,107,53,0.2)',
          borderRadius: 20, padding: '18px 24px', marginBottom: 20,
          boxShadow: '0 0 40px rgba(255,107,53,0.03)',
          cursor: 'pointer',
        }}
        whileHover={{ borderColor: 'rgba(255,107,53,0.4)', boxShadow: '0 0 40px rgba(255,107,53,0.08)' }}
        onClick={() => navigate('/jellyfin')}
      >
        {/* Top accent */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, #FF6B35, transparent 60%)' }} />
        {/* Corner glow */}
        <div style={{ position: 'absolute', top: -40, right: -40, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,107,53,0.05), transparent)', pointerEvents: 'none' }} />

        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ fontSize: 9, fontFamily: 'var(--font-mono)', letterSpacing: '2px', color: '#FF6B35', background: 'rgba(255,107,53,0.1)', border: '1px solid rgba(255,107,53,0.25)', padding: '2px 8px', borderRadius: 4 }}>PIOFLIX</div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>AGGIUNTI DI RECENTE</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <motion.button
              whileHover={{ scale: 1.05, background: 'rgba(255,107,53,0.15)', color: '#FF6B35' }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => { e.stopPropagation(); setJellyHome(true) }}
              style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,107,53,0.08)', border: '1px solid rgba(255,107,53,0.25)', borderRadius: 8, padding: '4px 10px', cursor: 'pointer', color: 'rgba(255,107,53,0.8)', fontFamily: 'var(--font-mono)', fontSize: 10, transition: 'all 0.15s' }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5,3 19,12 5,21"/></svg>
              Apri PioFlix
            </motion.button>
            <motion.div whileHover={{ x: 3 }} style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              vedi tutto
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9,18 15,12 9,6"/></svg>
            </motion.div>
          </div>
        </div>

        {/* Cover strip */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'hidden' }}>
          {loading ? (
            [...Array(6)].map((_, i) => (
              <motion.div key={i} animate={{ opacity: [0.3, 0.6, 0.3] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.1 }}
                style={{ width: 52, height: 78, borderRadius: 8, background: 'var(--bg-elevated)', flexShrink: 0 }} />
            ))
          ) : items.map((item, i) => {
            const isEp = item.Type === 'Episode'
            const tag = isEp ? (item.ImageTags?.Primary || item.SeriesPrimaryImageTag) : item.ImageTags?.Primary
            const id = isEp && !item.ImageTags?.Primary ? item.SeriesId : item.Id
            const cover = imgUrl(id, 'Primary', tag)
            const pct = item.UserData?.PlaybackPositionTicks && item.RunTimeTicks
              ? Math.min(100, Math.round((item.UserData.PlaybackPositionTicks / item.RunTimeTicks) * 100)) : 0

            return (
              <motion.div
                key={item.Id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ scale: 1.08, zIndex: 10 }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => { e.stopPropagation(); openItem(item) }}
                style={{ width: 52, flexShrink: 0, cursor: 'pointer', position: 'relative' }}
              >
                <div style={{ width: 52, height: 78, borderRadius: 8, overflow: 'hidden', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                  {cover ? (
                    <img src={cover} alt={item.Name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onError={e => e.target.style.display='none'} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🎬</div>
                  )}
                </div>
                {/* Progress bar sotto cover */}
                {pct > 0 && pct < 100 && (
                  <div style={{ height: 2, background: 'rgba(255,255,255,0.1)', borderRadius: 1, marginTop: 2, overflow: 'hidden' }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: i * 0.05 + 0.3 }}
                      style={{ height: '100%', background: '#FF6B35', borderRadius: 1 }} />
                  </div>
                )}
                {/* Played badge */}
                {item.UserData?.Played && (
                  <div style={{ position: 'absolute', top: 3, right: 3, width: 14, height: 14, borderRadius: '50%', background: 'rgba(0,212,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#000', fontWeight: 700 }}>✓</div>
                )}
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {/* Jellyfin iframe modal — item specifico */}
      <AnimatePresence>
        {jellyOpen && jellyItemId && (
          <JellyfinIframeModal
            itemId={jellyItemId}
            onClose={() => { setJellyOpen(false); setJellyItemId(null) }}
          />
        )}
      </AnimatePresence>

      {/* Jellyfin iframe modal — home PioFlix */}
      <AnimatePresence>
        {jellyHome && (
          <JellyfinIframeModal
            onClose={() => setJellyHome(false)}
          />
        )}
      </AnimatePresence>
    </>
  )
}

// ─── Modale iframe Jellyfin ──────────────────────────────────
function JellyfinIframeModal({ itemId, onClose }) {
  const [loaded, setLoaded] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const JELLY_BASE = 'https://pioflix.win'
  const src = itemId
    ? `${JELLY_BASE}/web/#/details?id=${itemId}&serverId=16c530c888f04e33beeaaabb548f3798`
    : `${JELLY_BASE}/web/`

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 500, background: '#050509', display: 'flex', flexDirection: 'column' }}
    >
      {/* Barra superiore */}
      <motion.div
        initial={{ y: -48 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        style={{ height: 48, flexShrink: 0, background: 'rgba(5,5,10,0.97)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,107,53,0.18)', display: 'flex', alignItems: 'center', padding: '0 16px', gap: 10, zIndex: 10 }}
      >
        {/* Dot + titolo */}
        <motion.div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, rgba(255,107,53,0.2), rgba(124,58,237,0.15))', border: '1px solid rgba(255,107,53,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
          🎬
        </motion.div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>PIOFLIX</div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{JELLY_BASE}</div>
        </div>
        {/* Status */}
        <motion.div
          animate={!loaded ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
          transition={!loaded ? { duration: 1.2, repeat: Infinity } : {}}
          style={{ padding: '4px 10px', borderRadius: 20, background: loaded ? 'rgba(0,255,136,0.08)' : 'rgba(255,107,53,0.08)', border: `1px solid ${loaded ? 'rgba(0,255,136,0.25)' : 'rgba(255,107,53,0.25)'}`, fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 700, color: loaded ? '#00ff88' : '#FF6B35', flexShrink: 0 }}
        >
          {loaded ? 'CONNESSO' : 'CARICAMENTO'}
        </motion.div>
        {/* Actions */}
        <div style={{ display: 'flex', gap: 6 }}>
          <IframeActionBtn title="Apri in nuova tab" onClick={() => window.open(src, '_blank')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><path d="M18,13v6a2,2,0,0,1-2,2H5a2,2,0,0,1-2-2V8a2,2,0,0,1,2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </IframeActionBtn>
          <IframeActionBtn title={fullscreen ? 'Riduci' : 'Espandi'} onClick={() => setFullscreen(f => !f)} accent>
            {fullscreen
              ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><polyline points="8,3 3,3 3,8"/><polyline points="21,8 21,3 16,3"/><polyline points="3,16 3,21 8,21"/><polyline points="16,21 21,21 21,16"/></svg>
              : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><polyline points="15,3 21,3 21,9"/><polyline points="9,21 3,21 3,15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            }
          </IframeActionBtn>
          <IframeActionBtn title="Chiudi" onClick={onClose} danger>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </IframeActionBtn>
        </div>
      </motion.div>

      {/* Iframe */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <AnimatePresence>
          {!loaded && (
            <motion.div initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
              style={{ position: 'absolute', inset: 0, zIndex: 5, background: '#050509', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
              <div style={{ position: 'relative', width: 56, height: 56 }}>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                  style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid transparent', borderTopColor: '#FF6B35', borderRightColor: 'rgba(255,107,53,0.3)' }} />
                <motion.div animate={{ rotate: -360 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                  style={{ position: 'absolute', inset: 8, borderRadius: '50%', border: '2px solid transparent', borderTopColor: '#7C3AED', borderLeftColor: 'rgba(124,58,237,0.3)' }} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🎬</div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '2px' }}>APERTURA PIOFLIX...</div>
              <div style={{ width: 200, height: 2, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                <motion.div animate={{ x: ['-100%', '100%'] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ height: '100%', width: '60%', background: 'linear-gradient(90deg, transparent, #FF6B35, transparent)', borderRadius: 2 }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <iframe
          src={src}
          onLoad={() => setLoaded(true)}
          style={{ width: '100%', height: '100%', border: 'none', display: 'block', opacity: loaded ? 1 : 0, transition: 'opacity 0.3s' }}
          title="PioFlix Player"
          allow="autoplay; fullscreen; picture-in-picture"
        />
      </div>

      {/* Barra inferiore */}
      <motion.div
        initial={{ y: 40 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        style={{ height: 40, flexShrink: 0, background: 'rgba(5,5,10,0.97)', backdropFilter: 'blur(20px)', borderTop: '1px solid rgba(255,107,53,0.12)', display: 'flex', alignItems: 'center', padding: '0 16px', gap: 8 }}
      >
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: loaded ? '#00ff88' : '#FF6B35', boxShadow: `0 0 6px ${loaded ? '#00ff88' : '#FF6B35'}` }} />
        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flex: 1 }}>
          {loaded ? 'Jellyfin · ' + src.slice(0, 60) + (src.length > 60 ? '…' : '') : 'Connessione in corso...'}
        </span>
        <motion.button
          whileHover={{ color: '#FF6B35', scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => window.open(src, '_blank')}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="12" height="12"><path d="M18,13v6a2,2,0,0,1-2,2H5a2,2,0,0,1-2-2V8a2,2,0,0,1,2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          apri pioflix.win
        </motion.button>
      </motion.div>
    </motion.div>
  )
}

function IframeActionBtn({ onClick, title, children, accent, danger }) {
  const bg = accent ? 'rgba(0,212,255,0.08)' : danger ? 'rgba(255,51,102,0.08)' : 'transparent'
  const border = accent ? '1px solid rgba(0,212,255,0.3)' : danger ? '1px solid rgba(255,51,102,0.3)' : '1px solid var(--border)'
  const color = accent ? '#00D4FF' : danger ? '#ff3366' : 'var(--text-secondary)'
  return (
    <motion.button title={title}
      whileHover={{ scale: 1.1, opacity: 0.85 }} whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={onClick}
      style={{ width: 32, height: 32, borderRadius: 8, border, background: bg, color, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </motion.button>
  )
}



export default function DashboardPage() {
  const { apiFetch, username } = useContext(AuthContext)
  const [serverStatus, setServerStatus] = useState('checking')
  const hour = new Date().getHours()
  const greeting = hour < 6 ? 'BUONANOTTE' : hour < 12 ? 'BUONGIORNO' : hour < 18 ? 'BUON POMERIGGIO' : 'BUONASERA'

  useEffect(() => {
    apiFetch('/api/health')
      .then(r => setServerStatus(r?.ok ? 'online' : 'offline'))
      .catch(() => setServerStatus('offline'))
  }, [])

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1020, margin: '0 auto' }}>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4,0,0.2,1] }}
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}
      >
        <div>
          <div style={{ fontSize: 10, color: 'var(--accent)', letterSpacing: '3px', fontFamily: 'var(--font-mono)', marginBottom: 6, opacity: 0.7 }}>
            {greeting}
          </div>
          <h1 style={{
            fontSize: 36, fontWeight: 700, letterSpacing: '-0.5px',
            background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--accent) 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            fontFamily: 'var(--font-display)', lineHeight: 1,
          }}>{username?.toUpperCase()}</h1>

          {/* Server status */}
          <motion.div
            style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          >
            <motion.div
              style={{
                width: 6, height: 6, borderRadius: '50%',
                background: serverStatus === 'online' ? 'var(--success)' : serverStatus === 'checking' ? 'var(--warning)' : 'var(--danger)',
                boxShadow: serverStatus === 'online' ? '0 0 8px var(--success)' : 'none',
              }}
              animate={serverStatus === 'online' ? { opacity: [1, 0.4, 1], scale: [1, 1.2, 1] } : {}}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
              PIOBASE · {serverStatus === 'checking' ? 'CONNECTING…' : serverStatus === 'online' ? 'ONLINE' : 'OFFLINE'}
            </span>
          </motion.div>
        </div>

        <AnimatedClock />
      </motion.div>

      {/* PioFlix widget */}
      <PioFlixWidget />

      {/* Meteo */}
      <WeatherCard />

      {/* Section label */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
        style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}
      >
        <div style={{ fontSize: 9, color: 'var(--text-dim)', letterSpacing: '3px', fontFamily: 'var(--font-mono)' }}>
          MODULI SISTEMA
        </div>
        <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
      </motion.div>

      {/* Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 12 }}>
        {tiles.map((tile, i) => <Tile key={tile.label} tile={tile} index={i} />)}
      </div>
    </div>
  )
}
