import React, { useState, useEffect, useRef, useContext } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { AuthContext } from '../App'

const ACCENT = '#00D4FF'
const SECONDARY = '#7C3AED'
const FILES_BASE = 'https://files.pioflix.win'

export default function FilesPage() {
  const { apiFetch } = useContext(AuthContext)
  const iframeRef = useRef(null)
  const [iframeSrc, setIframeSrc] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [tokenReady, setTokenReady] = useState(false)
  const [autofillDone, setAutofillDone] = useState(false)

  // Fetch autologin token
  useEffect(() => {
    apiFetch('/files/token')
      .then(r => r?.json())
      .then(data => {
        if (data?.token) {
          setIframeSrc(FILES_BASE + '/?auth=' + data.token)
          setTokenReady(true)
        } else {
          // Fallback senza autologin
          setIframeSrc(FILES_BASE)
          setTokenReady(true)
        }
      })
      .catch(() => {
        setIframeSrc(FILES_BASE)
        setTokenReady(true)
      })
  }, [])

  const handleLoad = () => {
    setLoaded(true)
    // Se il token ?auth= non ha funzionato, autofill del form di login
    if (!autofillDone) {
      setAutofillDone(true)
      setTimeout(() => {
        try {
          const iframe = iframeRef.current
          if (!iframe) return
          const doc = iframe.contentDocument || iframe.contentWindow?.document
          if (!doc) return
          const usernameInput = doc.querySelector('input[id="username"], input[autocomplete="username"], input[type="text"]')
          const passwordInput = doc.querySelector('input[id="password"], input[autocomplete="current-password"], input[type="password"]')
          if (usernameInput && passwordInput) {
            // Simula input React-friendly
            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
            nativeInputValueSetter.call(usernameInput, 'pio')
            usernameInput.dispatchEvent(new Event('input', { bubbles: true }))
            nativeInputValueSetter.call(passwordInput, 'pioflix747pio')
            passwordInput.dispatchEvent(new Event('input', { bubbles: true }))
            // Submit dopo breve delay
            setTimeout(() => {
              const btn = doc.querySelector('button[type="submit"], button.login-btn, form button')
              if (btn) btn.click()
            }, 150)
          }
        } catch(e) {
          // Cross-origin: non possiamo accedere al DOM — normale se non è stesso dominio
        }
      }, 600)
    }
  }
  const handleError = () => { setLoaded(true); setError(true) }

  const reload = () => {
    setLoaded(false)
    setError(false)
    apiFetch('/files/token')
      .then(r => r?.json())
      .then(data => {
        const src = data?.token ? FILES_BASE + '/?auth=' + data.token : FILES_BASE
        if (iframeRef.current) iframeRef.current.src = src
      })
      .catch(() => {
        if (iframeRef.current) iframeRef.current.src = FILES_BASE
      })
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: fullscreen ? '100vh' : 'calc(100vh - 80px)',
      padding: fullscreen ? 0 : '16px 16px 0',
    }}>
      {/* Header bar */}
      <AnimatePresence>
        {!fullscreen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', marginBottom: 12,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              backdropFilter: 'blur(12px)',
            }}
          >
            <motion.div
              animate={{ rotate: loaded ? 0 : 360 }}
              transition={{ duration: 1.2, repeat: loaded ? 0 : Infinity, ease: 'linear' }}
              style={{
                width: 32, height: 32, borderRadius: 8,
                background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.15))',
                border: '1px solid rgba(0,212,255,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, flexShrink: 0,
              }}
            >
              {loaded && !error ? '📁' : '⏳'}
            </motion.div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                NAS FILE BROWSER
              </div>
              <div style={{
                fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {FILES_BASE}
                {tokenReady && iframeSrc?.includes('auth=') && (
                  <span style={{ color: '#00ff88', marginLeft: 8 }}>· autologin attivo</span>
                )}
              </div>
            </div>

            <motion.div
              animate={!loaded ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
              transition={!loaded ? { duration: 1.2, repeat: Infinity } : {}}
              style={{
                padding: '4px 10px', borderRadius: 20,
                background: loaded ? (error ? 'rgba(255,51,102,0.1)' : 'rgba(0,255,136,0.08)') : 'rgba(0,212,255,0.08)',
                border: `1px solid ${loaded ? (error ? 'rgba(255,51,102,0.3)' : 'rgba(0,255,136,0.25)') : 'rgba(0,212,255,0.2)'}`,
                fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 700,
                color: loaded ? (error ? '#ff3366' : '#00ff88') : ACCENT,
                flexShrink: 0,
              }}
            >
              {!loaded ? 'CARICAMENTO' : error ? 'ERRORE' : 'CONNESSO'}
            </motion.div>

            <div style={{ display: 'flex', gap: 6 }}>
              <ActionBtn title="Ricarica" onClick={reload}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16">
                  <polyline points="23,4 23,10 17,10"/><path d="M20.49,15a9,9,0,1,1-2.12-9.36L23,10"/>
                </svg>
              </ActionBtn>
              <ActionBtn title="Apri in nuova tab" onClick={() => window.open(iframeSrc || FILES_BASE, '_blank')}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16">
                  <path d="M18,13v6a2,2,0,0,1-2,2H5a2,2,0,0,1-2-2V8a2,2,0,0,1,2-2h6"/>
                  <polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
              </ActionBtn>
              <ActionBtn title={fullscreen ? 'Esci fullscreen' : 'Fullscreen'} onClick={() => setFullscreen(f => !f)} accent>
                {fullscreen ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16">
                    <polyline points="8,3 3,3 3,8"/><polyline points="21,8 21,3 16,3"/>
                    <polyline points="3,16 3,21 8,21"/><polyline points="16,21 21,21 21,16"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16">
                    <polyline points="15,3 21,3 21,9"/><polyline points="9,21 3,21 3,15"/>
                    <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
                  </svg>
                )}
              </ActionBtn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Iframe container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.99 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        style={{
          flex: 1, borderRadius: fullscreen ? 0 : 12,
          overflow: 'hidden',
          border: fullscreen ? 'none' : '1px solid var(--border)',
          position: 'relative',
          background: 'var(--bg-surface)',
          boxShadow: fullscreen ? 'none' : '0 4px 32px rgba(0,0,0,0.4)',
        }}
      >
        {/* Loading overlay */}
        <AnimatePresence>
          {(!loaded || !tokenReady) && (
            <motion.div
              initial={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              style={{
                position: 'absolute', inset: 0, zIndex: 10,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                background: 'var(--bg-surface)', gap: 20,
              }}
            >
              <div style={{ position: 'relative', width: 60, height: 60 }}>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                  style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid transparent', borderTopColor: ACCENT, borderRightColor: 'rgba(0,212,255,0.3)' }} />
                <motion.div animate={{ rotate: -360 }} transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                  style={{ position: 'absolute', inset: 8, borderRadius: '50%', border: '2px solid transparent', borderTopColor: SECONDARY, borderLeftColor: 'rgba(124,58,237,0.3)' }} />
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📁</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '2px' }}>
                {!tokenReady ? 'AUTOLOGIN...' : 'CONNESSIONE NAS...'}
              </div>
              <div style={{ width: 200, height: 2, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                <motion.div animate={{ x: ['-100%', '100%'] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ height: '100%', width: '60%', background: `linear-gradient(90deg, transparent, ${ACCENT}, transparent)`, borderRadius: 2 }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error state */}
        <AnimatePresence>
          {error && loaded && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ position: 'absolute', inset: 0, zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-surface)', gap: 16 }}>
              <div style={{ fontSize: 40 }}>⚠️</div>
              <div style={{ fontSize: 14, color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>Impossibile caricare il file browser</div>
              <div style={{ display: 'flex', gap: 10 }}>
                <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={reload}
                  style={{ padding: '8px 18px', borderRadius: 8, background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)', color: ACCENT, fontFamily: 'var(--font-mono)', fontSize: 13, cursor: 'pointer' }}>
                  Riprova
                </motion.button>
                <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={() => window.open(FILES_BASE, '_blank')}
                  style={{ padding: '8px 18px', borderRadius: 8, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13, cursor: 'pointer' }}>
                  Apri in nuova tab
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The iframe */}
        {tokenReady && iframeSrc && (
          <iframe
            ref={iframeRef}
            src={iframeSrc}
            onLoad={handleLoad}
            onError={handleError}
            style={{ width: '100%', height: '100%', border: 'none', display: 'block', opacity: loaded && !error ? 1 : 0, transition: 'opacity 0.3s' }}
            title="NAS File Browser"
            
          />
        )}

        {/* Fullscreen exit btn */}
        <AnimatePresence>
          {fullscreen && (
            <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              whileHover={{ scale: 1.05 }} onClick={() => setFullscreen(false)}
              style={{ position: 'absolute', top: 12, right: 12, zIndex: 20, padding: '6px 14px', borderRadius: 8, background: 'rgba(5,5,10,0.85)', border: '1px solid rgba(0,212,255,0.3)', color: ACCENT, fontFamily: 'var(--font-mono)', fontSize: 11, cursor: 'pointer', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14">
                <polyline points="8,3 3,3 3,8"/><polyline points="21,8 21,3 16,3"/>
                <polyline points="3,16 3,21 8,21"/><polyline points="16,21 21,21 21,16"/>
              </svg>
              ESC
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

function ActionBtn({ onClick, title, children, accent }) {
  return (
    <motion.button title={title}
      whileHover={{ scale: 1.1, background: accent ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.06)' }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={onClick}
      style={{ width: 32, height: 32, borderRadius: 8, border: accent ? '1px solid rgba(0,212,255,0.3)' : '1px solid var(--border)', background: accent ? 'rgba(0,212,255,0.08)' : 'transparent', color: accent ? ACCENT : 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </motion.button>
  )
}
