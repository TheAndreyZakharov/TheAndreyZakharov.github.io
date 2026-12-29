import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'publication-pdf-alias',
    configureServer(server) {
      // Match the per-paper copies produced by prerender on GitHub Pages.
      server.middlewares.use((request, response, next) => {
        request.url = request.url.replace(/^\/ru\/publications\/([a-z0-9-]+)\/article\.pdf(?=\?|$)/, '/publications/$1.pdf')
        next()
      })
    },
  }],
})
