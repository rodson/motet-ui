import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The browser only ever talks to the Vite dev server. `/api/chat` is proxied to
// the tiny Node server in `server/`, which is the only process holding the key.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/chat': 'http://127.0.0.1:8787',
    },
  },
})
