/**
 * Interface sound effects, matching the desktop (public/after-hours/feedback.js).
 * Shares the desktop's mute preference so one switch quiets both pages.
 */
export type SoundId = 'click' | 'open' | 'close' | 'shift' | 'send' | 'tick' | 'on'

const KEY = 'ms-interface-sound'
const LEVEL = 0.62
const Context: typeof AudioContext | undefined =
  typeof window === 'undefined'
    ? undefined
    : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

let muted = false
try {
  muted = localStorage.getItem(KEY) === 'quiet'
} catch {}

let ctx: AudioContext | undefined
let out: GainNode | undefined
let burst: AudioBuffer | undefined
let last = 0
const listeners = new Set<() => void>()

function unlock() {
  if (!Context || muted || document.hidden) return
  try {
    if (!ctx) {
      ctx = new Context({ latencyHint: 'interactive' })
      out = ctx.createGain()
      out.gain.value = LEVEL
      out.connect(ctx.destination)
      burst = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.075), ctx.sampleRate)
      const lane = burst.getChannelData(0)
      for (let i = 0; i < lane.length; i++) lane[i] = Math.random() * 2 - 1
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    return ctx
  } catch {}
}

function ping(hz: number, level: number, duration: number, delay = 0, end = hz) {
  const c = ctx!
  const t = c.currentTime + delay
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.frequency.setValueAtTime(hz, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(level, t + 0.003)
  amp.gain.exponentialRampToValueAtTime(0.00005, t + duration)
  osc.connect(amp).connect(out!)
  osc.start(t)
  osc.stop(t + duration + 0.001)
}

function tick(hz = 1780, level = 0.095, delay = 0) {
  const c = ctx!
  const t = c.currentTime + delay
  const noise = c.createBufferSource()
  const filter = c.createBiquadFilter()
  const v = c.createGain()
  filter.type = 'bandpass'
  filter.frequency.value = hz
  filter.Q.value = 0.85
  noise.buffer = burst!
  v.gain.setValueAtTime(level, t)
  v.gain.exponentialRampToValueAtTime(0.00005, t + 0.036)
  noise.connect(filter).connect(v).connect(out!)
  noise.start(t)
  noise.stop(t + 0.042)
}

export function playSound(id: SoundId = 'click') {
  if (muted || document.hidden || !Context || !unlock()) return
  const now = performance.now()
  if (id === 'click' && now - last < 36) return
  last = now
  switch (id) {
    case 'open':
      ping(440, 0.105, 0.135, 0, 552)
      ping(659, 0.068, 0.175, 0.044, 710)
      break
    case 'close':
      ping(526, 0.087, 0.135, 0, 313)
      tick(1450, 0.075)
      break
    case 'shift':
      tick(1900, 0.092)
      ping(385, 0.12, 0.094, 0, 295)
      break
    case 'send':
      ping(520, 0.088, 0.134, 0, 860)
      ping(880, 0.045, 0.12, 0.061)
      break
    case 'tick':
      tick(1550, 0.076)
      ping(602, 0.045, 0.065, 0, 445)
      break
    case 'on':
      ping(554, 0.085, 0.15)
      ping(830, 0.075, 0.2, 0.078)
      break
    default:
      tick()
      ping(515, 0.082, 0.062, 0, 306)
  }
}

export const soundAvailable = () => Boolean(Context)
export const isMuted = () => muted

function applyMute(value: boolean) {
  muted = value
  if (ctx && out) out.gain.setTargetAtTime(muted ? 0 : LEVEL, ctx.currentTime, 0.006)
  listeners.forEach((fn) => fn())
}

export function setMuted(value: boolean) {
  applyMute(value)
  try {
    localStorage.setItem(KEY, value ? 'quiet' : 'on')
  } catch {}
  if (!value) playSound('on')
}

export function subscribeMute(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/**
 * One capture-phase listener sounds every control. Elements can pick a cue with
 * data-sound="open|close|shift|send|tick", or opt out with data-sound="none".
 */
export function installInterfaceSound() {
  if (!Context) return
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) applyMute(e.newValue === 'quiet')
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ctx?.state === 'running') ctx.suspend().catch(() => {})
  })
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target instanceof Element ? e.target : null
      const el = target?.closest<HTMLElement>('button,a,[data-sound]')
      if (!el || el.matches(':disabled')) return
      const cue = el.dataset.sound
      if (cue === 'none') return
      if (cue) return playSound(cue as SoundId)
      if (el.hasAttribute('aria-expanded')) return playSound(el.getAttribute('aria-expanded') === 'true' ? 'close' : 'open')
      if (/^close/i.test(el.getAttribute('aria-label') ?? '')) return playSound('close')
      playSound()
    },
    true,
  )
}
