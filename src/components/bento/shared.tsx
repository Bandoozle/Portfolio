/**
 * Shared primitives for the "What I Do" bento illustrations.
 *
 * Each card holds one simple object drawn only in tones of the card's own hue,
 * plus cream and a single orange accent: no outlines, patterns or scattered shapes.
 * Anything that touches the card itself (back sheets, window headers) uses the
 * deeper shade so it reads against the saturated card colour.
 */

export const C = {
  ink: '#201D1D',
  cream: '#FFF8EC',
  paper: '#FFFDF8',
  orange: '#FF8A57',
  orangeDeep: '#F15720',
  pink: '#F8A9D2',
  pinkDeep: '#EE6FB0',
  yellow: '#FFC83A',
  yellowSoft: '#FFE08A',
  purple: '#A68CF2',
  purpleDeep: '#6840FF',
  lilac: '#D8CBFF',
  blue: '#4C7DF0',
  sky: '#9FD3FF',
  mint: '#7FDDB4',
  plum: '#2C2433',
} as const

export type Tones = {
  /** light tint: placeholders, image blocks */
  tint: string
  /** the card's signature colour */
  mid: string
  /** deeper shade: buttons, handles, back sheets */
  deep: string
  /** darkest shade of the hue: panels, key lines */
  dark: string
  /** paper the objects are made of */
  cream: string
}

export const TONES = {
  fullstack: { tint: '#F6C4AA', mid: '#FF8A57', deep: '#E0622E', dark: '#4A2216', cream: '#FFF9F3' },
  design: { tint: '#F2C1DC', mid: '#EE6FB0', deep: '#C64A8C', dark: '#4A1A36', cream: '#FFF9FC' },
  engineering: { tint: '#F6DA8E', mid: '#FFC83A', deep: '#D49408', dark: '#4C3708', cream: '#FFFBF1' },
  toolkit: { tint: '#CFC3F8', mid: '#A68CF2', deep: '#6840FF', dark: '#2A1F5C', cream: '#FBFAFF' },
} satisfies Record<string, Tones>

/** The one accent shared by every object. */
export const ACCENT = C.orangeDeep
export const MINT = C.mint

export const FONT = { fontFamily: "'PolySans', system-ui, sans-serif" } as const

/** How far an object rises when its card is hovered (viewBox units). */
export const LIFT = 6

/** Soft, damped springs shared by the illustrations. */
export const SETTLE = { type: 'spring', stiffness: 120, damping: 16, mass: 0.9 } as const
export const SPRING_SOFT = { type: 'spring', stiffness: 130, damping: 17, mass: 0.9 } as const
export const SPRING_SNAP = { type: 'spring', stiffness: 260, damping: 22, mass: 0.7 } as const
export const SPRING_LOOSE = { type: 'spring', stiffness: 90, damping: 14, mass: 1 } as const

export type ArtProps = {
  /** Entrance finished — illustration may settle into place. */
  ready: boolean
  /** Section is in the viewport — ambient motion may run. */
  running: boolean
  /** Pointer (mouse) is over the card. */
  hovered: boolean
  /** Compact (mobile) composition. */
  compact: boolean
  reduceMotion: boolean
}

/** Map a pointer event into the local frame of a group rotated by `deg` around (cx, cy). */
export const toLocal = (
  svg: SVGSVGElement,
  e: { clientX: number; clientY: number },
  cx: number,
  cy: number,
  deg: number,
) => {
  const m = svg.getScreenCTM()
  if (!m) return null
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
  const a = (-deg * Math.PI) / 180
  const dx = p.x - cx
  const dy = p.y - cy
  return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) }
}

/** Strip characters that are awkward inside url(#id) references. */
export const cleanId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '')
