/**
 * Tape strips pinning neighbouring bento cards together, like a collage board.
 * Flat, slightly translucent paper tape with torn ends; each strip presses on
 * once the cards have landed. Reduced motion: the strips are simply there.
 */
import { motion } from 'framer-motion'
import type { BentoLayout } from './layout'

const H = 26 // tape width (viewBox units)
const TAPE = '#FFF4DE'

/** A strip of length `len` centred on the origin, with zig-zag torn ends. */
const stripPath = (len: number) => {
  const x0 = -len / 2
  const x1 = len / 2
  const teeth = 5
  const step = H / teeth
  let d = `M${x0} ${-H / 2} H${x1}`
  for (let i = 0; i < teeth; i++) d += ` l${i % 2 ? 3 : -3} ${step}`
  d += ` H${x0}`
  for (let i = 0; i < teeth; i++) d += ` l${i % 2 ? -3 : 3} ${-step}`
  return `${d} Z`
}

type TapeProps = {
  layout: BentoLayout
  play: boolean
  reduceMotion: boolean
}

const Tape = ({ layout, play, reduceMotion }: TapeProps) => (
  <svg
    viewBox={`0 0 ${layout.W} ${layout.H}`}
    className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    style={{ zIndex: 4 }}
    aria-hidden
  >
    {layout.tapes.map((t, i) => (
      <g key={i} transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
        <motion.g
          initial={reduceMotion ? false : { opacity: 0, scale: 1.25 }}
          animate={play || reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.25 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24, delay: 0.75 + i * 0.12 }}
        >
          <path d={stripPath(t.len)} fill={TAPE} opacity={0.9} />
          {/* a faint fold line gives the paper a little body */}
          <rect x={-t.len / 2 + 6} y={-H / 2 + 4} width={t.len - 12} height={3} rx={1.5} fill="#fff" opacity={0.55} />
        </motion.g>
      </g>
    ))}
  </svg>
)

export default Tape
