import React from 'react'
import ReactDOM from 'react-dom/client'
import PortfolioRoot from './PortfolioRoot.tsx'
import './index.css'
import { startFaviconMotion } from './brand/faviconMotion'
import { installInterfaceSound } from './sound/interfaceSound'

installInterfaceSound()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PortfolioRoot />
  </React.StrictMode>,
)

// After load, so the favicon motion never competes with first paint.
if (document.readyState === 'complete') startFaviconMotion()
else window.addEventListener('load', startFaviconMotion, { once: true })
