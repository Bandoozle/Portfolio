/**
 * Prototype 4 — the original dark project modal, opened by the card itself.
 *
 * Visual design: a faithful copy of src/components/ProjectDetailView.tsx (dark split screen,
 * uppercase title, tech badges, GitHub button). Only the motion is new. When approved,
 * these changes go into ProjectDetailView + the gallery cards, not a new component.
 *
 * Why a FLIP flight instead of a shared layoutId: the modal image lives inside an
 * overflow-y scroller and a clipped rounded panel, which would clip a layout morph while
 * it is outside those bounds. A fixed-position copy flies above everything instead.
 *
 * Storyboard (open)
 *    0ms   thumbnail lifts off its card and flies to the modal's image slot
 *          (spring, visual 0.5s, no bounce); backdrop darkens to 92% (300ms ease-out)
 *   80ms   charcoal panel fades up around the flight (300ms)
 *  180ms   right column unmasks from the image edge outward (clip-path, 600ms ease-out)
 *  260ms → meta, title (rises out of a mask), subtitle, badges (30ms apart), description,
 *          buttons — each 450ms ease-out, ~60–80ms apart
 *  land    the real image/video swaps in under the copy; the copy is removed
 * Close    content fades (120ms), panel (200ms), backdrop (280ms) while the image flies back
 *          into its card. Closing mid-flight reverses from wherever the image is.
 * Next     right column lifts away (180ms), image crossfades (300ms), the column replays its
 *          reveal. Closing afterwards flies home to the new project's card.
 * Reduced  no flight, no masks or movement: 200ms crossfades only.
 * Mobile   same sheet layout as the original; the right column unmasks top to bottom.
 */
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { portfolioProjects, type PortfolioProject } from '../../data/portfolioProjects'
import ProjectTechStack from '../../components/ProjectTechStack'
import { FONT_BODY, FONT_DISPLAY } from '../../theme/fonts'
import { EASE_OUT } from '../motion'

const PROJECTS = portfolioProjects.filter((p) => p.group === 'main').slice(0, 6)
const FLIGHT = { type: 'spring', visualDuration: 0.5, bounce: 0 } as const
const FLIGHT_BACK = { type: 'spring', visualDuration: 0.45, bounce: 0 } as const
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

type Rect = { x: number; y: number; w: number; h: number }
const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.top, w: r.width, h: r.height }
}
const onScreen = (r: Rect) => r.y + r.h > 0 && r.y < window.innerHeight && r.w > 0
const still = (p: PortfolioProject) => p.poster ?? p.image

type Flight = { key: number; src: string; from: Rect; to: Rect; back: boolean }

/* ───────────── the flying copy ───────────── */

const FlightImage = ({ f, onDone, elRef }: { f: Flight; onDone: () => void; elRef: React.RefObject<HTMLImageElement | null> }) => (
  <motion.img
    ref={elRef}
    src={f.src}
    alt=""
    aria-hidden
    className="pointer-events-none fixed z-[140] object-cover"
    style={{ left: f.to.x, top: f.to.y, width: f.to.w, height: f.to.h, transformOrigin: '0 0' }}
    initial={{ x: f.from.x - f.to.x, y: f.from.y - f.to.y, scaleX: f.from.w / f.to.w, scaleY: f.from.h / f.to.h, borderRadius: f.back ? 0 : 5 }}
    animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: f.back ? 5 : 0 }}
    transition={f.back ? FLIGHT_BACK : FLIGHT}
    onAnimationComplete={onDone}
  />
)

/* ───────────── grid card (same look as the live GridProjectCard) ───────────── */

const Card = ({ p, hidden, onOpen }: { p: PortfolioProject; hidden: boolean; onOpen: (p: PortfolioProject, media: HTMLElement) => void }) => {
  const mediaRef = useRef<HTMLDivElement>(null)
  return (
    <article className="group min-w-0">
      <button
        type="button"
        onClick={() => mediaRef.current && onOpen(p, mediaRef.current)}
        className="block w-full min-w-0 cursor-pointer px-0.5 text-left"
      >
        <div
          ref={mediaRef}
          data-pm-card={p.id}
          className="relative isolate w-full overflow-hidden rounded-[5px]"
          style={{ visibility: hidden ? 'hidden' : 'visible' }}
        >
          <img src={still(p)} alt="" width={1280} height={720} className="relative z-0 block h-auto w-full" />
        </div>
        <div className="mt-3 flex items-start justify-between gap-4 md:mt-4">
          <h3
            className="min-w-0 text-[clamp(0.85rem,1.4vw,1.15rem)] font-bold uppercase leading-[1.05] tracking-[0.04em] text-[var(--site-ink)]"
            style={FONT_DISPLAY}
          >
            {p.title}
          </h3>
          <div className="shrink-0 text-right">
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.12em] text-[var(--site-ink)]" style={FONT_DISPLAY}>
              {p.year}
            </p>
            <p
              className="mt-0.5 max-w-[14ch] text-[0.66rem] font-medium uppercase leading-tight tracking-[0.12em] text-[var(--site-ink)]"
              style={FONT_DISPLAY}
            >
              {p.category}
            </p>
          </div>
        </div>
      </button>
    </article>
  )
}

/* ───────────── right column: replays its reveal per project ───────────── */

const rise = (delay: number, reduce: boolean) => ({
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: reduce ? 0.2 : 0.45, ease: EASE_OUT, delay: reduce ? 0 : delay },
})

const Details = ({ project, onNext, reduce, wide }: { project: PortfolioProject; onNext: () => void; reduce: boolean; wide: boolean }) => {
  const badgesRef = useRef<HTMLDivElement>(null)

  // Badges arrive one by one (WAAPI on the existing ProjectTechStack markup; no changes to it).
  useEffect(() => {
    if (reduce || !badgesRef.current) return
    const anims = [...badgesRef.current.querySelectorAll<HTMLElement>(':scope > div > span')].map((el, i) =>
      el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], {
        duration: 350,
        delay: 440 + i * 30,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        fill: 'backwards',
      }),
    )
    return () => anims.forEach((a) => a.cancel())
  }, [reduce, project.id])

  return (
    <motion.div
      className="flex flex-col gap-6 p-6 md:p-8 lg:p-10"
      initial={reduce ? { opacity: 0 } : { clipPath: wide ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 100% 0%)' }}
      animate={reduce ? { opacity: 1 } : { clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={reduce ? { opacity: 0, transition: { duration: 0.15 } } : { opacity: 0, y: -8, transition: { duration: 0.18, ease: EASE_OUT } }}
      transition={{ duration: reduce ? 0.2 : 0.6, ease: EASE_OUT, delay: reduce ? 0 : 0.18 }}
    >
      <div>
        <motion.p
          {...rise(0.26, reduce)}
          className="text-[0.62rem] font-medium uppercase tracking-[0.18em] text-[#E5E5E0]/65"
          style={FONT_DISPLAY}
        >
          {project.year} · {project.category}
        </motion.p>
        <div className="mt-3 overflow-hidden pb-[0.06em]">
          <motion.h2
            id="project-detail-title"
            initial={reduce ? { opacity: 0 } : { y: '105%' }}
            animate={reduce ? { opacity: 1 } : { y: '0%' }}
            transition={{ duration: reduce ? 0.2 : 0.55, ease: EASE_OUT, delay: reduce ? 0 : 0.3 }}
            className="text-[clamp(1.75rem,3.5vw,2.75rem)] font-bold uppercase leading-[0.94] tracking-[-0.02em] text-[#E5E5E0]"
            style={FONT_DISPLAY}
          >
            {project.title}
          </motion.h2>
        </div>
        <motion.p {...rise(0.38, reduce)} className="mt-2 text-[0.95rem] font-medium leading-snug text-[#E5E5E0]/65" style={FONT_BODY}>
          {project.subtitle}
        </motion.p>
      </div>

      <div ref={badgesRef}>
        <ProjectTechStack stack={project.stack} variant="dark" />
      </div>

      <motion.p {...rise(0.54, reduce)} className="text-[0.95rem] leading-[1.75] text-[#E5E5E0]/75" style={FONT_BODY}>
        {project.description}
      </motion.p>

      <motion.div {...rise(0.62, reduce)} className="mt-auto flex flex-wrap items-center gap-3">
        {project.github ? (
          <a
            href={project.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-2 border border-solid px-4 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#E5E5E0] transition-colors duration-200 hover:bg-[#E5E5E0]/[0.06]"
            style={{ ...FONT_DISPLAY, borderColor: 'rgba(229, 229, 224, 0.2)' }}
          >
            View on GitHub
            <span aria-hidden>↗</span>
          </a>
        ) : null}
        <button
          type="button"
          onClick={onNext}
          className="inline-flex w-fit items-center gap-2 border border-solid px-4 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#E5E5E0]/70 transition-colors duration-200 hover:bg-[#E5E5E0]/[0.06] hover:text-[#E5E5E0]"
          style={{ ...FONT_DISPLAY, borderColor: 'rgba(229, 229, 224, 0.12)' }}
        >
          Next project
        </button>
      </motion.div>
    </motion.div>
  )
}

/* ───────────── the modal: ProjectDetailView's markup, new motion ───────────── */

const HybridModal = ({
  project,
  onClose,
  onNext,
  mediaRef,
  showMedia,
  onMediaPlaced,
}: {
  project: PortfolioProject
  onClose: () => void
  onNext: () => void
  mediaRef: React.RefObject<HTMLDivElement | null>
  showMedia: boolean
  onMediaPlaced: (r: Rect) => void
}) => {
  const reduce = !!useReducedMotion()
  const panelRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [wide] = useState(() => window.matchMedia('(min-width: 768px)').matches)

  // Report where the image will land, before the first paint.
  useLayoutEffect(() => {
    if (mediaRef.current) onMediaPlaced(rectOf(mediaRef.current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Same focus/keyboard/scroll-lock contract as ProjectDetailView.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus({ preventScroll: true })
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const inside = panelRef.current.contains(active)
      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault()
        first.focus()
      }
    }
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      html.style.overflow = prev
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  const modal = (
    <motion.div
      initial={{ backgroundColor: 'rgba(11,11,10,0)' }}
      animate={{ backgroundColor: 'rgba(11,11,10,0.92)' }}
      // One exit for the whole modal: nested exits finishing at different times flash a frame.
      exit={{ opacity: 0, transition: { duration: 0.24, ease: EASE_OUT } }}
      transition={{ duration: reduce ? 0.2 : 0.3, ease: EASE_OUT }}
      className="fixed inset-0 z-[130] flex items-end justify-center pt-[min(14vh,4.5rem)] sm:items-center sm:p-4 sm:pt-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-detail-title"
      onClick={onClose}
    >
      <motion.article
        ref={panelRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduce ? 0.2 : 0.3, ease: EASE_OUT, delay: reduce ? 0 : 0.08 }}
        className="relative flex max-h-full w-full max-w-[1100px] flex-col overflow-hidden rounded-t-[6px] bg-[#191816] text-[#E5E5E0] sm:max-h-[88vh] sm:rounded-[4px]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-[#E5E5E0]/10 bg-[#191816] px-4 py-3 sm:absolute sm:inset-x-0 sm:top-0 sm:z-10 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
          <p className="min-w-0 truncate text-[0.62rem] font-medium uppercase tracking-[0.18em] text-[#E5E5E0]/65 sm:hidden" style={FONT_DISPLAY}>
            {project.title}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="ml-auto flex h-11 min-w-[2.75rem] shrink-0 items-center justify-center gap-2 rounded-[3px] border border-solid px-3 text-[#E5E5E0]/70 transition-colors duration-200 hover:border-[#E5E5E0]/40 hover:text-[#E5E5E0] sm:absolute sm:right-4 sm:top-4 sm:px-0"
            style={{ borderColor: 'rgba(229, 229, 224, 0.15)' }}
            aria-label="Close project details"
          >
            <span className="text-xl leading-none" aria-hidden>
              ×
            </span>
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] sm:hidden" style={FONT_DISPLAY}>
              Close
            </span>
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-stretch">
            <div className="relative flex min-h-[180px] items-center justify-center bg-[#0B0B0A] sm:min-h-[280px]">
              <div ref={mediaRef} className="relative w-full" style={{ opacity: showMedia ? 1 : 0 }}>
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  >
                    {project.video ? (
                      <video
                        src={project.video}
                        poster={project.poster}
                        width={1280}
                        height={720}
                        className="max-h-[34dvh] w-full object-contain sm:max-h-[50vh] md:max-h-full"
                        autoPlay={!reduce}
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={`${project.title} preview`}
                      />
                    ) : (
                      <img src={project.image} alt="" width={1280} height={720} className="max-h-[34dvh] w-full object-contain sm:max-h-[50vh] md:max-h-full" />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <Details key={project.id} project={project} onNext={onNext} reduce={reduce} wide={wide} />
            </AnimatePresence>
          </div>
        </div>
      </motion.article>
    </motion.div>
  )

  return createPortal(modal, document.body)
}

/* ───────────── shell: owns the flight ───────────── */

const ProjectModalHybrid = () => {
  const reduce = !!useReducedMotion()
  const [openId, setOpenId] = useState<number | null>(null)
  const [hiddenCard, setHiddenCard] = useState<number | null>(null)
  const [flight, setFlight] = useState<Flight | null>(null)
  const [landed, setLanded] = useState(false)
  const fromRect = useRef<Rect | null>(null)
  const flightEl = useRef<HTMLImageElement>(null)
  const modalMedia = useRef<HTMLDivElement>(null)
  const seq = useRef(0)
  const project = PROJECTS.find((p) => p.id === openId) ?? null

  const cardMedia = (id: number) => document.querySelector<HTMLElement>(`[data-pm-card="${id}"]`)

  const open = (p: PortfolioProject, media: HTMLElement) => {
    setFlight(null)
    fromRect.current = rectOf(media)
    setLanded(reduce)
    setHiddenCard(reduce ? null : p.id)
    setOpenId(p.id)
  }

  const onMediaPlaced = (to: Rect) => {
    if (reduce || !fromRect.current || !project) return
    seq.current += 1
    setFlight({ key: seq.current, src: still(project) ?? '', from: fromRect.current, to, back: false })
  }

  const close = () => {
    if (!project) return
    const card = cardMedia(project.id)
    const to = card ? rectOf(card) : null
    // Mid-flight close: reverse from wherever the copy is right now.
    const from = flightEl.current ? rectOf(flightEl.current) : modalMedia.current ? rectOf(modalMedia.current) : null
    // The exiting modal keeps its last props, so hide its image directly: the copy takes over now.
    if (modalMedia.current && !reduce) modalMedia.current.style.opacity = '0'
    setOpenId(null)
    setLanded(false)
    if (reduce || !to || !from || !onScreen(to)) {
      setFlight(null)
      setHiddenCard(null)
      return
    }
    seq.current += 1
    setHiddenCard(project.id)
    setFlight({ key: seq.current, src: still(project) ?? '', from, to, back: true })
  }

  const next = () => {
    if (!project) return
    const i = PROJECTS.findIndex((p) => p.id === project.id)
    setHiddenCard(null)
    setOpenId(PROJECTS[(i + 1) % PROJECTS.length].id)
  }

  const onFlightDone = () => {
    if (!flight) return
    if (flight.back) setHiddenCard(null)
    else setLanded(true)
    setFlight(null)
  }

  return (
    <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-5" aria-label="Project modal hybrid prototype">
      <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3">
        {PROJECTS.map((p) => (
          <Card key={p.id} p={p} hidden={hiddenCard === p.id} onOpen={open} />
        ))}
      </div>
      <AnimatePresence>
        {project && (
          <HybridModal
            key="modal"
            project={project}
            onClose={close}
            onNext={next}
            mediaRef={modalMedia}
            showMedia={landed}
            onMediaPlaced={onMediaPlaced}
          />
        )}
      </AnimatePresence>
      {flight &&
        createPortal(<FlightImage key={flight.key} f={flight} onDone={onFlightDone} elRef={flightEl} />, document.body)}
    </section>
  )
}

export default ProjectModalHybrid
