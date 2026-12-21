import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Dev-only React routes (see src/PortfolioRoot.tsx) live in portfolio.html, not the desktop page. */
const portfolioDevRoutes = (): Plugin => ({
  name: 'portfolio-dev-routes',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url && /^\/engineering-preview\/?(\?.*)?$/.test(req.url)) req.url = '/portfolio.html'
      next()
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), portfolioDevRoutes()],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: { desktop: 'index.html', portfolio: 'portfolio.html' }
    }
  }
})
