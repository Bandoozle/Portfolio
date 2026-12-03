/**
 * Warm the cache for project stills and hero photos after the page has loaded,
 * so later sections feel instant without competing with first paint.
 *
 * Videos are deliberately not preloaded: they are several MB each. The grid
 * shows a lightweight poster and only fetches a video when its card is visible.
 */
import about1 from './images/optimized/about1.webp'
import about2 from './images/optimized/about2.webp'
import about3 from './images/optimized/about3.webp'
import about4 from './images/optimized/about4.webp'
import { portfolioProjects } from './data/portfolioProjects'

let started = false

const unique = (urls: (string | undefined)[]) =>
  [...new Set(urls.filter((url): url is string => Boolean(url)))]

const idle = (fn: () => void, timeout = 900) => {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => fn(), { timeout })
  } else {
    window.setTimeout(fn, 48)
  }
}

const preloadImage = (url: string) =>
  new Promise<void>((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onerror = () => resolve()
    img.src = url
    // Decode off the main thread now so the first scroll past the grid doesn't stall.
    if (typeof img.decode === 'function') void img.decode().then(() => resolve(), () => resolve())
    else img.onload = () => resolve()
  })

/** Respect data-saver / very slow connections. */
const shouldSkip = () => {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
  }).connection
  return Boolean(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? ''))
}

/** Start background preloads once. Safe to call multiple times. */
export const preloadPortfolioAssets = () => {
  if (started || typeof window === 'undefined') return
  started = true
  if (shouldSkip()) return

  const queue = unique([
    about1,
    about2,
    about3,
    about4,
    ...portfolioProjects.map((project) => project.poster ?? project.image),
  ])
  let index = 0

  const pump = () => {
    const url = queue[index]
    if (!url) return
    index += 1
    void preloadImage(url).finally(() => idle(pump, 1200))
  }

  const begin = () => idle(pump, 1500)
  if (document.readyState === 'complete') begin()
  else window.addEventListener('load', begin, { once: true })
}
