import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { usePwaInstall } from './composables/usePwaInstall'

// Capture PWA beforeinstallprompt as early as possible
usePwaInstall()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

const app = createApp(App)

app.config.errorHandler = (err, _instance, info) => {
  console.error('[Global Vue Error]', err, { info })
}

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Promise Rejection]', event.reason)
})

app.use(router)
app.mount('#app')
