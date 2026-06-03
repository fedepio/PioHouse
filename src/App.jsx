import React, { useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import PcControlPage from './pages/PcControlPage'
import ShoppingListPage from './pages/ShoppingListPage'
import StreamPage from './pages/StreamPage'
import ServerHealthPage from './pages/ServerHealthPage'
import JellyfinPage from './pages/JellyfinPage'
import FilesPage from './pages/FilesPage'
import Sidebar from './components/Sidebar'
import AppLoader from './components/AppLoader'
import AiWidget from './components/AiWidget'

export const AuthContext = React.createContext(null)
export const ThemeContext = React.createContext(null)

const pageTransition = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<motion.div {...pageTransition}><DashboardPage /></motion.div>} />
        <Route path="/pc" element={<motion.div {...pageTransition}><PcControlPage /></motion.div>} />
        <Route path="/shopping" element={<motion.div {...pageTransition}><ShoppingListPage /></motion.div>} />
        <Route path="/stream" element={<motion.div {...pageTransition}><StreamPage /></motion.div>} />
        <Route path="/server" element={<motion.div {...pageTransition}><ServerHealthPage /></motion.div>} />
        <Route path="/jellyfin" element={<motion.div {...pageTransition}><JellyfinPage /></motion.div>} />
        <Route path="/files" element={<motion.div {...pageTransition}><FilesPage /></motion.div>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  const [appReady, setAppReady] = useState(false)
  const [token, setToken] = useState(() => localStorage.getItem('phd_token'))
  const [username, setUsername] = useState(() => localStorage.getItem('phd_user'))

  // Calcola il tema in base all'ora del giorno
  function getAutoTheme() {
    const h = new Date().getHours()
    if (h >= 6 && h < 13) return 'light'    // mattina-mezzogiorno → giorno
    if (h >= 13 && h < 20) return 'sunset'  // pomeriggio-sera → tramonto
    return 'dark'                             // notte → notte
  }

  const [themeMode, setThemeMode] = React.useState(() => {
    const savedUser = localStorage.getItem('phd_user')
    return savedUser ? (localStorage.getItem(`phd_theme_mode_${savedUser}`) || 'auto') : 'auto'
  })

  const [theme, setTheme] = React.useState(() => {
    const savedUser = localStorage.getItem('phd_user')
    const mode = savedUser ? (localStorage.getItem(`phd_theme_mode_${savedUser}`) || 'auto') : 'auto'
    if (mode === 'auto') return getAutoTheme()
    return mode
  })

  // Applica data-theme al documento
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // Se siamo in auto, aggiorna il tema ogni minuto
  React.useEffect(() => {
    if (themeMode !== 'auto') return
    const interval = setInterval(() => {
      setTheme(getAutoTheme())
    }, 60000)
    return () => clearInterval(interval)
  }, [themeMode])

  const setThemeManual = (mode) => {
    setThemeMode(mode)
    const resolved = mode === 'auto' ? getAutoTheme() : mode
    setTheme(resolved)
    const user = localStorage.getItem('phd_user')
    if (user) localStorage.setItem(`phd_theme_mode_${user}`, mode)
  }

  // toggleTheme rimane per compatibilità legacy (cicla tra i 4 modi)
  const toggleTheme = () => {
    const order = ['auto', 'dark', 'light', 'sunset']
    const next = order[(order.indexOf(themeMode) + 1) % order.length]
    setThemeManual(next)
  }

  const login = (tok, user) => {
    localStorage.setItem('phd_token', tok)
    localStorage.setItem('phd_user', user)
    setToken(tok); setUsername(user)
    // Ripristina tema salvato per questo utente
    const savedMode = localStorage.getItem(`phd_theme_mode_${user}`) || 'auto'
    setThemeMode(savedMode)
    const resolved = savedMode === 'auto' ? getAutoTheme() : savedMode
    setTheme(resolved)
    document.documentElement.setAttribute('data-theme', resolved)
  }
  const logout = () => {
    localStorage.removeItem('phd_token'); localStorage.removeItem('phd_user')
    setToken(null); setUsername(null)
  }
  const apiFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...(options.headers || {}) }
    })
    if (res.status === 401) { logout(); return null }
    return res
  }

  return (
    <ThemeContext.Provider value={{ theme, themeMode, toggleTheme, setThemeManual }}>
    <AuthContext.Provider value={{ login, logout, apiFetch, username }}>
      <div className="bg-grid" />
      <motion.div style={{ position:'fixed', pointerEvents:'none', zIndex:0, width:600, height:600, borderRadius:'50%', background:'radial-gradient(circle, rgba(0,212,255,0.04) 0%, transparent 70%)', filter:'blur(40px)', top:'-10%', left:'-5%' }}
        animate={{ top:['-10%','-2%','-10%'], left:['-5%','2%','-5%'] }}
        transition={{ duration:10, repeat:Infinity, repeatType:'reverse', ease:'easeInOut' }} />
      <motion.div style={{ position:'fixed', pointerEvents:'none', zIndex:0, width:500, height:500, borderRadius:'50%', background:'radial-gradient(circle, rgba(124,58,237,0.03) 0%, transparent 70%)', filter:'blur(40px)', bottom:'-5%', right:'-5%' }}
        animate={{ bottom:['-5%','5%','-5%'], right:['-5%','3%','-5%'] }}
        transition={{ duration:14, repeat:Infinity, repeatType:'reverse', ease:'easeInOut' }} />
      <motion.div style={{ position:'fixed', pointerEvents:'none', zIndex:0, width:400, height:400, borderRadius:'50%', background:'radial-gradient(circle, rgba(0,212,255,0.025) 0%, transparent 70%)', filter:'blur(60px)', top:'40%', left:'40%', transform:'translate(-50%,-50%)' }}
        animate={{ top:['40%','46%','40%'], left:['40%','44%','40%'] }}
        transition={{ duration:8, repeat:Infinity, repeatType:'reverse', ease:'easeInOut' }} />
      <div className="scanline" />
      {!appReady && <AppLoader onDone={() => setAppReady(true)} />}
      {appReady && (!token ? <LoginPage /> : (
        <div style={{ position:'relative', zIndex:1, minHeight:'100vh' }}>
          <main style={{ paddingBottom:80, minHeight:'100vh', overflowY:'auto' }}>
            <AnimatedRoutes />
          </main>
          <AiWidget />
          <Sidebar onLogout={logout} username={username} />
        </div>
      ))}
    </AuthContext.Provider>
    </ThemeContext.Provider>
  )
}
