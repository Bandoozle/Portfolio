/**
 * Full-page project case study (replaces the compact ProjectDetailView modal).
 *
 * Art direction: the original modal's dark palette (charcoal #191816, media stage #0B0B0A,
 * off-white #E5E5E0 with 50–75% supporting text, 10% hairlines, 3–5px corners), its bold
 * uppercase title, dark tech badges and bordered uppercase buttons, set as an editorial page.
 * Orange is used sparingly: reading progress, chapter numerals and rules, the next arrow.
 * All copy comes straight from portfolioProjects; nothing is generated here.
 *
 * Storyboard
 *  open      the card's image lifts off and flies into the hero (fixed-position copy, spring
 *            0.5s, no bounce) while the page dims to charcoal (320ms). Meta (+120ms), title out
 *            of a mask (+180ms), subtitle, overview and facts (+60ms steps). The real hero (and
 *            its video, if any) takes over when the copy lands. Without a visible thumbnail
 *            (list view, filtered away, reduced motion) the hero unwipes from the bottom instead.
 *  read      2px orange reading progress. Each chapter draws its orange rule, then its numeral,
 *            label and text settle in once as they enter the viewport.
 *  next      the story dissolves up and away where it is (450ms) while the next project's thumbnail
 *            flies from the closing band into the new hero and the new title rises: one
 *            continuous move, never a blank frame.
 *  close     Esc / Close: the page fades (260ms) while the image flies back into the card of
 *            the project being read, if that card is on screen; otherwise it simply fades.
 *            Closing mid-flight reverses from wherever the image is.
 *  focus     Close is focused on open, Tab stays inside, focus returns to the opener at once.
 *  scroll    the page behind is locked, never scrolled: closing lands exactly where you were.
 *  reduced   no flights, masks or movement: short crossfades, no autoplaying video.
 *  loading   the hero reuses the card's already-loaded still; video starts only after landing;
 *            the next-project thumbnail loads lazily.
 */
import { AnimatePresence, MotionConfig, motion, useIsPresent, useReducedMotion, useScroll, type Variants } from 'framer-motion'
import { X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { portfolioProjects, type PortfolioProject } from '../data/portfolioProjects'
import { FONT_BODY, FONT_DISPLAY } from '../theme/fonts'
import ProjectTechStack from './ProjectTechStack'

const EASE_OUT = [0.23, 1, 0.32, 1] as const
const DUR = { instant: 0.12, quick: 0.2, base: 0.32, slow: 0.5 } as const
const FLIGHT = { type: 'spring', visualDuration: 0.5, bounce: 0 } as const
const FLIGHT_BACK = { type: 'spring', visualDuration: 0.45, bounce: 0 } as const

const CHARCOAL = '#191816'
const STAGE = '#0B0B0A'
const HAIRLINE = 'rgba(229, 229, 224, 0.1)'
const LABEL = 'text-[0.66rem] font-medium uppercase tracking-[0.18em]'
const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'

const CHAPTERS = [
  { key: 'problem', label: 'The problem' },
  { key: 'solution', label: 'What I built' },
  { key: 'contribution', label: 'My contribution' },
  { key: 'result', label: 'Results' },
] as const

type Rect = { x: number; y: number; w: number; h: number }
type Flight = { key: number; src: string; from: Rect; to: Rect; back: boolean }
type Entry = 'flight' | 'wipe' | 'none'

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.top, w: r.width, h: r.height }
}
const visibleShare = (r: Rect) => {
  const top = Math.max(0, r.y)
  const bottom = Math.min(window.innerHeight, r.y + r.h)
  return r.h > 0 && r.w > 0 ? Math.max(0, bottom - top) / r.h : 0
}
/** The on-screen thumbnail for a project (grid card or list hover preview), if any. */
const findThumb = (id: number) =>
  [...document.querySelectorAll<HTMLElement>(`[data-cs-media="${id}"]`)].find((el) => visibleShare(rectOf(el)) > 0.15) ?? null

const still = (p: PortfolioProject) => p.poster ?? p.image
const fit = (p: PortfolioProject) => (p.imageFit === 'contain' ? 'object-contain' : 'object-cover')
const two = (n: number) => String(n).padStart(2, '0')

/** Long titles step down so uppercase words never overflow, even at 320px. */
const titleSize = (t: string) =>
  t.length <= 12
    ? 'text-[clamp(2.6rem,11vw,7.75rem)]'
    : t.length <= 24
      ? 'text-[clamp(2.1rem,8vw,6rem)]'
      : 'text-[clamp(1.75rem,6.6vw,4.75rem)]'

const ArrowRight = () => (
  <svg width="0.7em" height="0.7em" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 10h14M11 4l6 6-6 6" />
  </svg>
)
const ArrowUpRight = () => (
  <svg width="0.8rem" height="0.8rem" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 14 14 6M7 6h7v7" />
  </svg>
)

/* ───────────────────────── the flying image ───────────────────────── */

const FlightImage = ({ f, onDone, elRef }: { f: Flight; onDone: () => void; elRef: React.RefObject<HTMLImageElement | null> }) => (
  <motion.img
    ref={elRef}
    src={f.src}
    alt=""
    aria-hidden
    className="pointer-events-none fixed z-[140] object-cover"
    style={{ left: f.to.x, top: f.to.y, width: f.to.w, height: f.to.h, transformOrigin: '0 0' }}
    initial={{ x: f.from.x - f.to.x, y: f.from.y - f.to.y, scaleX: f.from.w / f.to.w, scaleY: f.from.h / f.to.h, borderRadius: f.back ? 4 : 5 }}
    animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: f.back ? 5 : 4 }}
    transition={f.back ? FLIGHT_BACK : FLIGHT}
    onAnimationComplete={onDone}
  />
)

/* ───────────────────────── story ───────────────────────── */

const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT, delay: 0.3 + i * 0.06 } }),
}

const Chapter = ({ index, label, text, root }: { index: number; label: string; text: string; root: React.RefObject<HTMLDivElement | null> }) => {
  const last = index === CHAPTERS.length - 1
  return (
    <motion.section
      initial="hidden"
      whileInView="show"
      viewport={{ root, once: true, amount: 0.3 }}
      className="relative grid gap-4 border-t py-10 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:gap-12 md:py-16"
      style={{ borderColor: HAIRLINE }}
    >
      <motion.div
        aria-hidden
        className="absolute -top-px left-0 h-[2px] w-12 origin-left bg-[var(--site-accent)]"
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: DUR.slow, ease: EASE_OUT } } }}
      />
      <motion.h3
        className={`flex items-baseline gap-4 md:pt-[0.6rem] ${LABEL}`}
        style={FONT_DISPLAY}
        variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: DUR.base, delay: 0.12 } } }}
      >
        <span className="tabular-nums text-[var(--site-accent)]">{two(index + 1)}</span>
        <span className="text-[#E5E5E0]/65">{label}</span>
      </motion.h3>
      <motion.p
        className={
          last
            ? 'max-w-[38ch] text-pretty text-[clamp(1.3rem,2.1vw,1.8rem)] leading-[1.3] tracking-[-0.02em] text-[#E5E5E0]'
            : 'max-w-[60ch] text-pretty text-[clamp(1.02rem,1.35vw,1.2rem)] leading-[1.75] text-[#E5E5E0]/75'
        }
        style={last ? FONT_DISPLAY : FONT_BODY}
        variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT, delay: 0.2 } } }}
      >
        {text}
      </motion.p>
    </motion.section>
  )
}

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid gap-2 border-t py-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-4" style={{ borderColor: HAIRLINE }}>
    <dt className={`${LABEL} pt-[0.2rem] text-[#E5E5E0]/50`} style={FONT_DISPLAY}>
      {label}
    </dt>
    <dd className="min-w-0 text-[0.8rem] font-medium uppercase tracking-[0.1em] text-[#E5E5E0]/85" style={FONT_DISPLAY}>
      {children}
    </dd>
  </div>
)

type StoryProps = {
  p: PortfolioProject
  next: PortfolioProject
  nextLabel: string
  entry: Entry
  landed: boolean
  reduce: boolean
  root: React.RefObject<HTMLDivElement | null>
  register: (id: number, part: 'article' | 'hero' | 'thumb', el: HTMLElement | null) => void
  onPlaced: (hero: Rect) => void
  onWiped: () => void
  onNext: () => void
}

const Story = ({ p, next, nextLabel, entry, landed, reduce, root, register, onPlaced, onWiped, onNext }: StoryProps) => {
  const heroRef = useRef<HTMLDivElement>(null)
  const titleId = `case-study-title-${p.id}`
  const showSubtitle = p.subtitle.trim().toLowerCase() !== p.title.trim().toLowerCase()

  // The hero is in place: hand its rect to the flight (the scroller is already at the top).
  useLayoutEffect(() => {
    if (entry === 'flight' && heroRef.current) onPlaced(rectOf(heroRef.current))
    // Measured once, on mount: later layout changes don't retarget a running flight.
  }, [])

  return (
    <motion.article
      ref={(el) => register(p.id, 'article', el)}
      aria-labelledby={titleId}
      // Dissolves while the next image is already in flight (so there is never a blank frame),
      // and is nearly gone before the new title rises, so the two never read as one layer.
      exit={{ opacity: 0, y: reduce ? 0 : -24, transition: { duration: reduce ? DUR.quick : 0.3, ease: EASE_OUT } }}
      className="mx-auto w-full max-w-[1240px] px-5 pb-20 pt-24 sm:px-8 md:pb-28 md:pt-28"
    >
      <header>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: DUR.base, delay: 0.12 }}
          className={`flex items-center gap-3 ${LABEL} text-[#E5E5E0]/65`}
          style={FONT_DISPLAY}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--site-accent)]" aria-hidden />
          {p.year} · {p.category}
        </motion.p>
        <div className="mt-5 overflow-hidden pb-[0.06em]">
          <motion.h2
            id={titleId}
            initial={{ y: '105%' }}
            animate={{ y: '0%' }}
            transition={{ duration: DUR.slow, ease: EASE_OUT, delay: 0.18 }}
            className={`max-w-[16ch] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#E5E5E0] [overflow-wrap:anywhere] ${titleSize(p.title)}`}
            style={FONT_DISPLAY}
          >
            {p.title}
          </motion.h2>
        </div>
        {showSubtitle && (
          <motion.p
            custom={0}
            variants={rise}
            initial="hidden"
            animate="show"
            className="mt-5 max-w-[40ch] text-[clamp(1.05rem,1.7vw,1.4rem)] leading-snug tracking-[-0.01em] text-[#E5E5E0]/65"
            style={FONT_DISPLAY}
          >
            {p.subtitle}
          </motion.p>
        )}
      </header>

      {/* cinematic hero. While the flying copy is on its way, the slot waits invisibly under it. */}
      <div className="mt-10 md:mt-14" style={{ opacity: entry === 'flight' && !landed ? 0 : 1 }}>
        <motion.div
          ref={(el: HTMLDivElement | null) => {
            heroRef.current = el
            register(p.id, 'hero', el)
          }}
          initial={entry === 'wipe' ? { clipPath: 'inset(100% 0% 0% 0% round 4px)' } : false}
          animate={entry === 'wipe' ? { clipPath: 'inset(0% 0% 0% 0% round 4px)' } : undefined}
          transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.08 }}
          onAnimationComplete={() => entry === 'wipe' && onWiped()}
          className="relative aspect-video overflow-hidden"
          style={{
            borderRadius: 4,
            backgroundColor: STAGE,
            boxShadow: '0 40px 80px -40px rgba(0,0,0,0.7), 0 0 0 1px rgba(229,229,224,0.06)',
          }}
        >
          {still(p) && <img src={still(p)} alt="" decoding="async" className={`absolute inset-0 h-full w-full ${fit(p)}`} />}
          {p.video && landed && !reduce && (
            <motion.video
              src={p.video}
              poster={p.poster}
              autoPlay
              muted
              loop
              playsInline
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: DUR.base }}
              className={`absolute inset-0 h-full w-full ${fit(p)}`}
            />
          )}
        </motion.div>
      </div>

      {/* overview + facts */}
      <div className="mt-14 grid gap-10 md:mt-24 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <motion.div custom={1} variants={rise} initial="hidden" animate="show">
          <p className={`${LABEL} text-[#E5E5E0]/50`} style={FONT_DISPLAY}>
            Overview
          </p>
          <p
            className="mt-5 max-w-[40ch] text-pretty text-[clamp(1.2rem,1.85vw,1.6rem)] leading-[1.4] tracking-[-0.015em] text-[#E5E5E0]/90"
            style={FONT_DISPLAY}
          >
            {p.description}
          </p>
        </motion.div>
        <motion.dl custom={2} variants={rise} initial="hidden" animate="show" className="self-start border-b" style={{ borderColor: HAIRLINE }}>
          <Fact label="Year">{p.year}</Fact>
          <Fact label="Discipline">{p.category}</Fact>
          {p.stack.length > 0 && (
            <Fact label="Built with">
              <ProjectTechStack stack={p.stack} variant="dark" className="normal-case tracking-normal" />
            </Fact>
          )}
          {p.github && (
            <Fact label="Source">
              <a
                href={p.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-6 items-center gap-1.5 underline decoration-[#E5E5E0]/25 underline-offset-4 transition-colors duration-200 hover:decoration-[var(--site-accent)]"
              >
                GitHub <ArrowUpRight />
              </a>
            </Fact>
          )}
        </motion.dl>
      </div>

      {/* the story */}
      <div className="mt-20 md:mt-32">
        {CHAPTERS.map((c, i) =>
          p[c.key] ? <Chapter key={c.key} index={i} label={c.label} text={p[c.key]} root={root} /> : null,
        )}
      </div>

      {p.github && (
        <div className="border-t pt-10 md:pt-12" style={{ borderColor: HAIRLINE }}>
          <a
            href={p.github}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-[3px] border border-solid px-5 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[#E5E5E0] transition-colors duration-200 hover:bg-[#E5E5E0]/[0.06] active:scale-[0.98]"
            style={{ ...FONT_DISPLAY, borderColor: 'rgba(229, 229, 224, 0.2)' }}
          >
            View on GitHub
            <ArrowUpRight />
          </a>
        </div>
      )}

      {next.id !== p.id && (
        <button
          type="button"
          onClick={onNext}
          className="group mt-24 block w-full border-t pt-8 text-left md:mt-36 md:pt-10"
          style={{ borderColor: HAIRLINE }}
        >
          <span className={`flex items-center justify-between ${LABEL} text-[#E5E5E0]/50`} style={FONT_DISPLAY}>
            <span>Next project</span>
            <span className="tabular-nums">{nextLabel}</span>
          </span>
          <span className="mt-6 grid items-end gap-6 md:mt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:gap-12">
            <span
              className={`flex items-end gap-4 font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#E5E5E0]/80 transition-colors duration-300 [overflow-wrap:anywhere] [@media(hover:hover)]:group-hover:text-[#E5E5E0] ${
                next.title.length > 24 ? 'text-[clamp(1.6rem,4.6vw,4rem)]' : 'text-[clamp(2rem,6.4vw,5.75rem)]'
              }`}
              style={FONT_DISPLAY}
            >
              <span className="min-w-0">{next.title}</span>
              <span
                aria-hidden
                className="mb-[0.08em] shrink-0 text-[var(--site-accent)] transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)]:group-hover:translate-x-2"
              >
                <ArrowRight />
              </span>
            </span>
            <span
              ref={(el) => register(p.id, 'thumb', el)}
              className="relative block aspect-video overflow-hidden rounded-[4px]"
              style={{ backgroundColor: STAGE }}
            >
              {still(next) && (
                <img
                  src={still(next)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full ${fit(next)} opacity-80 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)]:group-hover:scale-[1.04] [@media(hover:hover)]:group-hover:opacity-100 motion-reduce:transition-none`}
                />
              )}
            </span>
          </span>
        </button>
      )}
    </motion.article>
  )
}

/* ───────────────────────── the layer (one per opening) ───────────────────────── */

type LayerProps = {
  p: PortfolioProject
  sequence: PortfolioProject[]
  entry: Entry
  landed: boolean
  reduce: boolean
  onPlaced: (hero: Rect) => void
  onWiped: () => void
  onRequestClose: (hero: HTMLElement | null) => void
  onTurn: (next: PortfolioProject, thumb: Rect | null) => void
}

const Layer = ({ p, sequence, entry, landed, reduce, onPlaced, onWiped, onRequestClose, onTurn }: LayerProps) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const parts = useRef(new Map<string, HTMLElement>())
  const present = useIsPresent()
  const { scrollYProgress } = useScroll({ container: scrollRef })
  const index = Math.max(0, sequence.findIndex((x) => x.id === p.id))
  const next = sequence[(index + 1) % sequence.length] ?? p
  const count = (i: number) => `${two(i + 1)} / ${two(sequence.length)}`

  const register = useCallback((id: number, part: 'article' | 'hero' | 'thumb', el: HTMLElement | null) => {
    const key = `${id}:${part}`
    if (el) parts.current.set(key, el)
    else parts.current.delete(key)
  }, [])

  const close = useRef(() => {})
  close.current = () => onRequestClose(parts.current.get(`${p.id}:hero`) ?? null)

  // Focus in, Tab trap, Esc. (Scroll locking lives in the parent: it must outlast the flight home.)
  useEffect(() => {
    if (!present) return
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close.current()
        return
      }
      if (e.key !== 'Tab' || !scrollRef.current) return
      const items = [...scrollRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null && !el.closest('[data-leaving]'),
      )
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const inside = scrollRef.current.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [present])

  const turn = () => {
    const scroller = scrollRef.current
    const article = parts.current.get(`${p.id}:article`)
    const thumb = parts.current.get(`${p.id}:thumb`)
    if (!scroller || !article) return
    const thumbRect = thumb && !reduce ? rectOf(thumb) : null
    // Freeze the outgoing story exactly where it is on screen, then jump the scroller to the
    // top for the incoming one. The outgoing story fades away in place (its exit animation).
    const offset = scroller.scrollTop
    if (thumb && thumbRect) thumb.style.visibility = 'hidden'
    article.dataset.leaving = ''
    Object.assign(article.style, { position: 'absolute', top: `${-offset}px`, left: '0', right: '0', pointerEvents: 'none' })
    article.setAttribute('aria-hidden', 'true')
    scroller.scrollTop = 0
    onTurn(next, thumbRect)
    closeRef.current?.focus({ preventScroll: true })
  }

  return (
    <motion.div
      ref={scrollRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`case-study-title-${p.id}`}
      className="fixed inset-0 z-[130] overflow-y-auto overflow-x-hidden overscroll-contain text-[#E5E5E0] [-webkit-overflow-scrolling:touch]"
      style={{ pointerEvents: present ? 'auto' : 'none' }}
      initial={{ backgroundColor: 'rgba(25,24,22,0)' }}
      animate={{ backgroundColor: 'rgba(25,24,22,1)' }}
      exit={{ opacity: 0, transition: { duration: 0.26, ease: EASE_OUT } }}
      transition={{ duration: DUR.base }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: DUR.quick, delay: 0.15 }}
        className="sticky top-0 z-[70] h-0"
      >
        <motion.div
          aria-hidden
          className="absolute inset-x-0 top-0 h-[2px] origin-left bg-[var(--site-accent)]"
          style={{ scaleX: scrollYProgress }}
        />
        <div
          className="flex items-center justify-between px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:pt-5"
          style={{ background: `linear-gradient(${CHARCOAL} 40%, rgba(25,24,22,0))` }}
        >
          <p className={`${LABEL} tabular-nums text-[#E5E5E0]/50`} style={FONT_DISPLAY}>
            Case study <span className="ml-2 text-[#E5E5E0]/80">{count(index)}</span>
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={() => close.current()}
            aria-label="Close case study"
            className="flex h-11 items-center justify-center gap-2 rounded-[3px] border border-solid px-3.5 text-[#E5E5E0]/70 transition-colors duration-200 hover:border-[#E5E5E0]/40 hover:text-[#E5E5E0] active:scale-[0.97]"
            style={{ borderColor: 'rgba(229, 229, 224, 0.15)', backgroundColor: CHARCOAL }}
          >
            <X size={16} strokeWidth={2} aria-hidden />
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.12em]" style={FONT_DISPLAY}>
              Close
            </span>
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        <Story
          key={p.id}
          p={p}
          next={next}
          nextLabel={count((index + 1) % sequence.length)}
          entry={entry}
          landed={landed}
          reduce={reduce}
          root={scrollRef}
          register={register}
          onPlaced={onPlaced}
          onWiped={onWiped}
          onNext={turn}
        />
      </AnimatePresence>
    </motion.div>
  )
}

/* ───────────────────────── host: opening, flights, closing ───────────────────────── */

type Props = {
  /** The project to open; null when closed. */
  openId: number | null
  /** The projects as currently shown (filtered/searched), in order: drives next-project. */
  projects: PortfolioProject[]
  onClose: () => void
}

const lockScroll = () => {
  const els = [document.querySelector<HTMLElement>('[data-main] main') ?? document.querySelector<HTMLElement>('main'), document.getElementById('projects')]
  const saved = els.filter((el): el is HTMLElement => !!el).map((el) => ({ el, overflow: el.style.overflow, overflowY: el.style.overflowY }))
  saved.forEach(({ el }) => {
    el.style.overflow = 'hidden'
    el.style.overflowY = 'hidden'
  })
  return () =>
    saved.forEach(({ el, overflow, overflowY }) => {
      el.style.overflow = overflow
      el.style.overflowY = overflowY
    })
}

const ProjectCaseStudy = ({ openId, projects, onClose }: Props) => {
  const reduce = !!useReducedMotion()
  const [current, setCurrent] = useState<PortfolioProject | null>(null)
  const [entry, setEntry] = useState<Entry>('none')
  const [landed, setLanded] = useState(false)
  const [flight, setFlight] = useState<Flight | null>(null)
  const [layerKey, setLayerKey] = useState(0)
  const flightEl = useRef<HTMLImageElement>(null)
  const flightKey = useRef(0)
  const pendingFrom = useRef<Rect | null>(null)
  const awaitingPlace = useRef(false)
  const hidden = useRef(new Set<HTMLElement>())
  const opener = useRef<HTMLElement | null>(null)
  const projectsRef = useRef(projects)
  projectsRef.current = projects
  const [sequence, setSequence] = useState<PortfolioProject[]>(projects)

  const hide = (el: HTMLElement) => {
    el.style.visibility = 'hidden'
    hidden.current.add(el)
  }
  const unhideAll = () => {
    hidden.current.forEach((el) => (el.style.visibility = ''))
    hidden.current.clear()
  }

  // Open.
  useEffect(() => {
    if (openId === null) return
    const p = projectsRef.current.find((x) => x.id === openId) ?? portfolioProjects.find((x) => x.id === openId)
    if (!p) return
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    unhideAll()
    setFlight(null)
    const thumb = reduce ? null : findThumb(p.id)
    pendingFrom.current = thumb ? rectOf(thumb) : null
    awaitingPlace.current = !!thumb
    if (thumb) hide(thumb)
    setSequence(projectsRef.current.some((x) => x.id === p.id) ? projectsRef.current : [p])
    setEntry(reduce ? 'none' : thumb ? 'flight' : 'wipe')
    setLanded(reduce)
    setLayerKey((k) => k + 1)
    setCurrent(p)
  }, [openId])

  // Keep the page behind still (never scrolled) from opening until the image is home.
  const locked = current !== null || flight !== null
  useEffect(() => (locked ? lockScroll() : undefined), [locked])

  // Unmount safety: never leave a card hidden.
  useEffect(() => () => unhideAll(), [])

  const onPlaced = (hero: Rect) => {
    // Once per opening/turn (StrictMode replays layout effects in development).
    if (!awaitingPlace.current) return
    awaitingPlace.current = false
    const from = pendingFrom.current
    pendingFrom.current = null
    if (!from || !current) {
      setLanded(true)
      return
    }
    flightKey.current += 1
    setFlight({ key: flightKey.current, src: still(current) ?? '', from, to: hero, back: false })
  }

  const onFlightDone = () => {
    if (!flight) return
    if (flight.back) unhideAll()
    else setLanded(true)
    setFlight(null)
  }

  const onTurn = (next: PortfolioProject, thumb: Rect | null) => {
    unhideAll()
    setFlight(null)
    pendingFrom.current = thumb
    awaitingPlace.current = !!thumb
    setEntry(reduce ? 'none' : thumb ? 'flight' : 'wipe')
    setLanded(reduce)
    setCurrent(next)
  }

  const onRequestClose = (hero: HTMLElement | null) => {
    if (!current) return
    const target = reduce ? null : findThumb(current.id)
    // From wherever the image is right now: mid-flight copy, or the hero if it's on screen.
    let from: Rect | null = null
    if (flightEl.current) from = rectOf(flightEl.current)
    else if (hero && visibleShare(rectOf(hero)) > 0.3) from = rectOf(hero)
    unhideAll()
    if (target && from && still(current)) {
      if (hero) hero.style.opacity = '0'
      hide(target)
      flightKey.current += 1
      setFlight({ key: flightKey.current, src: still(current) ?? '', from, to: rectOf(target), back: true })
    } else {
      setFlight(null)
    }
    pendingFrom.current = null
    awaitingPlace.current = false
    setCurrent(null)
    onClose()
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {current && (
          <Layer
            key={layerKey}
            p={current}
            sequence={sequence}
            entry={entry}
            landed={landed}
            reduce={reduce}
            onPlaced={onPlaced}
            onWiped={() => setLanded(true)}
            onRequestClose={onRequestClose}
            onTurn={onTurn}
          />
        )}
      </AnimatePresence>
      {flight && <FlightImage key={flight.key} f={flight} elRef={flightEl} onDone={onFlightDone} />}
    </MotionConfig>,
    document.body,
  )
}

export default ProjectCaseStudy
