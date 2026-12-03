/**
 * Motion tokens for the playground prototypes (the approved direction).
 * Prototypes use only these, so whatever graduates to the site brings one vocabulary with it.
 */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const
export const EASE_MOVE = [0.65, 0, 0.35, 1] as const
export const EASE_OUT_CSS = 'cubic-bezier(0.23, 1, 0.32, 1)'

export const DUR = { instant: 0.12, quick: 0.2, base: 0.32, slow: 0.5, story: 0.9 } as const

/** Small UI responses: chips, pills, presses. */
export const SPRING_CHIP = { type: 'spring', visualDuration: 0.35, bounce: 0.25 } as const
/** Large surfaces settling into place: shared-element morphs, panels. */
export const SPRING_SETTLE = { type: 'spring', visualDuration: 0.5, bounce: 0.08 } as const
