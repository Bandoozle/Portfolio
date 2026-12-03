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
