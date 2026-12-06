/**
 * Contextual hint bubbles: short notes that appear on a few genuinely interactive things.
 * Used selectively on purpose: finding one should feel intentional, not like a tooltip.
 *
 * Copy avoids ' ! ? and - : the PolySans trial files have no glyphs for them, so they
 * would render in a fallback font inside the bubble.
 */
import type { PortfolioProject } from './portfolioProjects'

export const HINTS = {
  photos: 'Go ahead, give it a spin.',
  bentoFullstack: 'Try pressing deploy.',
  bentoEngineering: 'Click to give the orbit a nudge.',
  bentoDesign: 'Click a shape to rearrange it.',} as const

/** Only a few projects get a note: the ones where the preview undersells the story. */
const PROJECT_HINTS: Record<number, string> = {
  13: 'There is more to this one.',
  1: 'Live meeting insights in under 3 seconds.',
  5: 'Real time mood tracking, built on Firebase.',
}

export const projectHint = (project: PortfolioProject): string | undefined => PROJECT_HINTS[project.id]

/**
 * Bubble fills: a small curated set taken from the What I Do illustration palette, softened
 * so the ink text stays above 9:1 contrast on every fill. One family, several moods.
 */
export const HINT_TONES = {
  peach: { fill: '#FFC9B0', hover: '#FFB898' },
  lilac: { fill: '#DCD0FF', hover: '#CDBDFF' },
  butter: { fill: '#FFE38F', hover: '#FFD966' },
  mint: { fill: '#C2EDD6', hover: '#A9E4C5' },
  sky: { fill: '#C9E4FF', hover: '#B3D8FF' },
} as const
export type HintTone = keyof typeof HINT_TONES

/** Each hint keeps its own colour, so a returning visitor sees the same note the same way. */
const TONE_BY_TEXT: Record<string, HintTone> = {
  [HINTS.photos]: 'peach',
  [HINTS.bentoFullstack]: 'mint',
  [HINTS.bentoEngineering]: 'sky',
  [HINTS.bentoDesign]: 'lilac',
  [PROJECT_HINTS[13]]: 'butter',
  [PROJECT_HINTS[1]]: 'sky',
  [PROJECT_HINTS[5]]: 'lilac',
}

/** An element can override with data-hint-tone; otherwise the hint's own tone; peach by default. */
export const hintTone = (text: string, override?: string): HintTone =>
  override && override in HINT_TONES ? (override as HintTone) : (TONE_BY_TEXT[text] ?? 'peach')
