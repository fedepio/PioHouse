import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { ThemeContext } from '../App'

const icons = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>`,
  pc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>`,
  stream: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="23,7 16,12 23,17"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
  server: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>`,
  jellyfin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="5,3 19,12 5,21"/></svg>`,
  files: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
}

const navItems = [
  { to: '/', icon: 'home', label: 'Dashboard' },
  { to: '/pc', icon: 'pc', label: 'PC Control' },
  { to: '/shopping', icon: 'cart', label: 'Shopping' },
  { to: '/stream', icon: 'stream', label: 'Stream' },
  { to: '/server', icon: 'server', label: 'Server' },
  { to: '/jellyfin', icon: 'jellyfin', label: 'PioFlix' },
  { to: '/files', icon: 'files', label: 'Files' },
]

/* ── Definizioni 4 temi ──────────────────────────────────── */
const THEMES = [
  {
    id: 'auto',
    label: 'Auto',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
        {/* freccia auto */}
        <path d="M17 7l-5 5-5-5" strokeWidth="1.2" opacity="0.5"/>
      </svg>
    ),
    color: '#9CA3AF',
    bg: 'rgba(156,163,175,0.12)',
    border: 'rgba(156,163,175,0.3)',
    desc: 'Cambia in base all\'ora',
  },
  {
    id: 'dark',
    label: 'Notte',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
        <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
        {/* stelle */}
        <circle cx="19" cy="4" r="0.8" fill="currentColor"/>
        <circle cx="16" cy="2" r="0.5" fill="currentColor"/>
        <circle cx="21" cy="7" r="0.5" fill="currentColor"/>
      </svg>
    ),
    color: '#60A5FA',
    bg: 'rgba(96,165,250,0.1)',
    border: 'rgba(96,165,250,0.3)',
    desc: 'Notte profonda',
  },
  {
    id: 'light',
    label: 'Giorno',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
        <circle cx="12" cy="12" r="4"/>
        <line x1="12" y1="2" x2="12" y2="5"/>
        <line x1="12" y1="19" x2="12" y2="22"/>
        <line x1="4.22" y1="4.22" x2="6.34" y2="6.34"/>
        <line x1="17.66" y1="17.66" x2="19.78" y2="19.78"/>
        <line x1="2" y1="12" x2="5" y2="12"/>
        <line x1="19" y1="12" x2="22" y2="12"/>
        <line x1="4.22" y1="19.78" x2="6.34" y2="17.66"/>
        <line x1="17.66" y1="6.34" x2="19.78" y2="4.22"/>
      </svg>
    ),
    color: '#FCD34D',
    bg: 'rgba(252,211,77,0.1)',
    border: 'rgba(252,211,77,0.3)',
    desc: 'Luce del giorno',
  },
  {
    id: 'sunset',
    label: 'Tramonto',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
        <path d="M12 17a5 5 0 100-10 5 5 0 000 10z"/>
        <line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23" strokeDasharray="2 1"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" strokeDasharray="1.5 1"/>
        <line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        {/* orizzonte */}
        <line x1="3" y1="20" x2="21" y2="20" strokeWidth="1.2" opacity="0.4"/>
      </svg>
    ),
    color: '#FB923C',
    bg: 'rgba(251,146,60,0.1)',
    border: 'rgba(251,146,60,0.3)',
    desc: 'Tramonto caldo',
  },
]

/* ── Switch tema animato ─────────────────────────────────── */
function ThemeSwitch({ themeMode, setThemeManual, theme }) {
  const [open, setOpen] = useState(false)
  const current = THEMES.find(t => t.id === themeMode) || THEMES[0]

  return (
    <div style={{ position: 'relative' }}>
      {/* Bottone principale */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen(v => !v)}
        title={`Tema: ${current.label}`}
        style={{
          width: 36, height: 36, borderRadius: '50%',
          border: `1px solid ${open ? current.border : 'var(--border)'}`,
          background: open ? current.bg : 'rgba(255,255,255,0.05)',
          color: current.color,
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginLeft: 4,
          transition: 'background 0.3s, border-color 0.3s',
          boxShadow: open ? `0 0 16px ${current.bg}` : 'none',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.span
            key={themeMode}
            initial={{ rotate: -40, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 40, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {current.icon}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      {/* Pannello dropdown */}
      <AnimatePresence>
        {open && (
          <>
            {/* Overlay chiudi */}
            <div
              style={{ position: 'fixed', inset: 0, zIndex: 98 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              style={{
                position: 'absolute', bottom: 52, right: -8,
                width: 200,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: 8,
                boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
                zIndex: 99,
              }}
            >
              {/* Titolo */}
              <div style={{
                fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)',
                letterSpacing: '1px', textTransform: 'uppercase',
                padding: '4px 8px 8px', borderBottom: '1px solid var(--border-subtle)', marginBottom: 6,
              }}>Tema</div>

              {THEMES.map((t, i) => {
                const isActive = themeMode === t.id
                return (
                  <motion.button
                    key={t.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    whileHover={{ x: 3, background: `${t.bg}` }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => { setThemeManual(t.id); setOpen(false) }}
                    style={{
                      width: '100%', padding: '8px 10px',
                      background: isActive ? t.bg : 'transparent',
                      border: isActive ? `1px solid ${t.border}` : '1px solid transparent',
                      borderRadius: 10, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 10,
                      marginBottom: 3,
                      transition: 'all 0.15s',
                    }}
                  >
                    {/* Icona colorata */}
                    <span style={{ color: t.color, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                      {t.icon}
                    </span>
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: isActive ? t.color : 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                        {t.label}
                      </div>
                      <div style={{ fontSize: 9, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginTop: 1 }}>
                        {t.desc}
                      </div>
                    </div>
                    {/* Check attivo */}
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                          style={{
                            width: 16, height: 16, borderRadius: '50%',
                            background: t.color, flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3">
                            <polyline points="20,6 9,17 4,12"/>
                          </svg>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.button>
                )
              })}

              {/* Indicatore ora corrente (per auto) */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                style={{
                  marginTop: 6, paddingTop: 6,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 9, color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)', textAlign: 'center',
                  letterSpacing: '0.5px',
                }}
              >
                {(() => {
                  const h = new Date().getHours()
                  const period = h >= 6 && h < 13 ? 'giorno (light)' : h >= 13 && h < 20 ? 'tramonto (sunset)' : 'notte (dark)'
                  return `ora: ${String(h).padStart(2,'0')}:xx → auto = ${period}`
                })()}
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function NavItem({ to, icon, label, exact }) {
  const location = useLocation()
  const isActive = exact ? location.pathname === to : location.pathname.startsWith(to)

  return (
    <NavLink to={to} style={{ textDecoration: 'none' }}>
      <motion.div
        whileTap={{ scale: 0.92 }}
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        style={{
          position: 'relative',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          gap: 4, padding: '8px 16px', cursor: 'pointer',
          color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
          transition: 'color 0.2s',
        }}
      >
        <AnimatePresence>
          {isActive && (
            <motion.div
              layoutId="nav-active"
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              exit={{ opacity: 0, scaleX: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: 'absolute', top: 0, left: '20%', right: '20%',
                height: 2, background: 'var(--accent)',
                borderRadius: '0 0 2px 2px',
                boxShadow: '0 0 8px var(--accent-glow)',
              }}
            />
          )}
        </AnimatePresence>
        <span style={{ width: 20, height: 20, display: 'block' }} dangerouslySetInnerHTML={{ __html: icons[icon] }} />
        <span style={{
          fontSize: 10, fontFamily: 'var(--font-mono)',
          letterSpacing: '0.5px', fontWeight: 500,
          color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
        }}>{label}</span>
      </motion.div>
    </NavLink>
  )
}

export default function Sidebar({ onLogout, username }) {
  const [showDropdown, setShowDropdown] = useState(false)
  const { theme, themeMode, toggleTheme, setThemeManual } = React.useContext(ThemeContext)

  const navBg = theme === 'light'
    ? 'rgba(28,23,16,0.96)'
    : theme === 'sunset'
      ? 'rgba(18,8,24,0.94)'
      : 'rgba(3,3,12,0.92)'

  const navBorder = theme === 'light'
    ? '1px solid rgba(201,168,76,0.18)'
    : theme === 'sunset'
      ? '1px solid rgba(255,107,53,0.2)'
      : '1px solid rgba(0,212,255,0.12)'

  return (
    <motion.nav
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1], delay: 0.2 }}
      style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        height: 64, zIndex: 100,
        background: navBg,
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderTop: navBorder,
        display: 'flex', alignItems: 'center', justifyContent: 'space-around',
        padding: '0 24px',
        transition: 'background 0.5s, border-color 0.5s',
      }}
    >
      {/* Nav items */}
      <div style={{ display: 'flex', flex: 1, justifyContent: 'space-around', alignItems: 'center' }}>
        {navItems.map(item => (
          <NavItem key={item.to} to={item.to} icon={item.icon} label={item.label} exact={item.to === '/'} />
        ))}
      </div>

      {/* Theme switch */}
      <ThemeSwitch themeMode={themeMode || 'auto'} setThemeManual={setThemeManual || toggleTheme} theme={theme} />

      {/* Avatar + dropdown */}
      <div style={{ position: 'relative', marginLeft: 8 }}>
        <motion.div
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.08 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={() => setShowDropdown(v => !v)}
          style={{
            width: 36, height: 36, borderRadius: '50%', cursor: 'pointer',
            background: 'linear-gradient(135deg, var(--accent), var(--secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, color: '#fff',
            fontFamily: 'var(--font-mono)',
            boxShadow: '0 0 12px var(--accent-glow)',
            border: '1px solid rgba(255,255,255,0.2)',
          }}
        >
          {username?.[0]?.toUpperCase() || 'U'}
        </motion.div>

        <AnimatePresence>
          {showDropdown && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: 'absolute', bottom: 48, right: 0,
                minWidth: 140,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '6px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
              }}
            >
              <div style={{
                padding: '6px 12px 8px',
                fontSize: 11, color: 'var(--text-secondary)',
                fontFamily: 'var(--font-mono)',
                borderBottom: '1px solid var(--border-subtle)',
                marginBottom: 4,
              }}>{username}</div>
              <motion.button
                whileHover={{ background: 'rgba(255,51,102,0.1)', color: 'var(--danger)' }}
                onClick={() => { setShowDropdown(false); onLogout() }}
                style={{
                  width: '100%', padding: '8px 12px',
                  background: 'transparent', border: 'none',
                  borderRadius: 8, cursor: 'pointer',
                  color: 'var(--text-secondary)', fontSize: 13,
                  fontFamily: 'var(--font-display)',
                  display: 'flex', alignItems: 'center', gap: 8,
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ width: 16, height: 16 }} dangerouslySetInnerHTML={{ __html: icons.logout }} />
                Logout
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  )
}
