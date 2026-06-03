import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'

const APP_NAME = 'PIO HOUSE DELUXE'

export default function AppLoader({ onDone }) {
  const [phase, setPhase] = useState('loading') // loading → done
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    // Animate progress bar to 100% over 1.6s then exit
    const t1 = setTimeout(() => setProgress(100), 50)
    const t2 = setTimeout(() => setPhase('done'), 2000)
    const t3 = setTimeout(() => onDone(), 2400)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [onDone])

  return (
    <AnimatePresence>
      {phase === 'loading' && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'var(--bg-void)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          {/* Ambient blobs */}
          <div style={{
            position: 'absolute', width: 500, height: 500, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0,212,255,0.06) 0%, transparent 70%)',
            top: '15%', left: '25%', transform: 'translate(-50%,-50%)',
            animation: 'loaderBlob1 6s ease-in-out infinite', pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute', width: 400, height: 400, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(124,58,237,0.05) 0%, transparent 70%)',
            bottom: '15%', right: '20%', transform: 'translate(50%,50%)',
            animation: 'loaderBlob2 8s ease-in-out infinite', pointerEvents: 'none',
          }} />

          {/* Logo + ring */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
            style={{ position: 'relative', width: 96, height: 96, marginBottom: 32 }}
          >
            {/* Spinning ring */}
            <motion.svg
              style={{ position: 'absolute', inset: -16, width: 128, height: 128 }}
              viewBox="0 0 128 128"
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              <defs>
                <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.9"/>
                  <stop offset="100%" stopColor="#00D4FF" stopOpacity="0.05"/>
                </linearGradient>
              </defs>
              <circle cx="64" cy="64" r="58" fill="none"
                stroke="url(#ringGrad)" strokeWidth="1.5"
                strokeDasharray="72 300" strokeLinecap="round" />
            </motion.svg>
            {/* Logo box */}
            <div style={{
              width: 96, height: 96, borderRadius: 28,
              background: 'linear-gradient(135deg, #00D4FF, #7C3AED)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 42, fontWeight: 700, color: '#fff',
              fontFamily: 'var(--font-display)',
              boxShadow: '0 0 60px rgba(0,212,255,0.35), 0 0 120px rgba(0,212,255,0.1)',
            }}>P</div>
          </motion.div>

          {/* App name — char by char stagger */}
          <div style={{ display: 'flex', gap: 2, marginBottom: 8, overflow: 'hidden' }}>
            {APP_NAME.split('').map((ch, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.03, duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                style={{
                  fontSize: ch === ' ' ? 12 : 18,
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 500,
                  letterSpacing: '3px',
                  color: ch === ' ' ? 'transparent' : 'var(--text-primary)',
                  width: ch === ' ' ? 10 : 'auto',
                  display: 'inline-block',
                }}
              >{ch}</motion.span>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            style={{
              fontSize: 10, color: 'var(--accent)', letterSpacing: '4px',
              fontFamily: 'var(--font-mono)', marginBottom: 40, opacity: 0.6,
            }}
          >SISTEMA DI CONTROLLO</motion.div>

          {/* Progress bar */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            style={{ width: 200, height: 2, background: 'rgba(0,212,255,0.1)', borderRadius: 2, overflow: 'hidden' }}
          >
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1.6, ease: [0.4, 0, 0.2, 1] }}
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, var(--accent), var(--secondary))',
                borderRadius: 2,
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
