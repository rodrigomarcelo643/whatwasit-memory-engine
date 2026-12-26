const {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  shell,
  Tray,
} = require('electron')
const crypto = require('node:crypto')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')

const isDev = Boolean(process.env.ELECTRON_START_URL)

// Set clean OS App Name & Windows AppUserModelId (must NOT contain '?' — illegal in Windows userData paths)
app.setName('WhatWasIT')
if (process.platform === 'win32') {
  app.setAppUserModelId('WhatWasIT')
}
let mainWindow = null
let tray = null
let isQuitting = false
let clipboardWatchActive = true
let lastImageHash = ''
let clipboardTimer = null

// ==================== Native Local File Organizer (Downloads -> Categorized + Dated Folders) ====================
let organizerSourceDir = null
let organizerOutputDir = null
let organizerWatcher = null
let organizerAutoWatch = false
const organizerEvents = []

function getOrganizerConfigPath() {
  return path.join(app.getPath('userData'), 'organizer-config.json')
}

function saveOrganizerConfig() {
  try {
    fs.writeFileSync(
      getOrganizerConfigPath(),
      JSON.stringify({
        sourceDir: organizerSourceDir,
        outputDir: organizerOutputDir,
        autoWatch: organizerAutoWatch,
      }),
      'utf8',
    )
  } catch {
    // Ignore
  }
}

function loadOrganizerConfig() {
  try {
    const cfgPath = getOrganizerConfigPath()
    if (!fs.existsSync(cfgPath)) return
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'))
    if (parsed.sourceDir && fs.existsSync(parsed.sourceDir)) {
      organizerSourceDir = parsed.sourceDir
      organizerOutputDir = parsed.outputDir || path.join(parsed.sourceDir, 'WhatWasIT-Organized')
      fs.mkdirSync(organizerOutputDir, { recursive: true })
      if (parsed.autoWatch) {
        startNodeFolderWatcher()
      }
    }
  } catch {
    // Ignore malformed config
  }
}

const FILE_CATEGORY_MAP = {
  // PDFs & Documents
  pdf: 'PDFs & Documents',
  doc: 'PDFs & Documents',
  docx: 'PDFs & Documents',
  xls: 'PDFs & Documents',
  xlsx: 'PDFs & Documents',
  ppt: 'PDFs & Documents',
  pptx: 'PDFs & Documents',
  txt: 'PDFs & Documents',
  csv: 'PDFs & Documents',
  md: 'PDFs & Documents',
  // Images & Screenshots
  png: 'Images & Screenshots',
  jpg: 'Images & Screenshots',
  jpeg: 'Images & Screenshots',
  webp: 'Images & Screenshots',
  gif: 'Images & Screenshots',
  svg: 'Images & Screenshots',
  bmp: 'Images & Screenshots',
  heic: 'Images & Screenshots',
  // Videos & Audio
  mp4: 'Videos & Audio',
  mov: 'Videos & Audio',
  mkv: 'Videos & Audio',
  webm: 'Videos & Audio',
  mp3: 'Videos & Audio',
  wav: 'Videos & Audio',
  m4a: 'Videos & Audio',
  // Archives & Installers
  zip: 'Archives & Installers',
  rar: 'Archives & Installers',
  '7z': 'Archives & Installers',
  tar: 'Archives & Installers',
  gz: 'Archives & Installers',
  exe: 'Archives & Installers',
  msi: 'Archives & Installers',
  dmg: 'Archives & Installers',
  deb: 'Archives & Installers',
  apk: 'Archives & Installers',
}

function classifyExtension(fileName) {
  const ext = path.extname(fileName).replace('.', '').toLowerCase()
  return FILE_CATEGORY_MAP[ext] || 'Other Files'
}

function isTemporaryDownload(fileName) {
  const lower = fileName.toLowerCase()
  return (
    lower.endsWith('.crdownload') ||
    lower.endsWith('.part') ||
    lower.endsWith('.tmp') ||
    lower.endsWith('.download') ||
    lower.startsWith('~$') ||
    lower.startsWith('.')
  )
}

function formatDateParts(ms) {
  const d = new Date(ms || Date.now())
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return { monthFolder: `${yyyy}-${mm}`, dayPrefix: `${yyyy}-${mm}-${dd}` }
}

function nextSequencePrefix(targetDir, dayPrefix) {
  let maxSeq = 0
  if (fs.existsSync(targetDir)) {
    for (const name of fs.readdirSync(targetDir)) {
      const match = name.match(new RegExp(`^${dayPrefix}_(\\d{3})_`))
      if (match) {
        maxSeq = Math.max(maxSeq, Number(match[1]))
      }
    }
  }
  return String(maxSeq + 1).padStart(3, '0')
}

let organizerPrefs = {
  mode: 'by-name',
  rootFolderName: 'Organized-Files',
  addDatePrefix: false,
  groupByFirstLetter: true,
  nameRules: [
    { id: 'rule-receipts', keyword: 'receipt, invoice, bill, payment', folderName: 'Receipts' },
    { id: 'rule-work', keyword: 'resume, cv, report, doc, contract', folderName: 'Work & Docs' },
    { id: 'rule-snips', keyword: 'screenshot, snip, capture, img', folderName: 'Screenshots' },
  ],
}

function sanitizeNodeName(name, fallback) {
  const cleaned = String(name || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .trim()
    .replace(/\.+$/, '')
  return cleaned || fallback
}

function resolveNodeFolderForFile(baseName) {
  if (organizerPrefs.mode === 'by-name') {
    const lower = baseName.toLowerCase()
    const rules = Array.isArray(organizerPrefs.nameRules) ? organizerPrefs.nameRules : []
    for (const rule of rules) {
      const folder = sanitizeNodeName(rule?.folderName, '')
      if (!folder) continue
      const keywords = String(rule?.keyword || '')
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean)
      if (keywords.some((kw) => lower.includes(kw))) {
        return folder
      }
    }
    if (organizerPrefs.groupByFirstLetter) {
      const stripped = baseName.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, '').trim()
      const ch = stripped.charAt(0).toUpperCase()
      return /^[A-Z]$/.test(ch) ? ch : '0-9 & Symbols'
    }
  }
  return classifyExtension(baseName)
}

function ensureUniqueNodeFileName(dir, desiredName) {
  if (!fs.existsSync(path.join(dir, desiredName))) return desiredName
  const ext = path.extname(desiredName)
  const base = ext ? desiredName.slice(0, -ext.length) : desiredName
  let n = 2
  while (fs.existsSync(path.join(dir, `${base} (${n})${ext}`))) {
    n++
  }
  return `${base} (${n})${ext}`
}

function organizeSingleFileInNode(filePath) {
  if (!organizerOutputDir || !fs.existsSync(filePath)) return null
  const stat = fs.statSync(filePath)
  if (!stat.isFile()) return null

  const baseName = path.basename(filePath)
  if (isTemporaryDownload(baseName)) return null

  const category = resolveNodeFolderForFile(baseName)
  const { monthFolder, dayPrefix } = formatDateParts(stat.mtimeMs)
  const isDatedMode = organizerPrefs.mode === 'by-date-type'
  const destDir = isDatedMode
    ? path.join(organizerOutputDir, monthFolder, category)
    : path.join(organizerOutputDir, category)
  fs.mkdirSync(destDir, { recursive: true })

  const alreadyDated = /^\d{4}-\d{2}-\d{2}_\d{3}_/.test(baseName)
  const rawFinalName =
    organizerPrefs.addDatePrefix && !alreadyDated
      ? `${dayPrefix}_${nextSequencePrefix(destDir, dayPrefix)}_${baseName}`
      : baseName
  const finalName = ensureUniqueNodeFileName(destDir, rawFinalName)
  const destPath = path.join(destDir, finalName)

  try {
    fs.renameSync(filePath, destPath)
  } catch {
    fs.copyFileSync(filePath, destPath)
    fs.unlinkSync(filePath)
  }

  const record = {
    id: `org-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    originalName: baseName,
    organizedName: finalName,
    category,
    monthFolder,
    dayPrefix,
    relativePath: isDatedMode ? `${monthFolder}/${category}/${finalName}` : `${category}/${finalName}`,
    fullPath: destPath,
    sizeBytes: stat.size,
    ext: path.extname(baseName).replace('.', '').toLowerCase(),
    organizedAt: new Date().toISOString(),
  }

  organizerEvents.unshift(record)
  if (organizerEvents.length > 200) organizerEvents.pop()
  mainWindow?.webContents.send('organizer:file-organized', record)
  return record
}

function scanAndOrganizeAllInNode() {
  if (!organizerSourceDir || !organizerOutputDir) return []
  if (!fs.existsSync(organizerSourceDir)) return []
  fs.mkdirSync(organizerOutputDir, { recursive: true })

  const moved = []
  for (const entry of fs.readdirSync(organizerSourceDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    const full = path.join(organizerSourceDir, entry.name)
    try {
      const rec = organizeSingleFileInNode(full)
      if (rec) moved.push(rec)
    } catch {
      // Skip locked files currently being written
    }
  }
  return moved
}

function listOrganizedTreeInNode() {
  if (!organizerOutputDir || !fs.existsSync(organizerOutputDir)) return []
  const items = []
  for (const level1 of fs.readdirSync(organizerOutputDir, { withFileTypes: true })) {
    const level1Path = path.join(organizerOutputDir, level1.name)
    if (level1.isFile()) {
      const stat = fs.statSync(level1Path)
      const { monthFolder, dayPrefix } = formatDateParts(stat.mtimeMs)
      items.push({
        id: `root-${level1.name}`,
        originalName: level1.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
        organizedName: level1.name,
        category: 'Root',
        monthFolder,
        dayPrefix,
        relativePath: level1.name,
        fullPath: level1Path,
        sizeBytes: stat.size,
        ext: path.extname(level1.name).replace('.', '').toLowerCase(),
        organizedAt: new Date(stat.mtimeMs).toISOString(),
      })
      continue
    }
    if (!level1.isDirectory()) continue
    const isMonthDir = /^\d{4}-\d{2}$/.test(level1.name)

    for (const level2 of fs.readdirSync(level1Path, { withFileTypes: true })) {
      const level2Path = path.join(level1Path, level2.name)
      if (level2.isFile()) {
        const stat = fs.statSync(level2Path)
        const { monthFolder, dayPrefix } = formatDateParts(stat.mtimeMs)
        items.push({
          id: `${level1.name}-${level2.name}`,
          originalName: level2.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
          organizedName: level2.name,
          category: level1.name,
          monthFolder: isMonthDir ? level1.name : monthFolder,
          dayPrefix,
          relativePath: `${level1.name}/${level2.name}`,
          fullPath: level2Path,
          sizeBytes: stat.size,
          ext: path.extname(level2.name).replace('.', '').toLowerCase(),
          organizedAt: new Date(stat.mtimeMs).toISOString(),
        })
      } else if (level2.isDirectory()) {
        for (const level3 of fs.readdirSync(level2Path, { withFileTypes: true })) {
          if (!level3.isFile()) continue
          const fullPath = path.join(level2Path, level3.name)
          const stat = fs.statSync(fullPath)
          const { monthFolder, dayPrefix } = formatDateParts(stat.mtimeMs)
          items.push({
            id: `${level1.name}-${level2.name}-${level3.name}`,
            originalName: level3.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
            organizedName: level3.name,
            category: level2.name,
            monthFolder: isMonthDir ? level1.name : monthFolder,
            dayPrefix,
            relativePath: `${level1.name}/${level2.name}/${level3.name}`,
            fullPath,
            sizeBytes: stat.size,
            ext: path.extname(level3.name).replace('.', '').toLowerCase(),
            organizedAt: new Date(stat.mtimeMs).toISOString(),
          })
        }
      }
    }
  }
  return items.sort((a, b) => b.organizedAt.localeCompare(a.organizedAt))
}

function startNodeFolderWatcher() {
  stopNodeFolderWatcher()
  if (!organizerSourceDir || !fs.existsSync(organizerSourceDir)) return
  organizerAutoWatch = true
  try {
    organizerWatcher = fs.watch(organizerSourceDir, (_eventType, fileName) => {
      if (!organizerAutoWatch || !fileName || isTemporaryDownload(fileName)) return
      const fullPath = path.join(organizerSourceDir, fileName)
      // Wait briefly so browser finishes flushing the download
      setTimeout(() => {
        try {
          const rec = organizeSingleFileInNode(fullPath)
          if (rec && Notification.isSupported()) {
            new Notification({
              title: 'File Organized',
              body: `${rec.originalName} → ${rec.category}`,
              icon: getAppIconPath(),
            }).show()
          }
        } catch {
          // Ignore locked file
        }
      }, 1400)
    })
  } catch {
    organizerAutoWatch = false
  }
}

function stopNodeFolderWatcher() {
  organizerAutoWatch = false
  if (organizerWatcher) {
    try {
      organizerWatcher.close()
    } catch {
      // Ignore
    }
    organizerWatcher = null
  }
}

// Prevent multiple desktop instances
const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
}

function getAppIconPath() {
  const prodIcon = path.join(__dirname, '..', 'dist', 'icons', 'icon-512.png')
  const devIcon = path.join(__dirname, '..', 'public', 'icons', 'icon-512.png')
  return isDev ? devIcon : prodIcon
}

function showAndFocusWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  if (typeof mainWindow.moveTop === 'function') mainWindow.moveTop()
  mainWindow.focus()
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'WhatWasIT? (Unsa Gani To?) — Memory Vault',
    icon: getAppIconPath(),
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL(process.env.ELECTRON_START_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  // Keep Google OAuth popups working; open regular external links in OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://accounts.google.com')) {
      return { action: 'allow' }
    }
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url)
      return { action: 'deny' }
    }
    return { action: 'allow' }
  })

  // Minimize to System Tray on close so background OS screenshot watcher keeps running
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      mainWindow.hide()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function createSystemTray() {
  try {
    const icon = nativeImage.createFromPath(getAppIconPath()).resize({ width: 16, height: 16 })
    tray = new Tray(icon)
    tray.setToolTip('WhatWasIT? — Memory Vault (Listening for Screenshots)')

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open Memory Vault',
        click: () => showAndFocusWindow(),
      },
      {
        label: 'Quick Capture (Ctrl+Shift+V)',
        click: () => {
          showAndFocusWindow()
          mainWindow?.webContents.send('desktop:open-quick-capture')
        },
      },
      { type: 'separator' },
      {
        label: 'Auto-Detect OS Screenshots',
        type: 'checkbox',
        checked: clipboardWatchActive,
        click: (menuItem) => {
          clipboardWatchActive = menuItem.checked
        },
      },
      { type: 'separator' },
      {
        label: 'Quit WhatWasIT?',
        click: () => {
          isQuitting = true
          app.quit()
        },
      },
    ])

    tray.setContextMenu(contextMenu)
    tray.on('double-click', () => showAndFocusWindow())
  } catch {
    // Tray icon optional on headless Linux environments
  }
}

function startOsClipboardWatcher() {
  // Snapshot initial clipboard image so we don't trigger on an old screenshot at startup
  try {
    const initialImg = clipboard.readImage()
    if (!initialImg.isEmpty()) {
      lastImageHash = crypto.createHash('sha256').update(initialImg.toPNG()).digest('hex')
    }
  } catch {
    // Ignore
  }

  clipboardTimer = setInterval(() => {
    if (!clipboardWatchActive || !mainWindow) return
    try {
      const img = clipboard.readImage()
      if (img.isEmpty()) return

      const pngBuffer = img.toPNG()
      if (!pngBuffer || pngBuffer.length === 0) return

      const hash = crypto.createHash('sha256').update(pngBuffer).digest('hex')
      if (hash === lastImageHash) return
      lastImageHash = hash

      const dataUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`
      const sizeKb = Math.max(1, Math.round(pngBuffer.length / 1024))
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      const payload = {
        fingerprint: `electron-${hash.slice(0, 24)}`,
        dataUrl,
        fileName: `Desktop Snip ${stamp}.png`,
        source: 'Snipping Tool (Desktop)',
        sizeKb,
      }

      mainWindow.webContents.send('desktop:screenshot-captured', payload)

      // Show native OS notification so the user can click it from ANY external app!
      if (Notification.isSupported()) {
        const notif = new Notification({
          title: 'Screenshot Captured',
          body: `Click to save "${payload.fileName}" (${sizeKb} KB) to your Memory Vault.`,
          icon: getAppIconPath(),
        })
        notif.on('click', () => {
          showAndFocusWindow()
          mainWindow?.webContents.send('desktop:open-captured-modal', payload)
        })
        notif.show()
      }
    } catch {
      // Ignore transient clipboard lock errors
    }
  }, 1200)
}

app.on('second-instance', () => {
  showAndFocusWindow()
})

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) {
    app.quit()
    return
  }
  createMainWindow()
  createSystemTray()
  startOsClipboardWatcher()
  loadOrganizerConfig()

  globalShortcut.register('CommandOrControl+Shift+V', () => {
    showAndFocusWindow()
    mainWindow?.webContents.send('desktop:open-quick-capture')
  })

  ipcMain.handle('desktop:set-auto-watch', (_event, enabled) => {
    clipboardWatchActive = Boolean(enabled)
    return clipboardWatchActive
  })

  // On-device OS notifications for Reminders & Memory Resurfacing
  ipcMain.handle('desktop:notify', (_event, payload) => {
    if (!Notification.isSupported()) return false
    const title = String(payload?.title || 'WhatWasIT?').trim() || 'WhatWasIT?'
    const body = String(payload?.body || '').trim()
    const targetRoute = typeof payload?.route === 'string' ? payload.route : '/dashboard/resurfacing'
    const notif = new Notification({
      title,
      body,
      icon: getAppIconPath(),
    })
    notif.on('click', () => {
      showAndFocusWindow()
      mainWindow?.webContents.send('desktop:navigate', targetRoute)
    })
    notif.show()
    return true
  })

  // Google OAuth 2.0 System-Browser Loopback Flow (RFC 8252 compliant for packaged Electron file:// builds)
  let activeOAuthServer = null
  ipcMain.handle('desktop:google-oauth', async (_event, clientId) => {
    const cleanClientId = String(clientId || '').trim()
    if (!cleanClientId) {
      return { ok: false, error: 'Google Client ID is not configured.' }
    }

    if (activeOAuthServer) {
      try {
        activeOAuthServer.close()
      } catch {
        // Ignore
      }
      activeOAuthServer = null
    }

    const OAUTH_PORT = 43821
    const redirectUri = `http://localhost:${OAUTH_PORT}/oauth/callback`

    return new Promise((resolve) => {
      let settled = false
      const finish = (result) => {
        if (settled) return
        settled = true
        clearTimeout(timeoutId)
        if (activeOAuthServer) {
          try {
            activeOAuthServer.close()
          } catch {
            // Ignore
          }
          activeOAuthServer = null
        }
        resolve(result)
      }

      const callbackHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>WhatWasIT? — Completing Sign-In</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a}
    .card{max-width:400px;width:90%;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:32px 24px;text-align:center;box-shadow:0 18px 40px -18px rgba(15,23,42,.15)}
    h1{margin:0 0 8px;font-size:20px;font-weight:800}
    p{margin:0;font-size:13px;color:#475569;line-height:1.5}
    .ok{color:#059669}
    .err{color:#dc2626}
  </style>
</head>
<body>
  <div class="card">
    <h1 id="title">Completing Google Sign-In...</h1>
    <p id="msg">Returning you to WhatWasIT? Desktop App.</p>
  </div>
  <script>
    (function(){
      var hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      var search = new URLSearchParams(window.location.search);
      var token = hash.get('access_token');
      var err = hash.get('error') || search.get('error');
      var titleEl = document.getElementById('title');
      var msgEl = document.getElementById('msg');
      if (token) {
        fetch('/oauth/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: token })
        }).then(function(){
          titleEl.textContent = 'Signed in to WhatWasIT?';
          titleEl.className = 'ok';
          msgEl.textContent = 'You can close this browser tab and return to the WhatWasIT? Desktop App.';
          setTimeout(function(){ window.close(); }, 1200);
        });
      } else {
        fetch('/oauth/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: err || 'Google sign-in was cancelled.' })
        }).finally(function(){
          titleEl.textContent = 'Sign-in not completed';
          titleEl.className = 'err';
          msgEl.textContent = err || 'You can close this tab and try again in WhatWasIT?.';
        });
      }
    })();
  </script>
</body>
</html>`

      const server = http.createServer((req, res) => {
        const reqUrl = req.url || '/'
        if (req.method === 'GET' && reqUrl.startsWith('/oauth/callback')) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(callbackHtml)
          return
        }
        if (req.method === 'POST' && reqUrl === '/oauth/complete') {
          let body = ''
          req.on('data', (chunk) => {
            body += chunk.toString()
          })
          req.on('end', () => {
            res.writeHead(200, { 'Content-Type': 'application/json' })
            res.end('{"ok":true}')
            try {
              const parsed = JSON.parse(body || '{}')
              showAndFocusWindow()
              if (parsed.accessToken) {
                finish({ ok: true, accessToken: String(parsed.accessToken) })
              } else {
                finish({ ok: false, error: String(parsed.error || 'Google sign-in was cancelled.') })
              }
            } catch {
              finish({ ok: false, error: 'Invalid OAuth callback response.' })
            }
          })
          return
        }
        res.writeHead(404)
        res.end('Not found')
      })

      activeOAuthServer = server
      const timeoutId = setTimeout(() => {
        finish({ ok: false, error: 'Google sign-in timed out. Please try again.' })
      }, 3 * 60 * 1000)

      server.on('error', () => {
        finish({
          ok: false,
          error: 'Could not start local sign-in listener on port 43821. Please close any duplicate sign-in tab and try again.',
        })
      })

      server.listen(OAUTH_PORT, '127.0.0.1', () => {
        const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
        authUrl.searchParams.set('client_id', cleanClientId)
        authUrl.searchParams.set('redirect_uri', redirectUri)
        authUrl.searchParams.set('response_type', 'token')
        authUrl.searchParams.set('scope', 'openid email profile')
        authUrl.searchParams.set('prompt', 'select_account')
        shell.openExternal(authUrl.toString())
      })
    })
  })

  // Native File Organizer IPC handlers
  ipcMain.handle('organizer:connect-downloads', async () => {
    const downloadsPath = app.getPath('downloads')
    organizerSourceDir = downloadsPath
    organizerOutputDir = path.join(downloadsPath, 'WhatWasIT-Organized')
    fs.mkdirSync(organizerOutputDir, { recursive: true })
    saveOrganizerConfig()
    return {
      sourceDir: organizerSourceDir,
      outputDir: organizerOutputDir,
      autoWatch: organizerAutoWatch,
      files: listOrganizedTreeInNode(),
    }
  })

  ipcMain.handle('organizer:pick-folder', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Folder to Monitor & Organize',
      defaultPath: app.getPath('downloads'),
      properties: ['openDirectory'],
    })
    if (res.canceled || res.filePaths.length === 0) return null
    organizerSourceDir = res.filePaths[0]
    organizerOutputDir = path.join(organizerSourceDir, 'WhatWasIT-Organized')
    fs.mkdirSync(organizerOutputDir, { recursive: true })
    saveOrganizerConfig()
    return {
      sourceDir: organizerSourceDir,
      outputDir: organizerOutputDir,
      autoWatch: organizerAutoWatch,
      files: listOrganizedTreeInNode(),
    }
  })

  ipcMain.handle('organizer:scan-now', async () => {
    const moved = scanAndOrganizeAllInNode()
    return {
      movedCount: moved.length,
      moved,
      files: listOrganizedTreeInNode(),
    }
  })

  ipcMain.handle('organizer:list-files', async () => {
    return {
      sourceDir: organizerSourceDir,
      outputDir: organizerOutputDir,
      autoWatch: organizerAutoWatch,
      files: listOrganizedTreeInNode(),
    }
  })

  ipcMain.handle('organizer:set-watch', async (_event, enabled) => {
    if (enabled) startNodeFolderWatcher()
    else stopNodeFolderWatcher()
    saveOrganizerConfig()
    return { autoWatch: organizerAutoWatch }
  })

  ipcMain.handle('organizer:set-config', async (_event, cfg) => {
    if (cfg && typeof cfg === 'object') {
      organizerPrefs = {
        mode: ['by-name', 'by-type', 'by-date-type'].includes(cfg.mode) ? cfg.mode : 'by-name',
        rootFolderName: sanitizeNodeName(cfg.rootFolderName, 'Organized-Files'),
        addDatePrefix: Boolean(cfg.addDatePrefix),
        groupByFirstLetter: typeof cfg.groupByFirstLetter === 'boolean' ? cfg.groupByFirstLetter : true,
        nameRules: Array.isArray(cfg.nameRules) ? cfg.nameRules : [],
      }
      if (organizerSourceDir) {
        organizerOutputDir = path.join(organizerSourceDir, organizerPrefs.rootFolderName)
        fs.mkdirSync(organizerOutputDir, { recursive: true })
      }
      saveOrganizerConfig()
    }
    return {
      sourceDir: organizerSourceDir,
      outputDir: organizerOutputDir,
      autoWatch: organizerAutoWatch,
      files: listOrganizedTreeInNode(),
    }
  })

  ipcMain.handle('organizer:edit-file', async (_event, payload) => {
    try {
      const srcPath = payload?.fullPath
      if (!srcPath || !fs.existsSync(srcPath) || !organizerOutputDir) {
        return { ok: false, error: 'File not found on disk.', files: listOrganizedTreeInNode() }
      }
      const safeName = sanitizeNodeName(payload?.newName, path.basename(srcPath))
      const safeFolder = sanitizeNodeName(payload?.newFolder, 'Other Files')
      const destDir = path.join(organizerOutputDir, safeFolder)
      fs.mkdirSync(destDir, { recursive: true })

      const targetName =
        path.dirname(srcPath).toLowerCase() === destDir.toLowerCase() &&
        path.basename(srcPath).toLowerCase() === safeName.toLowerCase()
          ? safeName
          : ensureUniqueNodeFileName(destDir, safeName)
      const destPath = path.join(destDir, targetName)

      if (srcPath !== destPath) {
        try {
          fs.renameSync(srcPath, destPath)
        } catch {
          fs.copyFileSync(srcPath, destPath)
          fs.unlinkSync(srcPath)
        }
      }
      return { ok: true, files: listOrganizedTreeInNode() }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to rename or move file.',
        files: listOrganizedTreeInNode(),
      }
    }
  })

  ipcMain.handle('organizer:open-path', async (_event, targetPath) => {
    if (targetPath && fs.existsSync(targetPath)) {
      await shell.openPath(targetPath)
      return true
    }
    return false
  })

  // ==================== Strictly-Local Computer File Explorer IPC ====================
  let computerExplorerGranted = false
  const explorerConfigPath = () => path.join(app.getPath('userData'), 'computer-explorer-config.json')

  function loadExplorerConfig() {
    try {
      const p = explorerConfigPath()
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'))
        computerExplorerGranted = Boolean(parsed?.granted)
      }
    } catch {
      computerExplorerGranted = false
    }
  }

  function saveExplorerConfig() {
    try {
      fs.writeFileSync(explorerConfigPath(), JSON.stringify({ granted: computerExplorerGranted }, null, 2))
    } catch {
      // Ignore write errors
    }
  }

  function getComputerRoots() {
    const roots = []
    const known = [
      { id: 'home', label: 'Home', key: 'home', kind: 'quick' },
      { id: 'desktop', label: 'Desktop', key: 'desktop', kind: 'quick' },
      { id: 'documents', label: 'Documents', key: 'documents', kind: 'quick' },
      { id: 'downloads', label: 'Downloads', key: 'downloads', kind: 'quick' },
      { id: 'pictures', label: 'Pictures', key: 'pictures', kind: 'quick' },
      { id: 'videos', label: 'Videos', key: 'videos', kind: 'quick' },
      { id: 'music', label: 'Music', key: 'music', kind: 'quick' },
    ]
    for (const item of known) {
      try {
        const dirPath = app.getPath(item.key)
        if (dirPath && fs.existsSync(dirPath)) {
          roots.push({ id: item.id, label: item.label, path: dirPath, kind: item.kind })
        }
      } catch {
        // Skip unavailable OS path
      }
    }

    if (process.platform === 'win32') {
      const letters = 'CDEFGHIJKLMNOPQRSTUVWXYZ'
      for (const ch of letters) {
        const drive = `${ch}:\\`
        try {
          if (fs.existsSync(drive)) {
            roots.push({ id: `drive-${ch.toLowerCase()}`, label: `Local Disk (${ch}:)`, path: drive, kind: 'drive' })
          }
        } catch {
          // Ignore unreadable drive
        }
      }
    } else {
      roots.push({ id: 'root-fs', label: 'Computer (/)', path: '/', kind: 'drive' })
      if (process.platform === 'darwin' && fs.existsSync('/Volumes')) {
        roots.push({ id: 'volumes', label: 'Volumes', path: '/Volumes', kind: 'drive' })
      }
    }

    return roots
  }

  loadExplorerConfig()

  ipcMain.handle('fs-explorer:get-status', async () => {
    return {
      granted: computerExplorerGranted,
      roots: computerExplorerGranted ? getComputerRoots() : [],
    }
  })

  ipcMain.handle('fs-explorer:grant-permission', async () => {
    computerExplorerGranted = true
    saveExplorerConfig()
    return {
      granted: true,
      roots: getComputerRoots(),
    }
  })

  ipcMain.handle('fs-explorer:revoke-permission', async () => {
    computerExplorerGranted = false
    saveExplorerConfig()
    return {
      granted: false,
      roots: [],
    }
  })

  ipcMain.handle('fs-explorer:list-dir', async (_event, targetDir) => {
    if (!computerExplorerGranted) {
      return { error: 'Permission not granted', path: targetDir || '', parentPath: null, entries: [] }
    }
    const resolved = path.resolve(targetDir || app.getPath('home'))
    const entries = []
    try {
      const dirents = fs.readdirSync(resolved, { withFileTypes: true })
      for (const d of dirents) {
        if (entries.length >= 400) break
        const fullPath = path.join(resolved, d.name)
        let sizeBytes = 0
        let modifiedMs = 0
        let isDirectory = d.isDirectory()
        try {
          const stat = fs.statSync(fullPath)
          isDirectory = stat.isDirectory()
          sizeBytes = isDirectory ? 0 : stat.size
          modifiedMs = stat.mtimeMs
        } catch {
          // Skip protected/locked OS entries cleanly
          continue
        }
        const ext = isDirectory ? '' : path.extname(d.name).replace(/^\./, '').toLowerCase()
        entries.push({
          name: d.name,
          path: fullPath,
          isDirectory,
          sizeBytes,
          modifiedMs,
          ext,
        })
      }
    } catch (err) {
      return {
        error: err && err.message ? err.message : 'Unable to read folder',
        path: resolved,
        parentPath: path.dirname(resolved) !== resolved ? path.dirname(resolved) : null,
        entries: [],
      }
    }

    entries.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    })

    const parent = path.dirname(resolved)
    return {
      error: null,
      path: resolved,
      parentPath: parent !== resolved ? parent : null,
      entries,
    }
  })

  ipcMain.handle('fs-explorer:read-preview', async (_event, filePath) => {
    if (!computerExplorerGranted || !filePath || !fs.existsSync(filePath)) {
      return null
    }
    try {
      const stat = fs.statSync(filePath)
      if (stat.isDirectory()) return null
      const ext = path.extname(filePath).replace(/^\./, '').toLowerCase()
      const imageMimes = {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        webp: 'image/webp',
        gif: 'image/gif',
        bmp: 'image/bmp',
        svg: 'image/svg+xml',
      }
      if (imageMimes[ext] && stat.size <= 8 * 1024 * 1024) {
        const buf = fs.readFileSync(filePath)
        return {
          kind: 'image',
          dataUrl: `data:${imageMimes[ext]};base64,${buf.toString('base64')}`,
        }
      }
      const textExts = new Set([
        'txt', 'md', 'json', 'csv', 'log', 'xml', 'yml', 'yaml', 'ini',
        'js', 'ts', 'tsx', 'jsx', 'vue', 'html', 'css', 'scss', 'php', 'py', 'sql', 'sh', 'bat', 'ps1',
      ])
      if (textExts.has(ext) && stat.size <= 512 * 1024) {
        const raw = fs.readFileSync(filePath, 'utf8')
        return {
          kind: 'text',
          text: raw.slice(0, 14000),
          truncated: raw.length > 14000,
        }
      }
      return { kind: 'meta' }
    } catch {
      return null
    }
  })

  ipcMain.handle('fs-explorer:open-item', async (_event, targetPath) => {
    if (!computerExplorerGranted || !targetPath || !fs.existsSync(targetPath)) return false
    await shell.openPath(targetPath)
    return true
  })

  ipcMain.handle('fs-explorer:reveal-item', async (_event, targetPath) => {
    if (!computerExplorerGranted || !targetPath || !fs.existsSync(targetPath)) return false
    shell.showItemInFolder(targetPath)
    return true
  })

  ipcMain.handle('fs-explorer:pick-folders', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Select One or Multiple Folders to Pin',
      defaultPath: app.getPath('home'),
      properties: ['openDirectory', 'multiSelections'],
    })
    if (res.canceled || res.filePaths.length === 0) return []
    computerExplorerGranted = true
    saveExplorerConfig()
    return res.filePaths.map((fp) => ({
      id: `pinned-${fp}`,
      label: path.basename(fp) || fp,
      path: fp,
      kind: 'mounted',
    }))
  })

  // ==================== GitHub Releases Auto-Updater (Windows / macOS / Linux) ====================
  let autoUpdater = null
  try {
    autoUpdater = require('electron-updater').autoUpdater
  } catch {
    autoUpdater = null
  }

  let updaterTimer = null
  function emitUpdaterStatus(payload) {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('updater:status', {
        currentVersion: app.getVersion(),
        ...payload,
      })
    }
  }

  if (autoUpdater) {
    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = true

    autoUpdater.on('checking-for-update', () => {
      emitUpdaterStatus({ state: 'checking' })
    })

    autoUpdater.on('update-available', (info) => {
      emitUpdaterStatus({ state: 'available', version: info?.version || 'latest' })
    })

    autoUpdater.on('update-not-available', () => {
      emitUpdaterStatus({ state: 'up-to-date' })
    })

    autoUpdater.on('download-progress', (progress) => {
      emitUpdaterStatus({
        state: 'downloading',
        percent: Math.round(progress?.percent || 0),
      })
    })

    autoUpdater.on('update-downloaded', (info) => {
      const nextVersion = info?.version || 'latest'
      emitUpdaterStatus({ state: 'downloaded', version: nextVersion })

      if (Notification.isSupported()) {
        const notif = new Notification({
          title: 'WhatWasIT? Update Ready',
          body: `Version ${nextVersion} has been downloaded. Click to restart and install.`,
          icon: getAppIconPath(),
        })
        notif.on('click', () => {
          isQuitting = true
          autoUpdater.quitAndInstall(false, true)
        })
        notif.show()
      }
    })

    autoUpdater.on('error', (err) => {
      emitUpdaterStatus({
        state: 'error',
        message: err && err.message ? err.message : 'Update check failed.',
      })
    })

    // Only auto-check GitHub Releases in packaged installed desktop builds
    if (app.isPackaged) {
      setTimeout(() => {
        autoUpdater.checkForUpdatesAndNotify().catch(() => {})
      }, 5000)
      updaterTimer = setInterval(() => {
        autoUpdater.checkForUpdatesAndNotify().catch(() => {})
      }, 4 * 60 * 60 * 1000)
    }
  }

  ipcMain.handle('updater:get-version', () => app.getVersion())

  ipcMain.handle('updater:check', async () => {
    if (!autoUpdater || !app.isPackaged) {
      return { ok: false, reason: 'dev-mode', currentVersion: app.getVersion() }
    }
    try {
      await autoUpdater.checkForUpdates()
      return { ok: true, currentVersion: app.getVersion() }
    } catch (err) {
      return { ok: false, reason: err?.message || 'Unable to check updates', currentVersion: app.getVersion() }
    }
  })

  ipcMain.handle('updater:install-now', () => {
    if (autoUpdater && app.isPackaged) {
      isQuitting = true
      autoUpdater.quitAndInstall(false, true)
      return true
    }
    return false
  })

  app.on('before-quit', () => {
    if (updaterTimer) {
      clearInterval(updaterTimer)
      updaterTimer = null
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    } else {
      showAndFocusWindow()
    }
  })
})

app.on('before-quit', () => {
  isQuitting = true
  stopNodeFolderWatcher()
  if (clipboardTimer) {
    clearInterval(clipboardTimer)
    clipboardTimer = null
  }
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit()
  }
})
