const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('whatwasitElectron', {
  isElectron: true,
  platform: process.platform,
  onScreenshotCaptured: (callback) => {
    const handler = (_event, payload) => callback(payload)
    ipcRenderer.on('desktop:screenshot-captured', handler)
    return () => ipcRenderer.removeListener('desktop:screenshot-captured', handler)
  },
  onOpenCapturedModal: (callback) => {
    const handler = (_event, payload) => callback(payload)
    ipcRenderer.on('desktop:open-captured-modal', handler)
    return () => ipcRenderer.removeListener('desktop:open-captured-modal', handler)
  },
  onOpenQuickCapture: (callback) => {
    const handler = () => callback()
    ipcRenderer.on('desktop:open-quick-capture', handler)
    return () => ipcRenderer.removeListener('desktop:open-quick-capture', handler)
  },
  setAutoWatch: (enabled) => ipcRenderer.invoke('desktop:set-auto-watch', Boolean(enabled)),
  notifyDevice: (payload) => ipcRenderer.invoke('desktop:notify', payload),
  googleOAuthSignIn: (clientId) => ipcRenderer.invoke('desktop:google-oauth', clientId),
  onNavigate: (callback) => {
    const handler = (_event, route) => callback(route)
    ipcRenderer.on('desktop:navigate', handler)
    return () => ipcRenderer.removeListener('desktop:navigate', handler)
  },

  // Local File Organizer & Monitor APIs
  organizerConnectDownloads: () => ipcRenderer.invoke('organizer:connect-downloads'),
  organizerPickFolder: () => ipcRenderer.invoke('organizer:pick-folder'),
  organizerScanNow: () => ipcRenderer.invoke('organizer:scan-now'),
  organizerListFiles: () => ipcRenderer.invoke('organizer:list-files'),
  organizerSetWatch: (enabled) => ipcRenderer.invoke('organizer:set-watch', Boolean(enabled)),
  organizerSetConfig: (config) => ipcRenderer.invoke('organizer:set-config', config),
  organizerEditFile: (payload) => ipcRenderer.invoke('organizer:edit-file', payload),
  organizerOpenPath: (targetPath) => ipcRenderer.invoke('organizer:open-path', targetPath),
  onFileOrganized: (callback) => {
    const handler = (_event, record) => callback(record)
    ipcRenderer.on('organizer:file-organized', handler)
    return () => ipcRenderer.removeListener('organizer:file-organized', handler)
  },

  // Strictly-Local Computer File Explorer APIs
  fsExplorerGetStatus: () => ipcRenderer.invoke('fs-explorer:get-status'),
  fsExplorerGrantPermission: () => ipcRenderer.invoke('fs-explorer:grant-permission'),
  fsExplorerRevokePermission: () => ipcRenderer.invoke('fs-explorer:revoke-permission'),
  fsExplorerListDir: (dirPath) => ipcRenderer.invoke('fs-explorer:list-dir', dirPath),
  fsExplorerReadPreview: (filePath) => ipcRenderer.invoke('fs-explorer:read-preview', filePath),
  fsExplorerOpenItem: (targetPath) => ipcRenderer.invoke('fs-explorer:open-item', targetPath),
  fsExplorerRevealItem: (targetPath) => ipcRenderer.invoke('fs-explorer:reveal-item', targetPath),
  fsExplorerPickFolders: () => ipcRenderer.invoke('fs-explorer:pick-folders'),

  // GitHub Auto-Updater APIs
  updaterGetVersion: () => ipcRenderer.invoke('updater:get-version'),
  updaterCheck: () => ipcRenderer.invoke('updater:check'),
  updaterInstallNow: () => ipcRenderer.invoke('updater:install-now'),
  onUpdaterStatus: (callback) => {
    const handler = (_event, payload) => callback(payload)
    ipcRenderer.on('updater:status', handler)
    return () => ipcRenderer.removeListener('updater:status', handler)
  },
})
