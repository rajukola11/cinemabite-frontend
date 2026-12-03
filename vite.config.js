import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In dev, /api is forwarded to FastAPI, so the browser sees one origin (no CORS setup needed).
// `host: true` lets a phone on the same Wi-Fi open http://<your-laptop-ip>:5173.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true },
    },
  },
})
