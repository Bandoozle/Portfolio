/**
 * Dev-only motion playground — http://localhost:5173/playground/
 * Prototypes live here until approved; nothing in this folder is imported by the site.
 */
import { useEffect, useState, type ComponentType } from 'react'
import { FONT_DISPLAY } from '../theme/fonts'
import PhotoWheel from './prototypes/PhotoWheel'
import CaseStudyTransition from './prototypes/CaseStudyTransition'
import HintTags from './prototypes/HintTags'

type Proto = { id: string; name: string; note: string; Comp: ComponentType }

const PROTOS: Proto[] = [
  {
    id: 'hint-tags',
    name: 'Hint tags',
    note: 'The hint bubble restyled as a filled tag: no border, no tail, one tone per hint.',
    Comp: HintTags,
  },
  {
    id: 'case-study',
    name: 'Case study',
    note: 'Open a project. The card becomes a full-page case study in the dark style of your original project modal. Scroll the story, turn to the next project, then press Esc or Close to send it back to its card.',
    Comp: CaseStudyTransition,
  },
  {
    id: 'wheel',
    name: 'Photo wheel',
    note: 'Grab the photos and throw them. The wheel coasts, then drifts on in the direction you threw it. Arrow keys spin it one photo at a time.',
    Comp: PhotoWheel,
  },
]

const fromHash = () => PROTOS.find((p) => `#${p.id}` === window.location.hash) ?? PROTOS[0]

const Playground = () => {
  const [active, setActive] = useState(fromHash)

  useEffect(() => {
    const onHash = () => setActive(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const { Comp } = active

  return (
    <div className="min-h-dvh bg-[var(--site-bg)] text-[var(--site-ink)]" style={FONT_DISPLAY}>
      <header className="sticky top-0 z-30 border-b border-[var(--site-border)] bg-[var(--site-bg)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <p className="text-[0.95rem] tracking-[-0.01em]">
            Motion playground <span className="text-[var(--site-muted)]">· prototypes, not live</span>
          </p>
          <nav aria-label="Prototypes" className="flex flex-wrap gap-1.5">
            {PROTOS.map((p) => (
              <a
                key={p.id}
                href={`#${p.id}`}
                aria-current={p.id === active.id ? 'page' : undefined}
                className="inline-flex min-h-10 items-center rounded-full px-4 text-[0.9rem] transition-colors duration-150 aria-[current=page]:bg-[var(--site-ink)] aria-[current=page]:text-[var(--site-bg)] hover:bg-[var(--site-surface)] aria-[current=page]:hover:bg-[var(--site-ink)]"
              >
                {p.name}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="content">
        <p className="mx-auto max-w-[1200px] px-5 pt-6 text-[0.95rem] leading-relaxed text-[var(--site-muted)]">
          {active.note}
        </p>
        <Comp key={active.id} />
      </main>
    </div>
  )
}

export default Playground
