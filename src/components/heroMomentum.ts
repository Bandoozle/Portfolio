/**
 * One-dimensional momentum engine for the hero photos (desktop wheel in degrees,
 * mobile strip in pixels). Graduated from the motion playground prototype.
 *
 *  track    while the pointer is down, position follows the pointer 1:1 (no easing)
 *  intro    optional: on load the strip gets one gentle push that eases to rest (visible
 *           motion ends within ~4s, so no pause control is needed: WCAG 2.2.2)
 *  release  the last ~100ms of movement becomes a throw that decays (time constant `tau`)
 *           into the ambient drift (0 = coast to a stop)
 *  step     keyboard steps ease out over `stepMs` and can be interrupted by a grab
 *  pause    drift and the intro push decay to a standstill (hover/focus); dragging still works
 *  reduce   no drift, no coasting, steps jump; dragging still works 1:1
 *
 * A single rAF loop runs only while something is moving and the strip is on screen.
 */

export type MomentumFrame = {
  pos: number
  /** Velocity smoothed for visual lean (0 under reduced motion). */
  lean: number
}

type Options = {
  /** Drift speed, units per second (always positive; direction comes from `dir`). 0 = none. */
  ambient: number
  /** One gentle push on start that eases to rest: initial speed (units/s) and time constant (s). */
  intro?: { vel: number; tau: number }
  /** Initial drift direction: 1 or -1. */
  dir: 1 | -1
  tau: number
  maxVel: number
  stepMs: number
  paint: (frame: MomentumFrame) => void
}

/** How fast hover/focus brings the intro push to rest (s). */
const PAUSE_TAU = 0.16

const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5)

export const createMomentum = (o: Options) => {
  let pos = 0
  let vel = o.ambient * o.dir + (o.intro ? o.intro.vel * o.dir : 0)
  let introActive = !!o.intro
  let dir: number = o.dir
  let lean = 0
  let paused = false
  let reduce = false
  let onScreen = true
  let drag: null | { pos0: number; samples: { t: number; pos: number }[] } = null
  let step: null | { from: number; to: number; t0: number } = null
  let raf = 0
  let last = 0

  const target = () => (reduce || paused ? 0 : o.ambient * dir)
  const settled = () =>
    !drag && !step && target() === 0 && Math.abs(vel) < 0.01 && Math.abs(lean) < 0.01

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (step) {
      const t = Math.min(1, (now - step.t0) / o.stepMs)
      const prev = pos
      pos = step.from + (step.to - step.from) * easeOutQuint(t)
      vel = dt > 0 ? (pos - prev) / dt : 0
      if (t >= 1) {
        step = null
        vel = 0
      }
    } else if (!drag) {
      if (reduce) vel = 0
      else {
        // Hover/focus freezes only the automatic intro push (quickly, but smoothly); a throw
        // the visitor made always coasts out on its own, even with the pointer still over it.
        const tau = introActive && o.intro ? (paused ? PAUSE_TAU : o.intro.tau) : o.tau
        vel += (target() - vel) * (1 - Math.exp(-dt / tau))
        if (introActive && Math.abs(vel - target()) < 0.05) introActive = false
      }
      pos += vel * dt
    }
    const want = reduce ? 0 : vel
    lean += (want - lean) * (1 - Math.exp(-dt / 0.12))
    o.paint({ pos, lean })
    if (settled() || !onScreen) {
      raf = 0
      return
    }
    raf = requestAnimationFrame(tick)
  }

  const kick = () => {
    if (raf || !onScreen) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  const velocityOf = (samples: { t: number; pos: number }[]) => {
    const a = samples[0]
    const b = samples[samples.length - 1]
    return b.t > a.t ? ((b.pos - a.pos) / (b.t - a.t)) * 1000 : 0
  }

  return {
    get pos() {
      return pos
    },
    /** Pointer down: stop dead (catching a coasting wheel), start tracking. */
    grab(t: number) {
      introActive = false
      step = null
      vel = 0
      drag = { pos0: pos, samples: [{ t, pos }] }
      kick()
    },
    /** Pointer moved `delta` units from where it went down. */
    track(delta: number, t: number) {
      if (!drag) return
      pos = drag.pos0 + delta
      drag.samples.push({ t, pos })
      while (drag.samples.length > 2 && t - drag.samples[0].t > 100) drag.samples.shift()
      vel = velocityOf(drag.samples)
    },
    /** Pointer up. `throwIt` false (cancel, or the browser took over scrolling) means no fling. */
    release(t: number, throwIt = true) {
      if (!drag) return
      const samples = drag.samples
      drag = null
      // A pointer that rested before lifting has no throw left in it.
      const fresh = t - samples[samples.length - 1].t < 60
      const v = throwIt && fresh ? velocityOf(samples) : 0
      vel = reduce ? 0 : Math.max(-o.maxVel, Math.min(o.maxVel, v))
      if (Math.abs(v) > o.ambient * 4) dir = Math.sign(v)
      kick()
    },
    /** Keyboard: move by `delta`, snapped to a multiple of `unit`. */
    step(delta: number, unit: number) {
      introActive = false
      const base = step ? step.to : pos
      const to = (Math.round(base / unit) + Math.sign(delta)) * unit
      dir = Math.sign(delta)
      if (reduce) {
        pos = to
        vel = 0
        step = null
        o.paint({ pos, lean: 0 })
      } else {
        step = { from: pos, to, t0: performance.now() }
      }
      kick()
    },
    setPaused(p: boolean) {
      paused = p
      kick()
    },
    setReduce(r: boolean) {
      reduce = r
      if (r) {
        vel = 0
        introActive = false
      }
      o.paint({ pos, lean: 0 })
      kick()
    },
    setOnScreen(v: boolean) {
      onScreen = v
      if (v) kick()
    },
    /** Repaint without moving (layout changed). */
    repaint() {
      o.paint({ pos, lean })
    },
    destroy() {
      cancelAnimationFrame(raf)
      raf = 0
    },
  }
}

export type Momentum = ReturnType<typeof createMomentum>
