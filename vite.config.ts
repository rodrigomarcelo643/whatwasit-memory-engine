import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.ELECTRON_BUILD === 'true' ? './' : '/',
  plugins: [
    vue(),
    vueJsx(),
    vueDevTools(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
    proxy: {
      '/admin-api': {
        target: process.env.VITE_API_ORIGIN || 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/admin-api/, '/whatwasit-app/backend/admin/api'),
      },
      '/api': {
        target: process.env.VITE_API_ORIGIN || 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => `/whatwasit-app/backend${path}`,
      },
    },
  },
})
