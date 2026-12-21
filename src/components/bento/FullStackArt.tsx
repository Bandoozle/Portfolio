/**
 * Full-Stack illustration (orange card): a browser window over its code, and a deploy pill.
 * At rest the two sit loosely apart and the page is a draft. On hover they snap
 * together, the page builds from the code and a check pops. A click (or tap) on
 * deploy rebuilds it and holds it together for a moment. Reduced motion: no
 * travel, the built state simply shows.
 */
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { FONT, LIFT, MINT, SETTLE, TONES, type ArtProps } from './shared'

const T = TONES.fullstack

const CODE = { x: 196, y: 50, w: 236, h: 176, tilt: 7 }
const WIN = { x: 48, y: 96, w: 268, h: 196, tilt: -6 }
const HEAD = 40

const CODE_LINES: { dx: number; w: number; c: string }[][] = [
  [{ dx: 0, w: 40, c: T.mid }, { dx: 48, w: 60, c: T.cream }],
  [{ dx: 16, w: 30, c: T.tint }, { dx: 54, w: 62, c: T.cream }],
  [{ dx: 16, w: 88, c: T.cream }],
  [{ dx: 32, w: 44, c: T.mid }, { dx: 84, w: 34, c: T.tint }],
  [{ dx: 16, w: 56, c: T.cream }],
  [{ dx: 0, w: 26, c: T.mid }],
]

const center = (r: { x: number; y: number; w: number; h: number }) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2 })
const SNAP = { type: 'spring', stiffness: 260, damping: 22 } as const
const EASE = [0.22, 1, 0.36, 1] as const

const FullStackArt = ({ ready, hovered, reduceMotion }: ArtProps) => {
  const [build, setBuild] = useState(0)
  const [pinned, setPinned] = useState(false)
  const pinTimer = useRef<number | undefined>(undefined)

  const assembled = reduceMotion || hovered || pinned
  const state = !ready ? 'hidden' : assembled ? 'assembled' : 'rest'

  const deploy = () => {
    setBuild((b) => b + 1)
    setPinned(true)
    window.clearTimeout(pinTimer.current)
    pinTimer.current = window.setTimeout(() => setPinned(false), 2800)
  }
  useEffect(() => () => window.clearTimeout(pinTimer.current), [])

  const w = center(WIN)
  const c = center(CODE)
  const bx = WIN.x + 18
  const by = WIN.y + HEAD + 18
  const blocks = [
    { x: bx, y: by, w: 120, h: 78, rx: 12 },
    { x: bx + 134, y: by + 4, w: 96, h: 10, rx: 5 },
    { x: bx + 134, y: by + 24, w: 76, h: 10, rx: 5 },
    { x: bx + 134, y: by + 44, w: 54, h: 10, rx: 5 },
    { x: bx, y: by + 96, w: 232, h: 10, rx: 5 },
    { x: bx, y: by + 114, w: 160, h: 10, rx: 5 },
  ]

  return (
    <svg
      viewBox="0 0 480 350"
      className="h-full w-full overflow-visible"
      role="img"
      aria-label="A browser window that builds itself from the code behind it, with a deploy button"
      data-sound="send"
      onClick={deploy}
      style={{ cursor: 'pointer' }}
    >
      <motion.g initial={reduceMotion ? false : 'hidden'} animate={state}>
        {/* code panel */}
        <motion.g
          style={{ originX: 0.5, originY: 0.5 }}
          variants={{
            hidden: { opacity: 0, x: 30, y: 10, rotate: 4 },
            rest: { opacity: 1, x: 22, y: -12, rotate: 4, transition: SETTLE },
            assembled: { opacity: 1, x: 0, y: -LIFT, rotate: -2, transition: SNAP },
          }}
        >
          <g transform={`rotate(${CODE.tilt} ${c.cx} ${c.cy})`}>
            <rect x={CODE.x} y={CODE.y} width={CODE.w} height={CODE.h} rx={18} fill={T.dark} />
            {CODE_LINES.map((ln, i) =>
              ln.map((tok, j) => (
                <motion.rect
                  key={`${build}-${i}-${j}`}
                  x={CODE.x + 100 + tok.dx}
                  y={CODE.y + 26 + i * 22}
                  width={tok.w}
                  height={9}
                  rx={4.5}
                  fill={tok.c}
                  initial={reduceMotion ? false : 'hidden'}
                  animate={state}
                  variants={{
                    hidden: { opacity: 0.9 },
                    rest: { opacity: 0.9 },
                    // the code "runs": lines flash in order as the page builds
                    assembled: reduceMotion
                      ? { opacity: 0.9 }
                      : { opacity: [0.9, 0.3, 0.9], transition: { duration: 0.4, delay: i * 0.06 } },
                  }}
                />
              )),
            )}
          </g>
        </motion.g>

        {/* browser */}
        <motion.g
          style={{ originX: 0.5, originY: 0.5 }}
          variants={{
            hidden: { opacity: 0, x: -20, y: 40, rotate: -4 },
            rest: { opacity: 1, x: -14, y: 12, rotate: -4, transition: SETTLE },
            assembled: { opacity: 1, x: 0, y: -LIFT, rotate: 2, transition: { ...SNAP, delay: 0.04 } },
          }}
        >
          <g transform={`rotate(${WIN.tilt} ${w.cx} ${w.cy})`}>
            <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} rx={18} fill={T.cream} />
            <path
              d={`M${WIN.x} ${WIN.y + HEAD} V${WIN.y + 18} a18 18 0 0 1 18 -18 H${WIN.x + WIN.w - 18} a18 18 0 0 1 18 18 V${WIN.y + HEAD} Z`}
              fill={T.deep}
            />
            {[0, 1, 2].map((k) => (
              <circle key={k} cx={WIN.x + 22 + k * 15} cy={WIN.y + HEAD / 2} r={4.5} fill={T.cream} opacity={0.85} />
            ))}
            <rect x={WIN.x + 82} y={WIN.y + 12} width={150} height={16} rx={8} fill={T.cream} opacity={0.85} />

            {blocks.map((b, i) => (
              <motion.rect
                key={`${build}-${i}`}
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={b.rx}
                fill={T.tint}
                style={{ originX: 0, originY: 0.5 }}
                // own state: remounted on each deploy, so it can't rely on the parent's variant change
                initial={reduceMotion ? false : 'hidden'}
                animate={state}
                variants={{
                  hidden: { scaleX: 0.45, opacity: 0.5 },
                  rest: { scaleX: 0.45, opacity: 0.5, transition: { duration: 0.35, ease: EASE } },
                  assembled: { scaleX: 1, opacity: 1, transition: { duration: 0.45, ease: EASE, delay: reduceMotion ? 0 : 0.18 + i * 0.07 } },
                }}
              />
            ))}
            <motion.circle
              key={`sun-${build}`}
              cx={bx + 92}
              cy={by + 24}
              r={11}
              fill={T.mid}
              style={{ originX: 0.5, originY: 0.5 }}
              initial={reduceMotion ? false : 'hidden'}
              animate={state}
              variants={{
                hidden: { scale: 0 },
                rest: { scale: 0, transition: { duration: 0.2 } },
                assembled: { scale: 1, transition: { ...SNAP, delay: reduceMotion ? 0 : 0.35 } },
              }}
            />

            {/* shipped */}
            <AnimatePresence>
              {assembled && ready && (
                <motion.g
                  key={`ok-${build}`}
                  initial={reduceMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 18, delay: reduceMotion ? 0 : 0.7 } }}
                  exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
                  style={{ originX: 0.5, originY: 0.5 }}
                >
                  <circle cx={WIN.x + WIN.w - 8} cy={WIN.y + 8} r={19} fill={MINT} />
                  <path
                    d={`M${WIN.x + WIN.w - 17} ${WIN.y + 8} l6 6 l11 -12`}
                    fill="none"
                    stroke={T.dark}
                    strokeWidth={3.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.g>
              )}
            </AnimatePresence>
          </g>
        </motion.g>

        {/* deploy pill */}
        <motion.g
          style={{ originX: 0.5, originY: 0.5 }}
          variants={{
            hidden: { opacity: 0, y: 20 },
            rest: { opacity: 1, y: 0, rotate: 0, transition: SETTLE },
            assembled: { opacity: 1, y: -LIFT - 2, rotate: -3, transition: SNAP },
          }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
        >
          <g transform="rotate(-5 372 292)">
            <rect x={312} y={270} width={120} height={44} rx={22} fill={T.dark} />
            <text x={360} y={298} textAnchor="middle" fontSize={16} fill={T.cream} style={{ ...FONT, fontWeight: 500 }}>
              deploy
            </text>
            <text x={406} y={298} textAnchor="middle" fontSize={16} fill={T.mid} style={FONT}>
              ↗
            </text>
          </g>
        </motion.g>
      </motion.g>
    </svg>
  )
}

export default FullStackArt
