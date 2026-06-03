const express = require('express')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const cookieParser = require('cookie-parser')
const path = require('path')
const fs = require('fs')
const http = require('http')

const app = express()
const JWT_SECRET = 'piohouse-secret-2024-xK9mN2pL'
const PORT = 3000

app.use(express.json())
app.use(cookieParser())

app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json')))
  const user = config.users.find(u => u.username === username)
  if (!user) return res.status(401).json({ error: 'Credenziali non valide' })
  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return res.status(401).json({ error: 'Credenziali non valide' })
  const token = jwt.sign({ username, role: user.role }, JWT_SECRET, { expiresIn: '24h' })
  res.json({ token, username, role: user.role })
})

function authMiddleware(req, res, next) {
  const auth = req.headers['authorization']
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Non autorizzato' })
  try { jwt.verify(auth.slice(7), JWT_SECRET); next() }
  catch { res.status(401).json({ error: 'Token non valido' }) }
}

// Proxy generica verso un host:port
function proxyTo(hostname, port, pathPrefix) {
  return (clientReq, clientRes) => {
    const targetPath = pathPrefix + clientReq.url
    const bodyData = clientReq.body && Object.keys(clientReq.body).length > 0
      ? JSON.stringify(clientReq.body) : null
    const headers = {
      'content-type': clientReq.headers['content-type'] || 'application/json',
      'accept': clientReq.headers['accept'] || '*/*',
      'host': `${hostname}:${port}`,
    }
    if (bodyData) headers['content-length'] = Buffer.byteLength(bodyData)

    const options = { hostname, port, path: targetPath, method: clientReq.method, headers, timeout: 30000 }
    const proxyReq = http.request(options, (proxyRes) => {
      clientRes.writeHead(proxyRes.statusCode, proxyRes.headers)
      proxyRes.pipe(clientRes, { end: true })
    })
    proxyReq.on('error', (err) => {
      if (!clientRes.headersSent) clientRes.writeHead(502, { 'Content-Type': 'application/json' })
      clientRes.end(JSON.stringify({ error: 'Backend non raggiungibile', detail: err.message }))
    })
    proxyReq.on('timeout', () => {
      proxyReq.destroy()
      if (!clientRes.headersSent) clientRes.writeHead(504, { 'Content-Type': 'application/json' })
      clientRes.end(JSON.stringify({ error: 'Backend timeout' }))
    })
    if (bodyData) proxyReq.write(bodyData)
    proxyReq.end()
  }
}

// Proxy API Java :8080 (con auth)
app.use('/api', authMiddleware, proxyTo('localhost', 8080, '/api'))

// Proxy HLS MediaMTX :8890 (senza auth, solo stream video)
app.use('/hls', (clientReq, clientRes) => {
  const targetPath = clientReq.url  // /cam/index.m3u8 → /cam/index.m3u8
  const options = {
    hostname: 'localhost', port: 8890,
    path: targetPath, method: 'GET',
    headers: { 'host': 'localhost:8890' },
    timeout: 10000
  }
  const proxyReq = http.request(options, (proxyRes) => {
    // Riscrive gli URL interni nei .m3u8 per puntare al nostro proxy
    if (proxyRes.headers['content-type'] && proxyRes.headers['content-type'].includes('mpegurl')) {
      let body = ''
      proxyRes.on('data', chunk => { body += chunk })
      proxyRes.on('end', () => {
        // Sostituisce i path relativi/assoluti con /hls/cam/...
        const dir = targetPath.replace(/\/[^/]+$/, '')
        const rewritten = body.replace(/^([^#\n][^\n]+\.m3u8|[^#\n][^\n]+\.mp4|[^#\n][^\n]+\.m4s|[^#\n][^\n]+\.ts)/gm, (match) => {
          if (match.startsWith('http')) return match
          return `/hls${dir}/${match}`
        })
        const headers = { ...proxyRes.headers, 'content-length': Buffer.byteLength(rewritten) }
        clientRes.writeHead(proxyRes.statusCode, headers)
        clientRes.end(rewritten)
      })
    } else {
      clientRes.writeHead(proxyRes.statusCode, proxyRes.headers)
      proxyRes.pipe(clientRes, { end: true })
    }
  })
  proxyReq.on('error', (err) => {
    if (!clientRes.headersSent) clientRes.status(502).end('HLS proxy error: ' + err.message)
  })
  proxyReq.on('timeout', () => { proxyReq.destroy(); if (!clientRes.headersSent) clientRes.status(504).end() })
  proxyReq.end()
})


const { execSync, exec } = require('child_process')
const os = require('os')

// ─── SERVER HEALTH ENDPOINTS ───────────────────────────────────────────

// Stato sistema locale (CPU, RAM, temp, uptime, disk)
app.get('/server/health', authMiddleware, (req, res) => {
  try {
    // CPU usage via /proc/stat
    const stat1 = fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].split(/\s+/).slice(1).map(Number)
    // small delay sample
    const t1 = Date.now()
    // uso load average come proxy immediato
    const loadavg = os.loadavg()
    const cpuCount = os.cpus().length
    const cpuLoad = Math.min(100, Math.round((loadavg[0] / cpuCount) * 100))

    // CPU clock MHz
    const cpuInfo = fs.readFileSync('/proc/cpuinfo', 'utf8')
    const mhzMatch = cpuInfo.match(/cpu MHz\s*:\s*([\d.]+)/)
    const cpuMhz = mhzMatch ? parseFloat(mhzMatch[1]).toFixed(0) : '?'
    const cpuModel = (cpuInfo.match(/model name\s*:\s*(.+)/) || [])[1]?.trim() || 'Unknown'

    // CPU temp via sensors
    let cpuTemp = null
    try {
      const sensorsOut = execSync('sensors -j 2>/dev/null', { timeout: 3000 }).toString()
      const sensorsJson = JSON.parse(sensorsOut)
      // Cerca coretemp
      for (const chip of Object.keys(sensorsJson)) {
        if (chip.includes('coretemp')) {
          for (const key of Object.keys(sensorsJson[chip])) {
            if (key.startsWith('Package')) {
              const tempKey = Object.keys(sensorsJson[chip][key]).find(k => k.endsWith('_input'))
              if (tempKey) { cpuTemp = sensorsJson[chip][key][tempKey]; break }
            }
          }
        }
        if (cpuTemp !== null) break
      }
    } catch(e) {}

    // RAM
    const meminfo = fs.readFileSync('/proc/meminfo', 'utf8')
    const memTotal = parseInt((meminfo.match(/MemTotal:\s+(\d+)/) || [])[1] || 0)
    const memAvail = parseInt((meminfo.match(/MemAvailable:\s+(\d+)/) || [])[1] || 0)
    const memUsed = memTotal - memAvail
    const memPct = Math.round((memUsed / memTotal) * 100)

    // Swap
    const swapTotal = parseInt((meminfo.match(/SwapTotal:\s+(\d+)/) || [])[1] || 0)
    const swapFree = parseInt((meminfo.match(/SwapFree:\s+(\d+)/) || [])[1] || 0)
    const swapUsed = swapTotal - swapFree

    // Disk
    const dfOut = execSync('df -B1 2>/dev/null', { timeout: 3000 }).toString()
    const disks = []
    dfOut.split('\n').slice(1).forEach(line => {
      const parts = line.trim().split(/\s+/)
      if (parts.length < 6) return
      const [fs_, total, used, avail, pct, mount] = parts
      if (!fs_.startsWith('/dev/')) return
      disks.push({
        device: fs_.replace('/dev/', ''),
        mount,
        total: parseInt(total),
        used: parseInt(used),
        avail: parseInt(avail),
        pct: parseInt(pct)
      })
    })

    // Uptime
    const uptimeRaw = parseFloat(fs.readFileSync('/proc/uptime', 'utf8').split(' ')[0])
    const uptimeDays = Math.floor(uptimeRaw / 86400)
    const uptimeHours = Math.floor((uptimeRaw % 86400) / 3600)
    const uptimeMins = Math.floor((uptimeRaw % 3600) / 60)

    // OS info
    let osVersion = ''
    try { osVersion = fs.readFileSync('/etc/os-release', 'utf8').match(/PRETTY_NAME="([^"]+)"/)?.[1] || '' } catch(e) {}
    const kernel = os.release()

    // Journal — ultimi 20 eventi tutti i livelli
    let journalAlerts = []
    try {
      const jOut = execSync('journalctl --no-pager -n 20 -o short --output-fields=PRIORITY,MESSAGE 2>/dev/null', { timeout: 3000 }).toString()
      journalAlerts = jOut.split('\n').filter(l => l.trim() && !l.startsWith('--')).slice(0, 20).map(l => {
        let level = 'INF'
        if (/err|crit|emerg|alert/i.test(l)) level = 'ERR'
        else if (/warn/i.test(l)) level = 'WRN'
        else if (/debug/i.test(l)) level = 'DBG'
        return { line: l.trim(), level }
      })
    } catch(e) {}

    // Network interface (enp1s0f1) - bytes snapshot
    let netStats = null
    try {
      const netDev = fs.readFileSync('/proc/net/dev', 'utf8')
      const iface = netDev.split('\n').find(l => l.trim().startsWith('enp1s0f1'))
      if (iface) {
        const parts = iface.trim().split(/\s+/)
        netStats = {
          rxBytes: parseInt(parts[1]),
          txBytes: parseInt(parts[9]),
          rxErrors: parseInt(parts[3]),
          txErrors: parseInt(parts[11]),
        }
      }
    } catch(e) {}

    res.json({
      cpu: { load: cpuLoad, mhz: cpuMhz, model: cpuModel, temp: cpuTemp, cores: cpuCount },
      ram: { total: memTotal * 1024, used: memUsed * 1024, avail: memAvail * 1024, pct: memPct },
      swap: { total: swapTotal * 1024, used: swapUsed * 1024, pct: swapTotal > 0 ? Math.round((swapUsed/swapTotal)*100) : 0 },
      disks,
      uptime: { raw: uptimeRaw, days: uptimeDays, hours: uptimeHours, mins: uptimeMins },
      os: { pretty: osVersion, kernel },
      journal: journalAlerts,
      net: netStats,
      ts: Date.now()
    })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// Net speed real-time (delta su 1s)
let _netSnapshot = null
app.get('/server/netspeed', authMiddleware, (req, res) => {
  try {
    const netDev = fs.readFileSync('/proc/net/dev', 'utf8')
    const iface = netDev.split('\n').find(l => l.trim().startsWith('enp1s0f1'))
    if (!iface) return res.json({ rx: 0, tx: 0 })
    const parts = iface.trim().split(/\s+/)
    const now = { rx: parseInt(parts[1]), tx: parseInt(parts[9]), ts: Date.now() }

    if (!_netSnapshot) {
      _netSnapshot = now
      return res.json({ rx: 0, tx: 0, ready: false })
    }

    const dt = (now.ts - _netSnapshot.ts) / 1000
    const rx = Math.max(0, (now.rx - _netSnapshot.rx) / dt)
    const tx = Math.max(0, (now.tx - _netSnapshot.tx) / dt)
    _netSnapshot = now
    res.json({ rx: Math.round(rx), tx: Math.round(tx), ready: true })
  } catch(e) {
    res.json({ rx: 0, tx: 0 })
  }
})

// Speedtest (lento ~20s, run async)
let _speedtestCache = null
let _speedtestRunning = false
app.post('/server/speedtest', authMiddleware, (req, res) => {
  if (_speedtestRunning) return res.json({ status: 'running', cached: _speedtestCache })
  if (_speedtestCache && (Date.now() - _speedtestCache.ts) < 5 * 60 * 1000) {
    return res.json({ status: 'cached', ...(_speedtestCache) })
  }
  _speedtestRunning = true
  res.json({ status: 'started' })
  exec('speedtest-cli --json --secure 2>/dev/null', { timeout: 60000 }, (err, stdout) => {
    _speedtestRunning = false
    if (!err && stdout.trim()) {
      try {
        const d = JSON.parse(stdout)
        _speedtestCache = {
          ts: Date.now(),
          download: d.download,
          upload: d.upload,
          ping: d.ping,
          isp: d.client?.isp,
          server: d.server?.name,
        }
      } catch(e) {}
    }
  })
})
app.get('/server/speedtest', authMiddleware, (req, res) => {
  res.json({
    status: _speedtestRunning ? 'running' : (_speedtestCache ? 'done' : 'idle'),
    cached: _speedtestCache
  })
})

// Ping verso host esterno
app.get('/server/ping', authMiddleware, (req, res) => {
  try {
    const out = execSync('ping -c 4 8.8.8.8 2>&1', { timeout: 10000 }).toString()
    const match = out.match(/rtt min\/avg\/max\/mdev = ([\d.]+)\/([\d.]+)\/([\d.]+)\/([\d.]+)/)
    if (match) {
      res.json({ min: parseFloat(match[1]), avg: parseFloat(match[2]), max: parseFloat(match[3]), jitter: parseFloat(match[4]) })
    } else {
      res.json({ error: 'ping failed' })
    }
  } catch(e) {
    res.json({ error: e.message })
  }
})

// Reboot (solo admin)
app.post('/server/reboot', authMiddleware, (req, res) => {
  const auth = req.headers['authorization']
  try {
    const decoded = jwt.verify(auth.slice(7), JWT_SECRET)
    if (decoded.role !== 'admin') return res.status(403).json({ error: 'Solo admin' })
  } catch { return res.status(401).json({ error: 'Token non valido' }) }
  res.json({ ok: true, message: 'Riavvio in corso...' })
  setTimeout(() => { exec('echo 747 | sudo -S reboot now') }, 1500)
})


// Log Jellyfin (ultimi N righe dal file log odierno)
app.get('/server/jellyfin-logs', authMiddleware, (req, res) => {
  try {
    const today = new Date()
    const y = today.getFullYear()
    const m = String(today.getMonth()+1).padStart(2,'0')
    const d = String(today.getDate()).padStart(2,'0')
    const logFile = `/var/log/jellyfin/jellyfin${y}${m}${d}.log`
    
    if (!fs.existsSync(logFile)) {
      return res.json({ lines: [], file: logFile, error: 'File non trovato' })
    }
    
    const raw = fs.readFileSync(logFile, 'utf8')
    const lines = raw.split('\n').filter(l => l.trim()).slice(-30).reverse().slice(0, 20)
    
    // Classifica per livello
    const parsed = lines.map(line => {
      let level = 'INF'
      if (line.includes('[ERR]') || line.includes('[CRT]')) level = 'ERR'
      else if (line.includes('[WRN]')) level = 'WRN'
      else if (line.includes('[DBG]')) level = 'DBG'
      return { line: line.trim(), level }
    })
    
    res.json({ lines: parsed, file: logFile })
  } catch(e) {
    res.json({ lines: [], error: e.message })
  }
})


// ============================
// JELLYFIN API ENDPOINTS
// ============================
const JELLY_BASE = 'http://localhost:8096'
const JELLY_TOKEN = '901e08901050489f8158bc8548239d23'
const JELLY_USER_ID = '805A288B-2C8B-4DF5-9DD7-46AB0006032C'
const JELLY_AUTH_HEADER = 'MediaBrowser Token="' + JELLY_TOKEN + '"'

// Helper fetch interno server → Jellyfin (GET)
function jellyGet(path) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(JELLY_BASE + path)
    const options = {
      hostname: urlObj.hostname, port: parseInt(urlObj.port) || 8096,
      path: urlObj.pathname + (urlObj.search || ''),
      method: 'GET',
      headers: { 'Authorization': JELLY_AUTH_HEADER, 'Accept': 'application/json' }
    }
    const req = http.request(options, (res) => {
      let data = ''
      res.on('data', c => data += c)
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve({}) } })
    })
    req.on('error', reject)
    req.setTimeout(8000, () => { req.destroy(); reject(new Error('timeout')) })
    req.end()
  })
}

// Helper fetch interno server → Jellyfin (POST)
function jellyPost(path, body) {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify(body || {})
    const urlObj = new URL(JELLY_BASE + path)
    const options = {
      hostname: urlObj.hostname, port: parseInt(urlObj.port) || 8096,
      path: urlObj.pathname + (urlObj.search || ''),
      method: 'POST',
      headers: {
        'Authorization': JELLY_AUTH_HEADER,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    }
    const req = http.request(options, (res) => {
      let data = ''
      res.on('data', c => data += c)
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch { resolve({}) } })
    })
    req.on('error', reject)
    req.setTimeout(8000, () => { req.destroy(); reject(new Error('timeout')) })
    req.write(bodyStr)
    req.end()
  })
}

// Proxy immagini Jellyfin (no auth nel browser, serve il server come proxy)
app.get('/jellyfin/img/:itemId/:imgType', (req, res) => {
  const { itemId, imgType } = req.params
  const tag = req.query.tag || ''
  const imgPath = `/Items/${itemId}/Images/${imgType}?tag=${tag}&quality=90&maxWidth=400`
  const options = {
    hostname: 'localhost', port: 8096,
    path: imgPath, method: 'GET',
    headers: { 'Authorization': JELLY_AUTH_HEADER },
    timeout: 10000
  }
  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers)
    proxyRes.pipe(res, { end: true })
  })
  proxyReq.on('error', () => { if (!res.headersSent) res.status(502).end() })
  proxyReq.on('timeout', () => { proxyReq.destroy(); if (!res.headersSent) res.status(504).end() })
  proxyReq.end()
})

// Media recenti (film + episodi con progress bar)
app.get('/jellyfin/latest', authMiddleware, async (req, res) => {
  try {
    const items = await jellyGet(
      `/Users/${JELLY_USER_ID}/Items/Latest?Limit=16&Fields=RunTimeTicks,UserData,ImageTags,SeriesName,SeriesId,SeriesPrimaryImageTag,Overview&IncludeItemTypes=Movie,Episode&EnableImageTypes=Primary,Backdrop,Thumb`
    )
    res.json(Array.isArray(items) ? items : [])
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// Sessioni attive per remote control
app.get('/jellyfin/sessions', authMiddleware, async (req, res) => {
  try {
    const sessions = await jellyGet('/Sessions?ActiveWithinSeconds=960')
    res.json(Array.isArray(sessions) ? sessions : [])
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// Comandi playback remoto
app.post('/jellyfin/sessions/:sessionId/command', authMiddleware, async (req, res) => {
  const { sessionId } = req.params
  const { command, seekPositionTicks, volume } = req.body
  try {
    let p
    if (command === 'Pause') p = `/Sessions/${sessionId}/Playing/Pause`
    else if (command === 'Unpause') p = `/Sessions/${sessionId}/Playing/Unpause`
    else if (command === 'Stop') p = `/Sessions/${sessionId}/Playing/Stop`
    else if (command === 'Seek') p = `/Sessions/${sessionId}/Playing/Seek?seekPositionTicks=${seekPositionTicks}`
    else if (command === 'VolumeUp') p = `/Sessions/${sessionId}/Command/VolumeUp`
    else if (command === 'VolumeDown') p = `/Sessions/${sessionId}/Command/VolumeDown`
    else if (command === 'Mute') p = `/Sessions/${sessionId}/Command/Mute`
    else if (command === 'Unmute') p = `/Sessions/${sessionId}/Command/Unmute`
    else return res.status(400).json({ error: 'Comando sconosciuto' })
    await jellyPost(p, {})
    res.json({ ok: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// Catalogo items (ricerca + browse)
app.get('/jellyfin/items', authMiddleware, async (req, res) => {
  const { search, parentId, type, limit = 20, startIndex = 0 } = req.query
  try {
    let qs = `Recursive=true&Fields=RunTimeTicks,UserData,ImageTags,SeriesName,Overview&Limit=${limit}&StartIndex=${startIndex}&EnableImageTypes=Primary`
    if (search) qs += `&SearchTerm=${encodeURIComponent(search)}`
    if (parentId) qs += `&ParentId=${parentId}`
    if (type) qs += `&IncludeItemTypes=${type}`
    const data = await jellyGet(`/Users/${JELLY_USER_ID}/Items?${qs}`)
    res.json(data)
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})


// Filebrowser autologin — restituisce JWT token per iframe autologin
app.get('/files/token', authMiddleware, async (req, res) => {
  try {
    const body = JSON.stringify({ username: 'pio', password: 'pioflix747pio' })
    const result = await new Promise((resolve, reject) => {
      const https = require('https')
      const options = {
        hostname: 'files.pioflix.win',
        port: 443, path: '/api/login', method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }
      const req2 = https.request(options, (r) => {
        let data = ''
        r.on('data', c => data += c)
        r.on('end', () => resolve(data.trim()))
      })
      req2.on('error', reject)
      req2.setTimeout(8000, () => { req2.destroy(); reject(new Error('timeout')) })
      req2.write(body)
      req2.end()
    })
    // Il token è direttamente il body (JWT raw)
    if (result && result.startsWith('eyJ')) {
      res.json({ token: result })
    } else {
      res.status(401).json({ error: 'Login Filebrowser fallito' })
    }
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})


// Jellyfin auth token per iframe deeplink autologin
app.get('/jellyfin/auth-token', authMiddleware, async (req, res) => {
  // Ritorna il token di sessione Jellyfin (già ottenuto all'avvio o fresco)
  try {
    const data = await jellyPost('/Users/AuthenticateByName', { Username: 'Federico', Pw: '747' })
    res.json({ token: data.AccessToken || null })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})


// ============================
// AI ASSISTANT ENDPOINT
// ============================
const Anthropic = require('@anthropic-ai/sdk')

// Carica API key da env o da file .env locale
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || (() => {
  try {
    const envFile = require('fs').readFileSync(require('path').join(__dirname, '.env'), 'utf8')
    const match = envFile.match(/ANTHROPIC_API_KEY=(.+)/)
    return match ? match[1].trim() : null
  } catch { return null }
})()

// Tool definitions per Claude
const AI_TOOLS = [
  {
    name: 'get_server_health',
    description: 'Ottieni stato del server: CPU, RAM, temperatura, disco, uptime',
    input_schema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_shopping_list',
    description: 'Ottieni la lista della spesa con articoli e quantità',
    input_schema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_weather',
    description: 'Ottieni meteo attuale da wttr.in per Lacedonia',
    input_schema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_jellyfin_latest',
    description: 'Ottieni ultimi media aggiunti o disponibili su Jellyfin (film e serie)',
    input_schema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_cam_status',
    description: 'Controlla se la telecamera di sicurezza è online',
    input_schema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_network_speed',
    description: 'Ottieni velocità di rete attuale del server (upload/download)',
    input_schema: { type: 'object', properties: {}, required: [] }
  }
]

// Esecutori dei tool
async function executeTool(toolName, token) {
  const authHeader = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  const localFetch = (url) => new Promise((resolve, reject) => {
    const u = new URL('http://localhost:3000' + url)
    const opts = { hostname: u.hostname, port: u.port, path: u.pathname + u.search, method: 'GET', headers: authHeader }
    const req = http.request(opts, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { try { resolve(JSON.parse(d)) } catch { resolve({}) } })
    })
    req.on('error', reject); req.setTimeout(8000, () => { req.destroy(); reject(new Error('timeout')) }); req.end()
  })

  switch(toolName) {
    case 'get_server_health': {
      const h = await localFetch('/server/health')
      return `CPU: ${h.cpu?.load}% @ ${h.cpu?.temp}°C | RAM: ${h.ram?.pct}% usata | Disco principale: ${h.disks?.[0]?.usedPercent}% usato | Uptime: ${Math.floor((h.uptime||0)/3600)}h`
    }
    case 'get_shopping_list': {
      const s = await localFetch('/api/shopping-list/list')
      if (!s || !Array.isArray(s) || s.length === 0) return 'Lista della spesa vuota.'
      const items = s.map(i => `- ${i.name || i.item || i.description || JSON.stringify(i)}${i.quantity ? ' x' + i.quantity : ''}${i.checked || i.done ? ' ✓' : ''}`).join('\n')
      return `Lista della spesa (${s.length} articoli):\n${items}`
    }
    case 'get_weather': {
      const w = await new Promise((resolve, reject) => {
        const https = require('https')
        const req = https.get('https://wttr.in/Lacedonia?format=j1', res => {
          let d = ''; res.on('data', c => d += c)
          res.on('end', () => { try { resolve(JSON.parse(d)) } catch { resolve({}) } })
        })
        req.on('error', reject); req.setTimeout(8000, () => { req.destroy(); reject(new Error('timeout')) })
      })
      const cur = w.current_condition?.[0]
      if (!cur) return 'Meteo non disponibile.'
      return `Meteo Lacedonia: ${cur.temp_C}°C (percepita ${cur.FeelsLikeC}°C) | ${cur.weatherDesc?.[0]?.value} | Umidità: ${cur.humidity}% | Vento: ${cur.windspeedKmph} km/h`
    }
    case 'get_jellyfin_latest': {
      const j = await localFetch('/jellyfin/latest')
      if (!Array.isArray(j) || j.length === 0) return 'Nessun media disponibile.'
      const items = j.slice(0, 8).map(i => {
        const pct = i.UserData?.PlaybackPositionTicks && i.RunTimeTicks
          ? Math.round((i.UserData.PlaybackPositionTicks / i.RunTimeTicks) * 100) : 0
        const label = i.Type === 'Episode'
          ? `${i.SeriesName} S${String(i.ParentIndexNumber||0).padStart(2,'0')}E${String(i.IndexNumber||0).padStart(2,'0')}`
          : i.Name
        return `- ${label}${pct > 0 && pct < 100 ? ` (visto ${pct}%)` : i.UserData?.Played ? ' (visto)' : ''}`
      }).join('\n')
      return `Ultimi aggiunti su Jellyfin:\n${items}`
    }
    case 'get_cam_status': {
      try {
        const result = await new Promise((res, rej) => {
          const req = http.get('http://localhost:9997/v3/paths/list', r => {
            let d = ''; r.on('data', c => d += c)
            r.on('end', () => { try { res(JSON.parse(d)) } catch { res({}) } })
          })
          req.on('error', rej); req.setTimeout(3000, () => { req.destroy(); rej(new Error('timeout')) })
        })
        const cam = result.items?.find(p => p.name === 'cam')
        return cam ? `Camera: ${cam.ready ? 'ONLINE' : 'OFFLINE'}${cam.readyTime ? ` (online da ${new Date(cam.readyTime).toLocaleTimeString('it-IT')})` : ''}` : 'Camera: stream non trovato'
      } catch(e) {
        return `Camera: impossibile verificare (${e.message})`
      }
    }
    case 'get_network_speed': {
      const n = await localFetch('/server/netspeed')
      return `Rete server: ↓${(n.rx_kbps||0).toFixed(0)} kbps | ↑${(n.tx_kbps||0).toFixed(0)} kbps`
    }
    default:
      return 'Tool non disponibile.'
  }
}

app.post('/ai/chat', authMiddleware, async (req, res) => {
  if (!ANTHROPIC_API_KEY) {
    return res.status(503).json({ error: 'API key Anthropic non configurata. Aggiungi ANTHROPIC_API_KEY nel file server/.env' })
  }

  const { messages } = req.body
  if (!messages || !Array.isArray(messages)) return res.status(400).json({ error: 'messages mancante' })

  // Estrae il token dal header per passarlo ai tool
  const token = req.headers['authorization']?.slice(7)

  try {
    const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY })

    // Estrae username dal token per personalizzare le risposte
    let callerName = 'utente'
    try {
      const decoded = jwt.verify(token, JWT_SECRET)
      callerName = decoded.username ? decoded.username.charAt(0).toUpperCase() + decoded.username.slice(1) : 'utente'
    } catch {}

    const SYSTEM = `Sei l'Assistente della famiglia Pio, l'AI integrata in Pio House Deluxe — il dashboard domotico di casa.
Il tuo nome è "Assistente" o "Assistente della famiglia Pio". Non sei Claude, non sei un AI generico: sei l'Assistente di casa.
Stai parlando con ${callerName}. Chiamalo per nome quando è naturale farlo.
Sei conciso, diretto, un po' informale ma sempre rispettoso. Rispondi sempre in italiano.
Hai accesso a strumenti per leggere lo stato della casa in tempo reale: usali sempre quando ti chiedono dati su server, meteo, spesa, jellyfin o telecamera.
Non inventare mai dati: se un tool fallisce, dillo con chiarezza.
Se ti chiedono chi sei, rispondi che sei l'Assistente della famiglia Pio.`

    // Agentic loop con tool calls
    let currentMessages = messages.map(m => ({ role: m.role, content: m.content }))
    let finalReply = ''
    let iterations = 0
    const MAX_ITER = 5

    while (iterations < MAX_ITER) {
      iterations++
      const response = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        system: SYSTEM,
        tools: AI_TOOLS,
        messages: currentMessages,
      })

      if (response.stop_reason === 'end_turn') {
        finalReply = response.content.filter(b => b.type === 'text').map(b => b.text).join('')
        break
      }

      if (response.stop_reason === 'tool_use') {
        const toolUseBlocks = response.content.filter(b => b.type === 'tool_use')
        currentMessages.push({ role: 'assistant', content: response.content })

        const toolResults = await Promise.all(toolUseBlocks.map(async (tb) => {
          const result = await executeTool(tb.name, token).catch(e => `Errore: ${e.message}`)
          return { type: 'tool_result', tool_use_id: tb.id, content: result }
        }))
        currentMessages.push({ role: 'user', content: toolResults })
        continue
      }

      // Fallback
      finalReply = response.content.filter(b => b.type === 'text').map(b => b.text).join('') || 'Risposta non disponibile.'
      break
    }

    res.json({ reply: finalReply || 'Nessuna risposta generata.' })
  } catch(e) {
    console.error('AI error:', e.message)
    res.status(500).json({ error: `Errore AI: ${e.message}` })
  }
})

app.use(express.static(path.join(__dirname, '../dist')))
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../dist/index.html')))
app.listen(PORT, '0.0.0.0', () => console.log('Pio House Deluxe running on :' + PORT))
