/**
 * UI / UX illustration (pink card): one interface card with a selection frame and cursor.
 * At rest the cursor steps through the layers on its own. On hover the cursor
 * follows yours and the frame jumps to whichever layer you point at; clicking
 * (or tapping) selects the next one. Reduced motion: no ambient stepping, the
 * frame moves without travel.
 */
import { motion, useMotionValue, useSpring } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'
import { LIFT, SETTLE, TONES, cleanId, toLocal, type ArtProps } from './shared'

const T = TONES.design
const CX = 150
const CY = 116
const TILT = -5
const CARD = { x: 62, y: 28, w: 176, h: 176 }

const LAYERS = [
  { x: CARD.x + 16, y: CARD.y + 16, w: 120, h: 30 },
  { x: CARD.x + 16, y: CARD.y + 58, w: 144, h: 64 },
  { x: CARD.x + 16, y: CARD.y + 136, w: 70, h: 24 },
] as const
const PAD = 5
const SNAP = { type: 'spring', stiffness: 320, damping: 28 } as const
const CURSOR_SPRING = { stiffness: 260, damping: 26, mass: 0.6 }

const restCursor = (i: number) => ({ x: LAYERS[i].x + LAYERS[i].w + PAD - 6, y: LAYERS[i].y + LAYERS[i].h + PAD - 8 })

const DesignArt = ({ ready, running, hovered, reduceMotion }: ArtProps) => {
  const clipId = `ds-img-${cleanId(useId())}`
  const svgRef = useRef<SVGSVGElement>(null)
  const [sel, setSel] = useState(2)
  const L = LAYERS[sel]
  const f = { x: L.x - PAD, y: L.y - PAD, w: L.w + PAD * 2, h: L.h + PAD * 2 }
  const t = reduceMotion ? { duration: 0 } : SNAP

  const cx = useMotionValue(restCursor(2).x)
  const cy = useMotionValue(restCursor(2).y)
  const sx = useSpring(cx, CURSOR_SPRING)
  const sy = useSpring(cy, CURSOR_SPRING)

  // at rest the cursor parks on the selected layer's corner
  useEffect(() => {
    if (hovered) return
    const p = restCursor(sel)
    cx.set(p.x)
    cy.set(p.y)
  }, [sel, hovered, cx, cy])

  // ambient: step through the layers while nobody is pointing
  useEffect(() => {
    if (!ready || !running || hovered || reduceMotion) return
    const id = window.setInterval(() => setSel((s) => (s + 1) % LAYERS.length), 2200)
    return () => window.clearInterval(id)
  }, [ready, running, hovered, reduceMotion])

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'mouse' || !svgRef.current) return
    const p = toLocal(svgRef.current, e, CX, CY, TILT)
    if (!p) return
    cx.set(Math.max(CARD.x + 4, Math.min(CARD.x + CARD.w - 10, p.x)))
    cy.set(Math.max(CARD.y + 4, Math.min(CARD.y + CARD.h - 10, p.y)))
    const hit = LAYERS.findIndex((l) => p.x >= l.x - 8 && p.x <= l.x + l.w + 8 && p.y >= l.y - 8 && p.y <= l.y + l.h + 8)
    if (hit >= 0 && hit !== sel) setSel(hit)
  }

  const layerLift = (i: number) => ({ y: sel === i && hovered ? -2 : 0 })

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 300 230"
      className="h-full w-full overflow-visible"
      role="img"
      aria-label="An interface card with one layer selected"
      onPointerMove={onMove}
      data-sound="tick"
      onClick={() => setSel((s) => (s + 1) % LAYERS.length)}
      style={{ cursor: 'pointer' }}
    >
      <motion.g
        initial={reduceMotion ? false : { opacity: 0, y: 26 }}
        animate={!ready ? { opacity: 0, y: 26 } : { opacity: 1, y: hovered ? -LIFT : 0 }}
        transition={SETTLE}
      >
        <motion.rect
          x={CARD.x + 10}
          y={CARD.y + 2}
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

            {/* profile row */}
            <motion.g initial={false} animate={layerLift(0)} transition={t}>
              <circle cx={LAYERS[0].x + 15} cy={LAYERS[0].y + 15} r={15} fill={T.mid} />
              <rect x={LAYERS[0].x + 40} y={LAYERS[0].y + 6} width={72} height={8} rx={4} fill={T.tint} />
              <rect x={LAYERS[0].x + 40} y={LAYERS[0].y + 19} width={46} height={6} rx={3} fill={T.tint} />
            </motion.g>

            {/* image */}
            <motion.g initial={false} animate={layerLift(1)} transition={t}>
              <clipPath id={clipId}>
                <rect x={LAYERS[1].x} y={LAYERS[1].y} width={LAYERS[1].w} height={LAYERS[1].h} rx={12} />
              </clipPath>
              <rect x={LAYERS[1].x} y={LAYERS[1].y} width={LAYERS[1].w} height={LAYERS[1].h} rx={12} fill={T.tint} />
              <circle cx={LAYERS[1].x + 112} cy={LAYERS[1].y + 20} r={9} fill={T.cream} />
              <path
                clipPath={`url(#${clipId})`}
                d={`M${LAYERS[1].x} ${LAYERS[1].y + 64} V${LAYERS[1].y + 50} l40 -26 l30 18 l24 -14 l50 28 V${LAYERS[1].y + 64} Z`}
                fill={T.mid}
              />
            </motion.g>

            {/* button + caption */}
            <motion.g initial={false} animate={layerLift(2)} transition={t}>
              <rect x={LAYERS[2].x} y={LAYERS[2].y} width={LAYERS[2].w} height={LAYERS[2].h} rx={12} fill={T.deep} />
              <rect x={LAYERS[2].x + 18} y={LAYERS[2].y + 10} width={34} height={4} rx={2} fill={T.cream} />
            </motion.g>
            <rect x={CARD.x + 98} y={CARD.y + 145} width={56} height={6} rx={3} fill={T.tint} />

            {/* selection frame */}
            <motion.rect
              initial={false}
              animate={{ x: f.x, y: f.y, width: f.w, height: f.h }}
              transition={t}
              rx={6}
              fill="none"
              stroke={T.dark}
              strokeWidth={2}
            />
            {[0, 1, 2, 3].map((k) => (
              <motion.rect
                key={k}
                initial={false}
                animate={{ x: (k % 2 ? f.x + f.w : f.x) - 4, y: (k > 1 ? f.y + f.h : f.y) - 4 }}
                transition={t}
                width={8}
                height={8}
                rx={2}
                fill={T.dark}
              />
            ))}

            {/* cursor */}
            <motion.g style={{ x: reduceMotion ? cx : sx, y: reduceMotion ? cy : sy }}>
              <path d="M0 0 L0 19 L5 14.5 L8.5 22 L12 20.5 L8.6 13.2 L15 13 Z" fill={T.dark} />
            </motion.g>
          </g>
        </motion.g>
      </motion.g>
    </svg>
  )
}

export default DesignArt
