/**
 * Prototype 1 — draggable photo wheel with momentum.
 *
 * Storyboard
 *  idle      the crest of a huge wheel drifts at 2.5°/s (same as the live hero)
 *  grab      pointer down: drift stops dead, photos lift (scale 1.025, 200ms ease-out), cursor grabbing
 *  drag      wheel tracks the finger 1:1 along the arc (px → degrees via the real radius);
 *            photos lean into the motion (±5°, proportional to angular velocity)
 *  release   velocity from the last 100ms coasts away and decays (τ 550ms) into the ambient
 *            drift, which now runs in the direction you threw it; lean relaxes with it
 *  keys      ← / → step one photo (280ms ease-out, interruptible); the pause button stops drift
 *  reduced   no drift, no coasting, no lean; drag is still 1:1 and keys jump instantly
 *  touch     touch-action: pan-y, so vertical swipes still scroll the page
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import about1 from '../../images/optimized/about1.webp'
import about2 from '../../images/optimized/about2.webp'
import about3 from '../../images/optimized/about3.webp'
import about4 from '../../images/optimized/about4.webp'
import { EASE_OUT_CSS } from '../motion'

const PHOTOS = [about1, about2, about3, about4]
const ITEMS = Array.from({ length: 20 }, (_, i) => PHOTOS[i % PHOTOS.length])
const SLOT = 360 / ITEMS.length

const AMBIENT = 2.5 // deg/s
const TAU = 0.55 // s, decay of a throw back to the ambient drift
const MAX_VEL = 420 // deg/s
const LEAN_PER_DEG_S = 0.045 // degrees of lean per deg/s of spin
const MAX_LEAN = 5
const STEP_MS = 280

/** Geometry in vw: compact phones get bigger photos on a bigger wheel. */
const GEOM = {
  wide: { r: 82, w: 21, h: 16.5, stage: 16.5 + 28 },
  compact: { r: 166, w: 46, h: 36, stage: 36 + 18 },
}

const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5)

const PhotoWheel = () => {
  const reduce = !!useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const wheelRef = useRef<HTMLDivElement>(null)
  const spokes = useRef<(HTMLDivElement | null)[]>([])
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  const [paused, setPaused] = useState(false)
  const [grabbing, setGrabbing] = useState(false)
  const g = compact ? GEOM.compact : GEOM.wide

  // All physics state lives in one mutable object read by a single rAF loop.
  const sim = useRef({
    rot: 0,
    vel: AMBIENT,
    dir: 1,
    drag: null as null | { id: number; x: number; rot0: number; samples: { t: number; rot: number }[] },
    step: null as null | { from: number; to: number; t0: number },
    paused: false,
    reduce: false,
    kick: () => {},
  })
  sim.current.paused = paused
  sim.current.reduce = reduce

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const on = () => setCompact(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    const wheel = wheelRef.current
    const stage = stageRef.current
    if (!wheel || !stage) return
    const s = sim.current
    const shown: (boolean | undefined)[] = []
    let raf = 0
    let last = 0
    let onScreen = true
    let lean = 0

    const paint = () => {
      wheel.style.transform = `rotate(${s.rot}deg)`
      wheel.style.setProperty('--lean', `${lean.toFixed(2)}deg`)
      spokes.current.forEach((el, i) => {
        if (!el) return
        const a = ((((SLOT * i + s.rot) % 360) + 360) % 360) * (Math.PI / 180)
        const up = Math.cos(a) > 0.02
        if (shown[i] === up) return
        shown[i] = up
        el.style.visibility = up ? 'visible' : 'hidden'
      })
    }

    const idle = () => !s.drag && !s.step && (s.reduce || s.paused) && Math.abs(s.vel) < 0.01 && Math.abs(lean) < 0.01

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (s.step) {
        const t = Math.min(1, (now - s.step.t0) / STEP_MS)
        const prev = s.rot
        s.rot = s.step.from + (s.step.to - s.step.from) * easeOutQuint(t)
        s.vel = dt > 0 ? (s.rot - prev) / dt : 0
        if (t >= 1) {
          s.step = null
          s.vel = 0
        }
      } else if (!s.drag) {
        const target = s.reduce || s.paused ? 0 : AMBIENT * s.dir
        if (s.reduce) s.vel = 0
        else s.vel += (target - s.vel) * (1 - Math.exp(-dt / TAU))
        s.rot += s.vel * dt
      }
      const want = s.reduce ? 0 : Math.max(-MAX_LEAN, Math.min(MAX_LEAN, -s.vel * LEAN_PER_DEG_S))
      lean += (want - lean) * (1 - Math.exp(-dt / 0.12))
      paint()
      if (idle() || !onScreen) {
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
    s.kick = kick

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      if (onScreen) kick()
    })
    io.observe(stage)
    paint()
    kick()
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      s.kick = () => {}
    }
  }, [compact])

  // Resume the loop whenever the inputs that can wake it change.
  useEffect(() => {
    sim.current.kick()
  }, [paused, reduce])

  const radiusPx = () => (window.innerWidth * g.r) / 100
  const pxToDeg = (px: number) => (px / radiusPx()) * (180 / Math.PI)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const s = sim.current
    e.currentTarget.setPointerCapture(e.pointerId)
    s.step = null
    s.vel = 0
    s.drag = { id: e.pointerId, x: e.clientX, rot0: s.rot, samples: [{ t: e.timeStamp, rot: s.rot }] }
    setGrabbing(true)
    s.kick()
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = sim.current.drag
    if (!d || d.id !== e.pointerId) return
    sim.current.rot = d.rot0 + pxToDeg(e.clientX - d.x)
    d.samples.push({ t: e.timeStamp, rot: sim.current.rot })
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 100) d.samples.shift()
    // Feed the lean while dragging.
    const a = d.samples[0]
    const b = d.samples[d.samples.length - 1]
    if (b.t > a.t) sim.current.vel = ((b.rot - a.rot) / (b.t - a.t)) * 1000
  }

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current
    const d = s.drag
    if (!d || d.id !== e.pointerId) return
    s.drag = null
    setGrabbing(false)
    const a = d.samples[0]
    const b = d.samples[d.samples.length - 1]
    // A pointer that rested before release has no throw left in it.
    const fresh = e.timeStamp - b.t < 60
    const v = fresh && b.t > a.t ? ((b.rot - a.rot) / (b.t - a.t)) * 1000 : 0
    s.vel = s.reduce ? 0 : Math.max(-MAX_VEL, Math.min(MAX_VEL, v))
    if (Math.abs(v) > 20) s.dir = Math.sign(v)
    s.kick()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const s = sim.current
    const base = s.step ? s.step.to : s.rot
    const to = (Math.round(base / SLOT) + (e.key === 'ArrowRight' ? -1 : 1)) * SLOT
    s.dir = e.key === 'ArrowRight' ? -1 : 1
    if (s.reduce) {
      s.rot = to
      s.vel = 0
      s.step = null
    } else {
      s.step = { from: s.rot, to, t0: performance.now() }
    }
    s.kick()
  }

  return (
    <section className="py-10" aria-label="Photo wheel prototype">
      <div
        ref={stageRef}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Photos of Marco. Drag, or use the left and right arrow keys, to spin."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        data-grabbing={grabbing || undefined}
        className="group/wheel relative w-full select-none overflow-hidden outline-none [touch-action:pan-y] focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--site-accent)]"
        style={{ height: `${g.stage}vw`, cursor: grabbing ? 'grabbing' : 'grab' }}
      >
        <div
          ref={wheelRef}
          className="absolute left-1/2 will-change-transform"
          style={{ top: `calc(${g.h / 2}vw + 2.25rem + ${g.r}vw)`, width: 0, height: 0 }}
        >
          {ITEMS.map((src, i) => (
            <div
              key={i}
              ref={(el) => {
                spokes.current[i] = el
              }}
              className="absolute left-0 top-0"
              style={{ transform: `rotate(${SLOT * i}deg)`, visibility: 'hidden' }}
            >
              <div
                className="absolute"
                style={{
                  width: `${g.w}vw`,
                  height: `${g.h}vw`,
                  left: `${-g.w / 2}vw`,
                  top: `${-g.r - g.h / 2}vw`,
                  transform: 'rotate(var(--lean, 0deg))',
                  transformOrigin: '50% 100%',
                }}
              >
                <div
                  className="h-full w-full overflow-hidden rounded-[7px] bg-[#201D1D] p-[0.26em] group-data-[grabbing]/wheel:scale-[1.025] group-data-[grabbing]/wheel:shadow-[0_18px_40px_-18px_rgba(32,29,29,0.45)] motion-reduce:transition-none"
                  style={{ transition: `transform 200ms ${EASE_OUT_CSS}, box-shadow 200ms ${EASE_OUT_CSS}` }}
                >
                  <img
                    src={src}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="h-full w-full rounded-[5px] object-cover"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-4 flex max-w-[1200px] items-center justify-center gap-3 px-5">
        {!reduce && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex min-h-11 items-center rounded-full border border-[var(--site-border)] px-5 text-[0.9rem] transition-colors duration-150 hover:bg-[var(--site-surface)]"
          >
            {paused ? 'Play drift' : 'Pause drift'}
          </button>
        )}
      </div>
    </section>
  )
}

export default PhotoWheel
