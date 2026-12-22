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
})
