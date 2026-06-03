import React, { useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../App'

export default function StreamPage() {
  const { apiFetch } = useContext(AuthContext)
  const videoRef = useRef(null)
  const hlsRef = useRef(null)
  const [streamStatus, setStreamStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [playerState, setPlayerState] = useState('idle') // idle | loading | playing | error

  useEffect(() => {
    apiFetch('/api/stream/status').then(r => r && r.ok && r.json().then(d => {
      setStreamStatus(d)
      if (d && d.isStreaming && d.hlsUrl) {
        setTimeout(() => loadHls('/hls/cam/index.m3u8'), 1000)
      }
    }))
    return () => destroyHls()
  }, [])

  const destroyHls = () => {
    if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null }
    if (videoRef.current) { videoRef.current.src = '' }
  }

  const loadHls = (url) => {
    if (!videoRef.current) return
    setPlayerState('loading')
    destroyHls()

    const tryLoad = () => {
      if (window.Hls && window.Hls.isSupported()) {
        hlsRef.current = new window.Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 30,
        })
        hlsRef.current.on(window.Hls.Events.MANIFEST_PARSED, () => {
          videoRef.current?.play().catch(() => {})
          setPlayerState('playing')
        })
        hlsRef.current.on(window.Hls.Events.ERROR, (_, data) => {
          if (data.fatal) setPlayerState('error')
        })
        hlsRef.current.loadSource(url)
        hlsRef.current.attachMedia(videoRef.current)
      } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari nativo
        videoRef.current.src = url
        videoRef.current.play().catch(() => {})
        setPlayerState('playing')
      } else {
        setPlayerState('error')
      }
    }
    tryLoad()
  }

  const startStream = async () => {
    setLoading(true)
    setPlayerState('loading')
    const r = await apiFetch('/api/stream/start-auto')
    if (r && r.ok) {
      const data = await r.json()
      setStreamStatus(data)
      // Aspetta qualche secondo che HLS generi i segmenti, poi carica
      setTimeout(() => loadHls('/hls/cam/index.m3u8'), 3000)
    } else {
      setPlayerState('error')
    }
    setLoading(false)
  }

  const stopStream = async () => {
    destroyHls()
    setPlayerState('idle')
    await apiFetch('/api/stream/stop')
    setStreamStatus(null)
  }

  const isOnline = streamStatus?.success || streamStatus?.alreadyRunning
  const statusColor = isOnline ? '#10B981' : '#6B7280'

  return (
    <div style={{ padding: 32, maxWidth: 960, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 32, animation: 'fadeSlideUp 0.4s ease both' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <h1 style={{ fontSize: 24, fontWeight: 300, letterSpacing: '0.5px' }}>Stream</h1>
          {isOnline && (
            <span style={{
              fontSize: 10, padding: '3px 10px', borderRadius: 20, letterSpacing: '1px',
              background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.3)',
              fontWeight: 600, textTransform: 'uppercase', animation: 'pulseGlow 2s ease infinite'
            }}>LIVE</span>
          )}
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>IP Camera live feed</p>
      </div>

      {/* Player */}
      <div style={{
        background: '#000', borderRadius: 20, overflow: 'hidden',
        border: `1.5px solid ${playerState === 'playing' ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.08)'}`,
        marginBottom: 20, aspectRatio: '16/9', position: 'relative',
        boxShadow: playerState === 'playing' ? '0 0 40px rgba(16,185,129,0.1)' : '0 8px 32px rgba(0,0,0,0.5)',
        transition: 'all 0.5s ease'
      }}>
        {/* Overlay stati */}
        {playerState !== 'playing' && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 16, zIndex: 2
          }}>
            {playerState === 'loading' && (
              <>
                <div style={{ width: 40, height: 40, border: '3px solid rgba(6,182,212,0.3)', borderTopColor: '#06B6D4', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Caricamento stream…</span>
              </>
            )}
            {playerState === 'idle' && (
              <>
                <div style={{ width: 60, height: 60, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5"><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>
                </div>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)' }}>Premi "Avvia Stream"</span>
              </>
            )}
            {playerState === 'error' && (
              <>
                <div style={{ fontSize: 32 }}>⚠️</div>
                <span style={{ fontSize: 13, color: '#EF4444' }}>Errore caricamento stream</span>
                <button onClick={() => loadHls('/hls/cam/index.m3u8')} style={{
                  padding: '8px 20px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.4)',
                  background: 'rgba(239,68,68,0.1)', color: '#EF4444', cursor: 'pointer', fontSize: 12,
                  fontFamily: 'var(--font-display)'
                }}>Riprova</button>
              </>
            )}
          </div>
        )}
        <video
          ref={videoRef} controls muted playsInline
          style={{ width: '100%', height: '100%', display: 'block', opacity: playerState === 'playing' ? 1 : 0, transition: 'opacity 0.5s' }}
        />
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, animation: 'fadeSlideUp 0.5s ease 0.1s both' }}>
        <button onClick={startStream} disabled={loading} style={{
          padding: '12px 28px', borderRadius: 12, border: 'none',
          background: loading ? 'rgba(6,182,212,0.3)' : 'linear-gradient(135deg, #06B6D4, #3B82F6)',
          color: '#fff', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 600,
          fontFamily: 'var(--font-display)', transition: 'all 0.3s',
          boxShadow: loading ? 'none' : '0 4px 20px rgba(6,182,212,0.3)'
        }}>
          {loading ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              Avvio...
            </span>
          ) : 'Avvia Stream'}
        </button>
        <button onClick={stopStream} style={{
          padding: '12px 24px', borderRadius: 12,
          border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)',
          color: 'var(--red)', cursor: 'pointer', fontSize: 14, fontWeight: 500,
          fontFamily: 'var(--font-display)', transition: 'all 0.2s'
        }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.15)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
        >Stop</button>

        {playerState === 'playing' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px #10B981', animation: 'pulseGlow 1.5s ease infinite' }} />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>In riproduzione</span>
          </div>
        )}
      </div>

      {/* Info camera */}
      {streamStatus && (
        <div style={{
          background: 'var(--glass)', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16, padding: '16px 20px', animation: 'fadeSlideUp 0.5s ease 0.2s both'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
            {[
              { label: 'Camera IP', value: streamStatus.cameraIp },
              { label: 'Sorgente', value: streamStatus.streamType },
              { label: 'Latenza HLS', value: streamStatus.latencyHLS },
              { label: 'Latenza WebRTC', value: streamStatus.latencyWebRTC },
            ].filter(i => i.value).map(item => (
              <div key={item.label}>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginBottom: 3, letterSpacing: '1px', textTransform: 'uppercase' }}>{item.label}</div>
                <div style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
