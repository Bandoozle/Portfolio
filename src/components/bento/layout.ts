/**
 * Bento geometry. Everything lives in a fixed coordinate space (W × H) so the
 * tape strips always line up with the gaps between cards; the whole composition
 * scales with the container width.
 */

export type Rect = { x: number; y: number; w: number; h: number }

export type CardId = 'fullstack' | 'design' | 'engineering' | 'toolkit'

export type CardLayout = {
  rect: Rect
  /** relative to the card */
  text: Rect
  /** relative to the card */
  art: Rect
}

export type BentoLayout = {
  W: number
  H: number
  compact: boolean
  radius: number
  title: number
  body: number
  cards: Record<CardId, CardLayout>
  /** Tape strips pinning neighbouring cards together (centre, length, rotation in degrees). */
  tapes: { x: number; y: number; len: number; rot: number }[]
}

export const DESKTOP: BentoLayout = {
  W: 1000,
  H: 780,
  compact: false,
  radius: 30,
  title: 35,
  body: 16.5,
  cards: {
    fullstack: {
      rect: { x: 0, y: 0, w: 480, h: 500 },
      text: { x: 34, y: 34, w: 380, h: 110 },
      art: { x: 0, y: 150, w: 480, h: 350 },
    },
    design: {
      rect: { x: 496, y: 0, w: 504, h: 242 },
      text: { x: 32, y: 32, w: 200, h: 170 },
      art: { x: 230, y: 8, w: 262, h: 226 },
    },
    engineering: {
      rect: { x: 496, y: 258, w: 504, h: 242 },
      text: { x: 32, y: 32, w: 200, h: 170 },
      art: { x: 230, y: 8, w: 262, h: 226 },
    },
    toolkit: {
      rect: { x: 0, y: 516, w: 1000, h: 264 },
      text: { x: 36, y: 34, w: 280, h: 170 },
      art: { x: 330, y: 6, w: 660, h: 252 },
    },
  },
  tapes: [
    { x: 488, y: 196, len: 78, rot: -7 },
    { x: 948, y: 250, len: 70, rot: 84 },
    { x: 488, y: 508, len: 84, rot: 36 },
  ],
}

export const MOBILE: BentoLayout = {
  W: 360,
  H: 1428,
  compact: true,
  radius: 24,
  title: 29,
  body: 15,
  cards: {
    fullstack: {
      rect: { x: 0, y: 0, w: 360, h: 410 },
      text: { x: 22, y: 24, w: 250, h: 110 },
      art: { x: 0, y: 128, w: 360, h: 282 },
    },
    design: {
      rect: { x: 0, y: 424, w: 360, h: 300 },
      text: { x: 22, y: 24, w: 250, h: 100 },
      art: { x: 14, y: 100, w: 332, h: 192 },
    },
    engineering: {
      rect: { x: 0, y: 736, w: 360, h: 300 },
      text: { x: 22, y: 24, w: 250, h: 100 },
      art: { x: 14, y: 100, w: 332, h: 192 },
    },
    toolkit: {
      rect: { x: 0, y: 1048, w: 360, h: 380 },
      text: { x: 22, y: 24, w: 250, h: 100 },
      art: { x: 0, y: 120, w: 360, h: 250 },
    },
  },
  tapes: [
    { x: 296, y: 417, len: 64, rot: 82 },
    { x: 66, y: 730, len: 64, rot: -84 },
    { x: 300, y: 1042, len: 64, rot: 80 },
  ],
}
