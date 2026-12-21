/**
 * Creative Engineering illustration (yellow card): one easing-curve card.
 * On hover the end handle follows the cursor on a spring, the curve bends live and
 * the ball keeps running it; on leave everything springs home. A click or tap plays
 * the ball once. Reduced motion: the handle still follows, the ball rests at the end.
 */
import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { ACCENT, LIFT, SETTLE, TONES, toLocal, type ArtProps } from './shared'

const T = TONES.engineering
const CX = 150
const CY = 116
const TILT = -5

const CARD = { x: 58, y: 26, w: 184, h: 180 }
const A = { x: 84, y: 180 }
const B = { x: 216, y: 52 }
const P1 = { x: 168, y: 180 }
const P2_HOME = { x: 132, y: 52 }
const BOUNDS = { x0: CARD.x + 16, x1: CARD.x + CARD.w - 16, y0: CARD.y + 16, y1: CARD.y + CARD.h - 16 }

type P = { x: number; y: number }
const bez = (u: number, p2: P): P => {
  const v = 1 - u
  return {
    x: v * v * v * A.x + 3 * v * v * u * P1.x + 3 * v * u * u * p2.x + u * u * u * B.x,
    y: v * v * v * A.y + 3 * v * v * u * P1.y + 3 * v * u * u * p2.y + u * u * u * B.y,
  }
}
const TRAIL = [0.16, 0.32, 0.48]
const RUN = 1.1 // seconds along the curve
const LOOP = 1.9 // seconds per loop while hovered

const EngineeringArt = ({ ready, hovered, reduceMotion }: ArtProps) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const curveRef = useRef<SVGPathElement>(null)
  const stemRef = useRef<SVGLineElement>(null)
  const knobRef = useRef<SVGGElement>(null)
  const ballRef = useRef<SVGCircleElement>(null)
  const trailRefs = useRef<(SVGCircleElement | null)[]>([])

  const target = useRef<P | null>(null)
  const once = useRef<number | null>(null) // start time of a click-played run
  const hoverRef = useRef(hovered)
  hoverRef.current = hovered

  useEffect(() => {
    const h = { ...P2_HOME, vx: 0, vy: 0 }
    let raf = 0
    let last = 0
    let loopT = RUN // start at rest (ball at the end)

    const draw = (u: number) => {
      curveRef.current?.setAttribute('d', `M${A.x} ${A.y} C${P1.x} ${P1.y} ${h.x.toFixed(1)} ${h.y.toFixed(1)} ${B.x} ${B.y}`)
      stemRef.current?.setAttribute('x2', h.x.toFixed(1))
      stemRef.current?.setAttribute('y2', h.y.toFixed(1))
      knobRef.current?.setAttribute('transform', `translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`)
      const b = bez(u, h)
      ballRef.current?.setAttribute('cx', b.x.toFixed(1))
      ballRef.current?.setAttribute('cy', b.y.toFixed(1))
      TRAIL.forEach((lag, i) => {
        const el = trailRefs.current[i]
        if (!el) return
        const q = bez(Math.max(0, u - lag), h)
        el.setAttribute('cx', q.x.toFixed(1))
        el.setAttribute('cy', q.y.toFixed(1))
        el.setAttribute('opacity', (0.5 - i * 0.15).toFixed(2))
      })
    }

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - (last || now)) / 1000)
      last = now
      const tg = hoverRef.current && target.current ? target.current : P2_HOME
      h.vx += ((tg.x - h.x) * 90 - h.vx * 12) * dt
      h.vy += ((tg.y - h.y) * 90 - h.vy * 12) * dt
      h.x += h.vx * dt
      h.y += h.vy * dt

      let u = 1
      if (!reduceMotion) {
        if (hoverRef.current) {
          loopT = (loopT + dt) % LOOP
          u = Math.min(1, loopT / RUN)
        } else if (once.current !== null) {
          u = Math.min(1, (now - once.current) / 1000 / RUN)
          if (u >= 1) once.current = null
        } else {
          loopT = RUN
        }
      }
      draw(u)

      const settled = !hoverRef.current && once.current === null && Math.hypot(h.x - P2_HOME.x, h.y - P2_HOME.y) < 0.2 && Math.hypot(h.vx, h.vy) < 0.5
      if (settled) {
        h.x = P2_HOME.x
        h.y = P2_HOME.y
        draw(1)
        raf = 0
        last = 0
        return
      }
      raf = requestAnimationFrame(frame)
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    draw(1)
    const svg = svgRef.current
    svg?.addEventListener('eng-kick', kick)
    if (hovered) kick()
    return () => {
      cancelAnimationFrame(raf)
      svg?.removeEventListener('eng-kick', kick)
    }
  }, [hovered, reduceMotion])

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'mouse' || !svgRef.current) return
    const p = toLocal(svgRef.current, e, CX, CY, TILT)
    if (!p) return
    target.current = {
      x: Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, p.x)),
      y: Math.max(BOUNDS.y0, Math.min(BOUNDS.y1, p.y)),
    }
  }

  const onClick = () => {
    if (reduceMotion || hovered) return
    once.current = performance.now()
    svgRef.current?.dispatchEvent(new Event('eng-kick'))
  }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 300 230"
      className="h-full w-full overflow-visible"
      role="img"
      aria-label="An easing curve whose handle follows the cursor, with a ball travelling along it"
      onPointerMove={onMove}
      data-sound="shift"
      onClick={onClick}
    >
      <motion.g
        initial={reduceMotion ? false : { opacity: 0, y: 26 }}
        animate={!ready ? { opacity: 0, y: 26 } : { opacity: 1, y: hovered ? -LIFT : 0 }}
        transition={SETTLE}
      >
        <motion.rect
          x={CARD.x + 10}
          y={CARD.y + 4}
          width={CARD.w}
          height={CARD.h}
          rx={20}
          fill={T.deep}
          style={{ originX: 0.5, originY: 0.5 }}
          initial={false}
          animate={{ rotate: hovered ? 9 : 6 }}
          transition={SETTLE}
        />

        <motion.g style={{ originX: 0.5, originY: 0.5 }} initial={false} animate={{ rotate: hovered ? -2 : 0 }} transition={SETTLE}>
          <g transform={`rotate(${TILT} ${CX} ${CY})`}>
            <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={20} fill={T.cream} />
            <line x1={A.x} y1={A.y} x2={B.x} y2={A.y} stroke={T.tint} strokeWidth={2} strokeLinecap="round" />
            <line x1={A.x} y1={A.y} x2={A.x} y2={B.y} stroke={T.tint} strokeWidth={2} strokeLinecap="round" />

            <path ref={curveRef} fill="none" stroke={T.dark} strokeWidth={6} strokeLinecap="round" />

            {/* start handle (fixed) */}
            <line x1={A.x} y1={A.y} x2={P1.x} y2={P1.y} stroke={T.deep} strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={P1.x} cy={P1.y} r={8} fill={T.deep} />
            <circle cx={P1.x} cy={P1.y} r={3} fill={T.cream} />

            {/* end handle (follows the cursor) */}
            <line ref={stemRef} x1={B.x} y1={B.y} x2={P2_HOME.x} y2={P2_HOME.y} stroke={T.deep} strokeWidth={2.5} strokeLinecap="round" />
            <g ref={knobRef}>
              <circle r={8} fill={T.deep} />
              <circle r={3} fill={T.cream} />
            </g>

            {TRAIL.map((_, i) => (
              <circle
                key={i}
                ref={(el) => {
                  trailRefs.current[i] = el
                }}
                r={10}
                fill={ACCENT}
                opacity={0}
              />
            ))}
            <circle ref={ballRef} cx={B.x} cy={B.y} r={11} fill={ACCENT} />
          </g>
        </motion.g>
      </motion.g>
    </svg>
  )
}

export default EngineeringArt
