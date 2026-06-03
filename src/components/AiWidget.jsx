import React, { useState, useRef, useEffect, useContext, useCallback } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'motion/react'
import { AuthContext } from '../App'

const ACCENT = '#00D4FF'
const SECONDARY = '#7C3AED'

const QUICK_COMMANDS = [
  { label: 'Stato server', prompt: 'Come sta il server? CPU, RAM e temperatura.', icon: '⚡' },
  { label: 'Lista spesa', prompt: 'Cosa c\'è nella lista della spesa?', icon: '🛒' },
  { label: 'Meteo', prompt: 'Che tempo fa a Lacedonia adesso?', icon: '🌤' },
  { label: 'Cosa guardo?', prompt: 'Cosa mi consigli di guardare su Jellyfin tra gli ultimi aggiunti?', icon: '🎬' },
  { label: 'Cam status', prompt: 'La telecamera di sicurezza è online?', icon: '📷' },
  { label: 'Spazio disco', prompt: 'Quanto spazio disco è disponibile sul server?', icon: '💾' },
]

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 0' }}>
      {[0, 1, 2].map(i => (
        <motion.div key={i}
          animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
          style={{ width: 6, height: 6, borderRadius: '50%', background: ACCENT }}
        />
      ))}
    </div>
  )
}

function Message({ msg, index }) {
  const isUser = msg.role === 'user'
  const isSystem = msg.role === 'system'

  if (isSystem) return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ textAlign: 'center', padding: '4px 0' }}
    >
      <span style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', background: 'var(--bg-elevated)', padding: '2px 10px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
        {msg.content}
      </span>
    </motion.div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', marginBottom: 2 }}
    >
      {!isUser && (
        <motion.div
          animate={{ boxShadow: ['0 0 0px rgba(0,212,255,0)', '0 0 8px rgba(0,212,255,0.3)', '0 0 0px rgba(0,212,255,0)'] }}
          transition={{ duration: 2, repeat: Infinity, delay: index * 0.1 }}
          style={{ width: 26, height: 26, borderRadius: 8, background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.15))', border: '1px solid rgba(0,212,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, flexShrink: 0, marginRight: 8, alignSelf: 'flex-end' }}>
          ◈
        </motion.div>
      )}
      <div style={{
        maxWidth: '78%',
        padding: '9px 13px',
        borderRadius: isUser ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
        background: isUser
          ? 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.12))'
          : 'var(--bg-elevated)',
        border: isUser
          ? '1px solid rgba(0,212,255,0.25)'
          : '1px solid var(--border-subtle)',
        fontSize: 13,
        lineHeight: 1.55,
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-display)',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {msg.content}
      </div>
    </motion.div>
  )
}

export default function AiWidget() {
  const { apiFetch, username } = useContext(AuthContext)
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Ciao! Sono l\'assistente di Pio House. Posso dirti lo stato del server, cosa c\'è nella lista della spesa, il meteo e altro. Come posso aiutarti?' }
  ])
  const [loading, setLoading] = useState(false)
  const [hasNew, setHasNew] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const abortRef = useRef(null)

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      setTimeout(() => inputRef.current?.focus(), 150)
      setHasNew(false)
    }
  }, [open, messages])

  const send = useCallback(async (text) => {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')

    const newMessages = [...messages, { role: 'user', content: msg }]
    setMessages(newMessages)
    setLoading(true)

    try {
      const r = await apiFetch('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          messages: newMessages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content }))
        })
      })
      const data = await r?.json()
      const reply = data?.reply || data?.error || 'Errore nella risposta.'
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
      if (!open) setHasNew(true)
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Errore di connessione.' }])
    }
    setLoading(false)
  }, [input, loading, messages, apiFetch, open])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const clearChat = () => {
    setMessages([{ role: 'assistant', content: buildWelcome(username) }])
  }

  return (
    <>
      {/* FAB button — AI vivo neon */}
      <motion.div
        style={{ position: 'fixed', bottom: 84, right: 16, zIndex: 200 }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.5 }}
      >
        {/* Anelli orbitanti — idle quando chiuso */}
        {!open && (
          <>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              style={{
                position: 'absolute', inset: -8, borderRadius: '50%',
                border: '1.5px solid transparent',
                borderTopColor: 'rgba(0,212,255,0.7)',
                borderRightColor: 'rgba(0,212,255,0.15)',
                pointerEvents: 'none',
              }}
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
              style={{
                position: 'absolute', inset: -4, borderRadius: '50%',
                border: '1px solid transparent',
                borderTopColor: 'rgba(124,58,237,0.6)',
                borderLeftColor: 'rgba(124,58,237,0.15)',
                pointerEvents: 'none',
              }}
            />
            {/* Glow pulsante */}
            <motion.div
              animate={{ opacity: [0.4, 0.9, 0.4], scale: [1, 1.15, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                position: 'absolute', inset: -12, borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(0,212,255,0.18) 0%, rgba(124,58,237,0.1) 50%, transparent 70%)',
                pointerEvents: 'none',
              }}
            />
          </>
        )}

        {/* Bottone principale */}
        <motion.button
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setOpen(v => !v)}
          style={{
            position: 'relative',
            width: 56, height: 56, borderRadius: '50%',
            background: open
              ? 'linear-gradient(135deg, #3b1f6e, #0a2a3a)'
              : 'linear-gradient(135deg, #0D0D2B, #0a1a2e)',
            border: open
              ? '1.5px solid rgba(124,58,237,0.7)'
              : '1.5px solid rgba(0,212,255,0.6)',
            boxShadow: open
              ? '0 0 20px rgba(124,58,237,0.5), 0 0 40px rgba(124,58,237,0.2), inset 0 0 12px rgba(124,58,237,0.1)'
              : '0 0 20px rgba(0,212,255,0.5), 0 0 40px rgba(0,212,255,0.2), inset 0 0 12px rgba(0,212,255,0.08)',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexDirection: 'column', gap: 1,
            overflow: 'hidden',
          }}
        >
          {/* Scanline interna */}
          <div style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,212,255,0.03) 2px, rgba(0,212,255,0.03) 3px)',
            pointerEvents: 'none',
          }} />

          <AnimatePresence mode="wait">
            {open ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                transition={{ duration: 0.2 }}
                style={{ color: 'rgba(180,140,255,0.9)', fontSize: 20, lineHeight: 1 }}
              >✕</motion.div>
            ) : (
              <motion.div
                key="ai"
                initial={{ rotate: 90, opacity: 0, scale: 0.5 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: -90, opacity: 0, scale: 0.5 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
              >
                {/* Icona AI — cerchi concentrici stile "intelligenza" */}
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="3" fill="rgba(0,212,255,0.9)" />
                  <circle cx="12" cy="12" r="6" stroke="rgba(0,212,255,0.5)" strokeWidth="1" fill="none" />
                  <circle cx="12" cy="12" r="9.5" stroke="rgba(124,58,237,0.4)" strokeWidth="1" fill="none" strokeDasharray="3 2" />
                  <line x1="12" y1="2.5" x2="12" y2="5.5" stroke="rgba(0,212,255,0.6)" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="12" y1="18.5" x2="12" y2="21.5" stroke="rgba(0,212,255,0.6)" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="2.5" y1="12" x2="5.5" y2="12" stroke="rgba(0,212,255,0.6)" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="18.5" y1="12" x2="21.5" y2="12" stroke="rgba(0,212,255,0.6)" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <span style={{ fontSize: 7, fontFamily: 'var(--font-mono)', color: 'rgba(0,212,255,0.7)', letterSpacing: '1px', lineHeight: 1 }}>AI</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Badge new message */}
        <AnimatePresence>
          {hasNew && !open && (
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} exit={{ scale: 0 }}
              transition={{ duration: 0.3 }}
              style={{ position: 'absolute', top: 2, right: 2, width: 12, height: 12, borderRadius: '50%', background: '#FF3366', border: '2px solid var(--bg-base)', boxShadow: '0 0 8px #FF3366' }}
            />
          )}
        </AnimatePresence>
      </motion.div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            style={{
              position: 'fixed', bottom: 144, right: 16, zIndex: 200,
              width: 360, height: 520,
              background: 'var(--bg-surface)',
              border: '1px solid rgba(0,212,255,0.18)',
              borderRadius: 20,
              boxShadow: '0 16px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,212,255,0.06)',
              display: 'flex', flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div style={{
              padding: '14px 16px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              background: 'var(--bg-elevated)',
              display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
            }}>
              <motion.div
                animate={{ boxShadow: ['0 0 0px rgba(0,212,255,0)', '0 0 10px rgba(0,212,255,0.4)', '0 0 0px rgba(0,212,255,0)'] }}
                transition={{ duration: 2.5, repeat: Infinity }}
                style={{ width: 32, height: 32, borderRadius: 10, background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(124,58,237,0.2))', border: '1px solid rgba(0,212,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                ◈
              </motion.div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>PIO AI</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {loading
                    ? <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1, repeat: Infinity }}>elaborazione...</motion.span>
                    : 'claude-3-5-haiku · contesto casa'}
                </div>
              </div>
              <motion.button
                whileHover={{ color: 'var(--text-secondary)', scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={clearChat}
                title="Resetta chat"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 4, fontSize: 14 }}
              >↺</motion.button>
            </div>

            {/* Quick commands */}
            <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {QUICK_COMMANDS.map(cmd => (
                  <motion.button
                    key={cmd.label}
                    whileHover={{ scale: 1.04, borderColor: 'rgba(0,212,255,0.4)', color: ACCENT }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => send(cmd.prompt)}
                    disabled={loading}
                    style={{
                      padding: '4px 9px', borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                      fontFamily: 'var(--font-mono)', fontSize: 10,
                      cursor: loading ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', gap: 4,
                      opacity: loading ? 0.5 : 1,
                      transition: 'color 0.15s, border-color 0.15s',
                    }}
                  >
                    <span>{cmd.icon}</span>
                    <span>{cmd.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 8px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {messages.map((msg, i) => (
                <Message key={i} msg={msg} index={i} />
              ))}
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <div style={{ width: 26, height: 26, borderRadius: 8, background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.15))', border: '1px solid rgba(0,212,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>◈</div>
                  <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: '14px 14px 14px 4px', padding: '8px 13px' }}>
                    <TypingDots />
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{ padding: '10px 12px 14px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Chiedi qualcosa sulla casa..."
                  rows={1}
                  style={{
                    flex: 1, resize: 'none', minHeight: 38, maxHeight: 90,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 12, padding: '9px 13px',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-display)', fontSize: 13,
                    outline: 'none', lineHeight: 1.4,
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                  onFocus={e => { e.target.style.borderColor = 'rgba(0,212,255,0.4)'; e.target.style.boxShadow = '0 0 0 2px rgba(0,212,255,0.08)' }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none' }}
                />
                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => send()}
                  disabled={loading || !input.trim()}
                  style={{
                    width: 38, height: 38, borderRadius: 12, flexShrink: 0,
                    background: input.trim() && !loading
                      ? 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(124,58,237,0.15))'
                      : 'transparent',
                    border: `1px solid ${input.trim() && !loading ? 'rgba(0,212,255,0.35)' : 'var(--border-subtle)'}`,
                    color: input.trim() && !loading ? ACCENT : 'var(--text-dim)',
                    cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.2s',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22,2 15,22 11,13 2,9"/>
                  </svg>
                </motion.button>
              </div>
              <div style={{ fontSize: 9, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', marginTop: 6, textAlign: 'center' }}>
                Enter per inviare · Shift+Enter nuova riga
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
