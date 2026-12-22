import type { MouseEvent } from 'react'

/** True when the portfolio is shown inside the desktop's Portfolio window. */
export const inDesktopWindow = typeof window !== 'undefined' && window.self !== window.top

/** Inside the window, "Back to desktop" closes the window instead of loading the desktop in it. */
export const backToDesktop = (event: MouseEvent<HTMLAnchorElement>) => {
  if (!inDesktopWindow) return
  event.preventDefault()
  window.parent.postMessage({ type: 'portfolio:close' }, window.location.origin)
}
