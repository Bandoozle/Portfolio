/**
 * Favicon motion: the ribbon flows through the M about every 10s, then holds.
 *
 *  Firefox   animates /favicon.svg itself (CSS inside the SVG).
 *  Chromium  draws an SVG favicon once and never animates it. Here the icon link briefly
 *            steps through still frames of that same SVG, ~20fps for 1.8s per pass.
 *            The frames are built once from the cached SVG, and nothing runs between passes
 *            except one timer. A hidden tab (timers there are throttled, so motion would
 *            only stutter) restores the static mark at once.
 *  reduced   prefers-reduced-motion: reduce swaps in a still copy of the SVG in every
 *            browser. Not every engine applies the media query inside an SVG favicon
 *            (Firefox doesn't), so this doesn't rely on it.
 *  others    Safari keeps the static mark or the PNG/ICO fallback.
 */

const FIRST_DELAY = 2200 // ms after load before the first pass
const PERIOD = 10000 // one pass every 10s, as in favicon.svg
const FLOW = 1800 // length of a pass
const FRAME = 50 // ~20fps is smooth at favicon size
const TRAVEL = 1.7296 // dash period in favicon.svg (path + hidden lead-in)

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const toUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`

export const startFaviconMotion = () => {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]')
  if (!link) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const animated = link.getAttribute('href')!
  // Chromium only (navigator.userAgentData): it needs frame stepping to show motion.
  const stepFrames = 'userAgentData' in navigator

  fetch(animated)
    .then((r) => (r.ok ? r.text() : Promise.reject()))
    .then((svg) => {
      const still = svg.replace(/<style>[\s\S]*?<\/style>/, '')
      if (!still.includes('stroke-dashoffset="0"')) return
      const stillUri = toUri(still)
      const count = Math.round(FLOW / FRAME)
      const frames = stepFrames
        ? Array.from({ length: count }, (_, i) => {
            const offset = (-TRAVEL * easeInOutCubic((i + 1) / count)).toFixed(4)
            return toUri(still.replace('stroke-dashoffset="0"', `stroke-dashoffset="${offset}"`))
          })
        : []

      let timer = 0
      const rest = () => {
        const href = reduce.matches ? stillUri : animated
        if (link.getAttribute('href') !== href) link.setAttribute('href', href)
      }
      const play = (i: number) => {
        if (i >= frames.length) {
          rest() // the last frame equals the mark at rest
          timer = window.setTimeout(() => play(0), PERIOD - FLOW)
          return
        }
        link.setAttribute('href', frames[i])
        timer = window.setTimeout(() => play(i + 1), FRAME)
      }
      const sync = () => {
        window.clearTimeout(timer)
        rest()
        if (stepFrames && !reduce.matches && !document.hidden) timer = window.setTimeout(() => play(0), FIRST_DELAY)
      }

      reduce.addEventListener('change', sync)
      if (stepFrames) document.addEventListener('visibilitychange', sync)
      sync()
    })
    .catch(() => {})
}
