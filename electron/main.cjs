const {
  app,
  BrowserWindow,
  clipboard,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  shell,
  Tray,
} = require('electron')
const crypto = require('node:crypto')
const path = require('node:path')

const isDev = Boolean(process.env.ELECTRON_START_URL)
let mainWindow = null
let tray = null
let isQuitting = false
let clipboardWatchActive = true
let lastImageHash = ''
let clipboardTimer = null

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
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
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
          title: 'WhatWasIT? — Screenshot Captured',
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
  createMainWindow()
  createSystemTray()
  startOsClipboardWatcher()

  globalShortcut.register('CommandOrControl+Shift+V', () => {
    showAndFocusWindow()
    mainWindow?.webContents.send('desktop:open-quick-capture')
  })

  ipcMain.handle('desktop:set-auto-watch', (_event, enabled) => {
    clipboardWatchActive = Boolean(enabled)
    return clipboardWatchActive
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
