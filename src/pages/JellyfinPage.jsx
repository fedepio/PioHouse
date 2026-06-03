import React, { useState, useEffect, useContext, useRef, useCallback } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'motion/react'
import { AuthContext } from '../App'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const fmtDuration = (ticks) => {
  if (!ticks) return null
  const secs = Math.floor(ticks / 10000000)
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}
const fmtProgress = (pos, total) => {
  if (!total || !pos) return 0
  return Math.min(100, Math.round((pos / total) * 100))
}
const imgUrl = (itemId, imgType, tag) =>
  tag ? `/jellyfin/img/${itemId}/${imgType}?tag=${tag}` : null

const ACCENT = '#00D4FF'
const SECONDARY = '#7C3AED'

// ─────────────────────────────────────────────
// MediaCard — con 3D tilt + progress bar
// ─────────────────────────────────────────────
function MediaCard({ item, index, onClick }) {
  const cardRef = useRef(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotX = useTransform(my, [-0.5, 0.5], [8, -8])
  const rotY = useTransform(mx, [-0.5, 0.5], [-8, 8])

  const handleMouseMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    mx.set((e.clientX - rect.left) / rect.width - 0.5)
    my.set((e.clientY - rect.top) / rect.height - 0.5)
  }
  const handleMouseLeave = () => { mx.set(0); my.set(0) }

  const isEpisode = item.Type === 'Episode'
  const imgTag = isEpisode
    ? (item.ImageTags?.Primary || item.SeriesPrimaryImageTag)
    : item.ImageTags?.Primary
  const imgId = isEpisode && !item.ImageTags?.Primary ? item.SeriesId : item.Id
  const cover = imgUrl(imgId, 'Primary', imgTag)
  const pct = fmtProgress(item.UserData?.PlaybackPositionTicks, item.RunTimeTicks)
  const played = item.UserData?.Played

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, delay: index * 0.04, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ scale: 1.04, zIndex: 10 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onClick?.(item)}
      style={{
        rotateX: rotX, rotateY: rotY,
        transformStyle: 'preserve-3d', perspective: 600,
        cursor: 'pointer', borderRadius: 12, overflow: 'hidden',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
        position: 'relative',
        userSelect: 'none',
      }}
    >
      {/* Cover */}
      <div style={{ aspectRatio: '2/3', background: 'var(--bg-surface)', position: 'relative', overflow: 'hidden' }}>
        {cover ? (
          <motion.img
            src={cover}
            alt={item.Name}
            initial={{ scale: 1.05, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            onError={e => { e.target.style.display = 'none' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
              <polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/>
            </svg>
          </div>
        )}

        {/* Played badge */}
        {played && (
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            style={{
              position: 'absolute', top: 8, right: 8,
              background: 'rgba(0,212,255,0.9)', color: '#000',
              borderRadius: 6, padding: '2px 6px', fontSize: 10,
              fontFamily: 'var(--font-mono)', fontWeight: 700,
            }}
          >✓ VISTO</motion.div>
        )}

        {/* Type badge */}
        <div style={{
          position: 'absolute', top: 8, left: 8,
          background: isEpisode ? 'rgba(124,58,237,0.85)' : 'rgba(0,212,255,0.15)',
          border: isEpisode ? '1px solid rgba(124,58,237,0.6)' : '1px solid rgba(0,212,255,0.3)',
          color: isEpisode ? '#e0ccff' : ACCENT,
          borderRadius: 6, padding: '2px 7px', fontSize: 10,
          fontFamily: 'var(--font-mono)', fontWeight: 700, backdropFilter: 'blur(8px)',
        }}>
          {isEpisode ? 'EP' : 'FILM'}
        </div>

        {/* Duration */}
        {item.RunTimeTicks && (
          <div style={{
            position: 'absolute', bottom: 8, right: 8,
            background: 'rgba(0,0,0,0.7)', color: 'var(--text-secondary)',
            borderRadius: 6, padding: '2px 7px', fontSize: 10,
            fontFamily: 'var(--font-mono)', backdropFilter: 'blur(8px)',
          }}>
            {fmtDuration(item.RunTimeTicks)}
          </div>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: '10px 12px 12px' }}>
        <div style={{
          fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
          fontFamily: 'var(--font-display)',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          marginBottom: 2,
        }}>
          {isEpisode ? item.SeriesName : item.Name}
        </div>
        {isEpisode && (
          <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginBottom: 4 }}>
            S{String(item.ParentIndexNumber).padStart(2,'0')}E{String(item.IndexNumber).padStart(2,'0')} — {item.Name}
          </div>
        )}

        {/* Progress bar */}
        {pct > 0 && pct < 100 && (
          <div style={{ marginTop: 6 }}>
            <div style={{ height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, delay: index * 0.04 + 0.2, ease: 'easeOut' }}
                style={{ height: '100%', background: `linear-gradient(90deg, ${ACCENT}, ${SECONDARY})`, borderRadius: 2 }}
              />
            </div>
            <div style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
              {pct}% completato
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

// ─────────────────────────────────────────────
// SessionCard — remote control per sessione attiva
// ─────────────────────────────────────────────
function SessionCard({ session, onCommand, index }) {
  const np = session.NowPlayingItem
  const isPlaying = session.PlayState?.IsPaused === false
  const isPaused = session.PlayState?.IsPaused === true
  const positionTicks = session.PlayState?.PositionTicks || 0
  const totalTicks = np?.RunTimeTicks || 0
  const pct = fmtProgress(positionTicks, totalTicks)
  const cover = np?.ImageTags?.Primary
    ? imgUrl(np.Id, 'Primary', np.ImageTags.Primary)
    : np?.BackdropImageTags?.[0]
      ? imgUrl(np.Id, 'Backdrop', np.BackdropImageTags[0])
      : null

  const idle = !np

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.07 }}
      style={{
        background: 'var(--bg-elevated)',
        border: idle ? '1px solid var(--border)' : `1px solid rgba(0,212,255,0.25)`,
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: idle ? 'none' : '0 0 24px rgba(0,212,255,0.06)',
      }}
    >
      {/* Header session */}
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--border-subtle)' }}>
        <motion.div
          animate={isPlaying ? { scale: [1, 1.15, 1] } : {}}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{
            width: 36, height: 36, borderRadius: '50%',
            background: idle ? 'var(--bg-surface)' : `linear-gradient(135deg, ${ACCENT}, ${SECONDARY})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 700, color: '#fff',
            fontFamily: 'var(--font-mono)',
            boxShadow: isPlaying ? `0 0 12px rgba(0,212,255,0.4)` : 'none',
          }}
        >
          {session.UserName?.[0]?.toUpperCase() || '?'}
        </motion.div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            {session.UserName || 'Unknown'}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {session.Client || '—'} · {session.DeviceName || '—'}
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          <motion.div
            animate={isPlaying ? { opacity: [1, 0.3, 1] } : { opacity: 0.3 }}
            transition={isPlaying ? { duration: 1.5, repeat: Infinity } : {}}
            style={{
              width: 8, height: 8, borderRadius: '50%',
              background: isPlaying ? '#00ff88' : idle ? 'var(--text-muted)' : ACCENT,
            }}
          />
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {isPlaying ? 'LIVE' : isPaused ? 'PAUSA' : 'IDLE'}
          </span>
        </div>
      </div>

      {/* Now playing */}
      {np ? (
        <div style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
            {cover && (
              <img src={cover} alt={np.Name}
                style={{ width: 72, height: 108, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                onError={e => e.target.style.display = 'none'}
              />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, color: ACCENT, fontFamily: 'var(--font-mono)', marginBottom: 2 }}>
                ORA IN RIPRODUZIONE
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', marginBottom: 4, wordBreak: 'break-word' }}>
                {np.SeriesName || np.Name}
              </div>
              {np.Type === 'Episode' && (
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                  S{String(np.ParentIndexNumber || 0).padStart(2,'0')}E{String(np.IndexNumber || 0).padStart(2,'0')} — {np.Name}
                </div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 4 }}>
                {fmtDuration(positionTicks)} / {fmtDuration(totalTicks)}
              </div>
            </div>
          </div>

          {/* Progress seekbar */}
          {totalTicks > 0 && (
            <div style={{ marginBottom: 16 }}>
              <SeekBar
                pct={pct}
                onSeek={(newPct) => {
                  const ticks = Math.floor((newPct / 100) * totalTicks)
                  onCommand(session.Id, 'Seek', { seekPositionTicks: ticks })
                }}
              />
            </div>
          )}

          {/* Controls */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <CtrlBtn icon="vol-" title="Volume -" onClick={() => onCommand(session.Id, 'VolumeDown')} />
            <CtrlBtn icon="mute" title="Mute" onClick={() => onCommand(session.Id, 'Mute')} />
            <CtrlBtn icon={isPaused || !isPlaying ? 'play' : 'pause'} title={isPaused ? 'Riprendi' : 'Pausa'} large
              onClick={() => onCommand(session.Id, isPaused ? 'Unpause' : 'Pause')} accent />
            <CtrlBtn icon="stop" title="Stop" onClick={() => onCommand(session.Id, 'Stop')} />
            <CtrlBtn icon="vol+" title="Volume +" onClick={() => onCommand(session.Id, 'VolumeUp')} />
          </div>
        </div>
      ) : (
        <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
          Nessuna riproduzione attiva
        </div>
      )}
    </motion.div>
  )
}

// ─────────────────────────────────────────────
// SeekBar interattiva
// ─────────────────────────────────────────────
function SeekBar({ pct, onSeek }) {
  const barRef = useRef(null)
  const [hover, setHover] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [localPct, setLocalPct] = useState(pct)

  useEffect(() => { if (!dragging) setLocalPct(pct) }, [pct, dragging])

  const calcPct = (e) => {
    const rect = barRef.current?.getBoundingClientRect()
    if (!rect) return 0
    return Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
  }

  const handleClick = (e) => {
    const p = calcPct(e)
    setLocalPct(p)
    onSeek(p)
  }
  const handleMouseMove = (e) => {
    if (dragging) { setLocalPct(calcPct(e)) }
  }
  const handleMouseUp = (e) => {
    if (dragging) { onSeek(calcPct(e)); setDragging(false) }
  }

  return (
    <div
      ref={barRef}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => { setHover(false); setDragging(false) }}
      onMouseDown={(e) => { setDragging(true); setLocalPct(calcPct(e)) }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      style={{
        height: hover || dragging ? 8 : 4, cursor: 'pointer',
        background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'visible',
        position: 'relative', transition: 'height 0.15s',
      }}
    >
      <motion.div
        style={{
          height: '100%', borderRadius: 4,
          background: `linear-gradient(90deg, ${ACCENT}, ${SECONDARY})`,
          width: `${localPct}%`,
          boxShadow: `0 0 8px rgba(0,212,255,0.4)`,
        }}
      />
      {/* Thumb */}
      <motion.div
        animate={{ scale: hover || dragging ? 1 : 0 }}
        transition={{ duration: 0.15 }}
        style={{
          position: 'absolute', top: '50%', transform: 'translateY(-50%)',
          left: `${localPct}%`, marginLeft: -6,
          width: 12, height: 12, borderRadius: '50%',
          background: ACCENT, boxShadow: `0 0 8px ${ACCENT}`,
        }}
      />
    </div>
  )
}

// ─────────────────────────────────────────────
// Control button
// ─────────────────────────────────────────────
const SVG_ICONS = {
  play: <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>,
  pause: <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>,
  stop: <svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>,
  'vol-': <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><line x1="23" y1="9" x2="17" y2="15"/></svg>,
  'vol+': <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.54,8.46a5,5,0,0,1,0,7.07"/><path d="M19.07,4.93a10,10,0,0,1,0,14.14"/></svg>,
  mute: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>,
}

function CtrlBtn({ icon, title, onClick, large, accent }) {
  return (
    <motion.button
      title={title}
      whileHover={{ scale: 1.12, background: accent ? 'rgba(0,212,255,0.2)' : 'rgba(255,255,255,0.08)' }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={onClick}
      style={{
        width: large ? 48 : 38, height: large ? 48 : 38,
        borderRadius: '50%', border: accent ? `1px solid rgba(0,212,255,0.4)` : '1px solid var(--border)',
        background: accent ? 'rgba(0,212,255,0.1)' : 'transparent',
        color: accent ? ACCENT : 'var(--text-secondary)',
        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: large ? 12 : 10,
        boxShadow: accent ? `0 0 16px rgba(0,212,255,0.15)` : 'none',
      }}
    >
      {SVG_ICONS[icon]}
    </motion.button>
  )
}

// ─────────────────────────────────────────────
// Tab selector
// ─────────────────────────────────────────────
function Tabs({ active, onChange }) {
  const tabs = [
    { id: 'recent', label: 'Media Recenti', icon: '◈' },
    { id: 'remote', label: 'Telecomando', icon: '⊛' },
  ]
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 24, padding: '4px', background: 'var(--bg-surface)', borderRadius: 12, border: '1px solid var(--border)' }}>
      {tabs.map(t => (
        <motion.button
          key={t.id}
          onClick={() => onChange(t.id)}
          whileTap={{ scale: 0.97 }}
          style={{
            flex: 1, padding: '10px 16px',
            background: 'transparent', border: 'none', borderRadius: 10,
            color: active === t.id ? 'var(--text-primary)' : 'var(--text-secondary)',
            fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            position: 'relative', overflow: 'hidden',
          }}
        >
          {active === t.id && (
            <motion.div
              layoutId="tab-bg"
              style={{
                position: 'absolute', inset: 0, borderRadius: 10,
                background: 'linear-gradient(135deg, rgba(0,212,255,0.1), rgba(124,58,237,0.08))',
                border: '1px solid rgba(0,212,255,0.2)',
              }}
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <span style={{ position: 'relative', zIndex: 1, fontSize: 15 }}>{t.icon}</span>
          <span style={{ position: 'relative', zIndex: 1 }}>{t.label}</span>
        </motion.button>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────
// ─── Iframe modal per aprire item direttamente ──────────────
function JellyfinIframeModal({ itemId, onClose }) {
  const [loaded, setLoaded] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const JELLY_BASE = 'https://pioflix.win'
  const src = `${JELLY_BASE}/web/#/details?id=${itemId}&serverId=16c530c888f04e33beeaaabb548f3798`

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



export default function JellyfinPage() {
  const { apiFetch } = useContext(AuthContext)
  const [tab, setTab] = useState('recent')
  const [latestItems, setLatestItems] = useState([])
  const [sessions, setSessions] = useState([])
  const [loadingLatest, setLoadingLatest] = useState(true)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [cmdFeedback, setCmdFeedback] = useState(null)
  const [jellyOpen, setJellyOpen] = useState(false)
  const [jellyItemId, setJellyItemId] = useState(null)

  // Fetch media recenti
  useEffect(() => {
    setLoadingLatest(true)
    apiFetch('/jellyfin/latest')
      .then(r => r?.json())
      .then(data => { setLatestItems(Array.isArray(data) ? data : []); setLoadingLatest(false) })
      .catch(() => setLoadingLatest(false))
  }, [])

  // Fetch sessioni (poll ogni 5s)
  const fetchSessions = useCallback(() => {
    apiFetch('/jellyfin/sessions')
      .then(r => r?.json())
      .then(data => { setSessions(Array.isArray(data) ? data : []); setLoadingSessions(false) })
      .catch(() => setLoadingSessions(false))
  }, [apiFetch])

  useEffect(() => {
    fetchSessions()
    const id = setInterval(fetchSessions, 5000)
    return () => clearInterval(id)
  }, [fetchSessions])

  const openItem = (item) => {
    setJellyItemId(item.Id)
    setJellyOpen(true)
  }

  const sendCommand = async (sessionId, command, extra = {}) => {
    const r = await apiFetch(`/jellyfin/sessions/${sessionId}/command`, {
      method: 'POST',
      body: JSON.stringify({ command, ...extra }),
    })
    if (r?.ok) {
      setCmdFeedback(command)
      setTimeout(() => setCmdFeedback(null), 1200)
      setTimeout(fetchSessions, 800)
    }
  }

  const activeSessions = sessions.filter(s => s.NowPlayingItem)
  const idleSessions = sessions.filter(s => !s.NowPlayingItem)

  return (
    <div style={{ padding: '24px 20px', maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{ marginBottom: 28 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 4 }}>
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.15))',
              border: '1px solid rgba(0,212,255,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22,
            }}
          >🎬</motion.div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
              PIOFLIX
            </h1>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>
              MEDIA CENTER REMOTO
            </div>
          </div>
          {/* Live indicator */}
          {activeSessions.length > 0 && (
            <motion.div
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{
                marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6,
                padding: '5px 12px', borderRadius: 20,
                background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.3)',
              }}
            >
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#00ff88' }} />
              <span style={{ fontSize: 11, color: '#00ff88', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                {activeSessions.length} LIVE
              </span>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Tabs */}
      <Tabs active={tab} onChange={setTab} />

      {/* Command feedback toast */}
      <AnimatePresence>
        {cmdFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            style={{
              position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
              zIndex: 999, padding: '10px 20px', borderRadius: 12,
              background: 'rgba(0,212,255,0.15)', border: '1px solid rgba(0,212,255,0.4)',
              color: ACCENT, fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700,
              backdropFilter: 'blur(12px)',
              boxShadow: '0 8px 32px rgba(0,212,255,0.2)',
            }}
          >
            ↯ {cmdFeedback}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TAB: MEDIA RECENTI ── */}
      <AnimatePresence mode="wait">
        {tab === 'recent' && (
          <motion.div
            key="recent"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
          >
            {loadingLatest ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12 }}>
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ opacity: [0.3, 0.7, 0.3] }}
                    transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.1 }}
                    style={{ aspectRatio: '2/3', borderRadius: 12, background: 'var(--bg-surface)' }}
                  />
                ))}
              </div>
            ) : latestItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                Nessun media trovato
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12 }}>
                {latestItems.map((item, i) => (
                  <MediaCard key={item.Id} item={item} index={i} onClick={openItem} />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── TAB: TELECOMANDO ── */}
        {tab === 'remote' && (
          <motion.div
            key="remote"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {loadingSessions ? (
              <div style={{ display: 'flex', gap: 12, flexDirection: 'column' }}>
                {[1, 2].map(i => (
                  <motion.div key={i} animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.2 }}
                    style={{ height: 180, borderRadius: 16, background: 'var(--bg-surface)' }} />
                ))}
              </div>
            ) : sessions.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{
                  textAlign: 'center', padding: 60,
                  color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                  border: '1px solid var(--border)', borderRadius: 16,
                  background: 'var(--bg-surface)',
                }}
              >
                <div style={{ fontSize: 32, marginBottom: 12 }}>📺</div>
                Nessuna sessione attiva
              </motion.div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Active first */}
                {activeSessions.map((s, i) => (
                  <SessionCard key={s.Id} session={s} onCommand={sendCommand} index={i} />
                ))}
                {/* Idle sessions */}
                {idleSessions.length > 0 && (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '1px', marginBottom: 8, marginTop: 8 }}>
                      SESSIONI IDLE
                    </div>
                    {idleSessions.map((s, i) => (
                      <SessionCard key={s.Id} session={s} onCommand={sendCommand} index={activeSessions.length + i} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Iframe modal per item */}
      <AnimatePresence>
        {jellyOpen && jellyItemId && (
          <JellyfinIframeModal
            itemId={jellyItemId}
            onClose={() => { setJellyOpen(false); setJellyItemId(null) }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
