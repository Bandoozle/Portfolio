/**
 * Prototype 2 — card → full-page case study, in the dark language of the original project modal.
 *
 * Art direction: the original ProjectDetailView palette (charcoal #191816, media stage #0B0B0A,
 * off-white #E5E5E0 with 65–75% supporting text, 10% hairlines, 4px corners), its bold uppercase
 * title, dark tech badges and bordered uppercase GitHub button, set as an editorial page with
 * generous space. Orange (#F15720) is used sparingly: reading progress, chapter numerals, the
 * rule each chapter draws, and the next-project arrow.
 *
 * Storyboard
 *  open      click card: the lights go down (page fades to charcoal, 320ms) while its thumbnail
 *            morphs into the cinematic hero image (shared element, settle spring ~500ms, bounce
 *            0.08). Meta fades in (+120ms), the uppercase title rises out of a mask (500ms
 *            ease-out, +180ms), then subtitle, overview, facts (+60ms steps). Video previews
 *            start only after the morph lands.
 *  read      a 2px orange progress line tracks the scroll. Four chapters (problem / what I built /
 *            my part / results): each draws a short orange rule, its numeral and label fade in,
 *            then the text settles, once, as it enters the viewport. Results reads as a pull quote.
 *  next      the closing band shows the next project. Pressing it turns the page: the story
 *            lifts away (200ms), the next hero unwipes from the bottom (clip-path, 600ms ease-out).
 *  close     Esc / close button: the story drops away (120ms), the page lightens (200ms) while
 *            the image morphs back into its card (spring). Closing mid-open reverses in place.
 *  focus     focus moves to Close on open, Tab is trapped inside, focus returns to the card.
 *  reduced   MotionConfig reducedMotion="user": no morph or movement, opacity crossfades only.
 *  mobile    one column; facts stack under the overview; the close button stays reachable.
 */
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useIsPresent,
  useScroll,
  type Variants,
} from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ProjectTechStack from '../../components/ProjectTechStack'
import { portfolioProjects, type PortfolioProject } from '../../data/portfolioProjects'
import { FONT_BODY, FONT_DISPLAY } from '../../theme/fonts'
import { DUR, EASE_OUT, SPRING_SETTLE } from '../motion'

const PROJECTS = portfolioProjects.filter((p) => p.group === 'main').slice(0, 6)

/** The original modal's palette. */
const CHARCOAL = '#191816'
const STAGE = '#0B0B0A'
const HAIRLINE = 'rgba(229, 229, 224, 0.1)'

const CHAPTERS = [
  { key: 'problem', label: 'The problem' },
  { key: 'solution', label: 'What I built' },
  { key: 'contribution', label: 'My contribution' },
  { key: 'result', label: 'Results' },
] as const

const still = (p: PortfolioProject) => p.poster ?? p.image
const fit = (p: PortfolioProject) => (p.imageFit === 'contain' ? 'object-contain' : 'object-cover')
const two = (n: number) => String(n).padStart(2, '0')
const counter = (p: PortfolioProject) => `${two(PROJECTS.findIndex((x) => x.id === p.id) + 1)} / ${two(PROJECTS.length)}`

/** Page scroll lock shared by overlapping layers (one can still be closing as the next opens). */
let scrollLocks = 0

const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Small uppercase label, as in the original modal's meta line. */
const LABEL = 'text-[0.66rem] font-medium uppercase tracking-[0.18em]'

/* Drawn arrows: the trial font has no arrow glyphs. */
const ArrowRight = ({ size = '0.7em' }: { size?: string }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 10h14M11 4l6 6-6 6" />
  </svg>
)
const ArrowUpRight = () => (
  <svg width="0.8rem" height="0.8rem" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 14 14 6M7 6h7v7" />
  </svg>
)

/* ───────────────────────── grid card (same look as the live GridProjectCard) ───────────────────────── */

const Card = ({
  p,
  onOpen,
  lifted,
  onSettled,
}: {
  p: PortfolioProject
  onOpen: (p: PortfolioProject) => void
  lifted: boolean
  onSettled: () => void
}) => (
  <article className="group min-w-0">
    <button
      type="button"
      onClick={() => onOpen(p)}
      className="block w-full min-w-0 cursor-pointer px-0.5 text-left"
      aria-label={`${p.title}: open case study`}
    >
      <motion.div
        layoutId={`media-${p.id}`}
        transition={SPRING_SETTLE}
        onLayoutAnimationComplete={onSettled}
        className="relative isolate aspect-video w-full overflow-hidden"
        style={{ borderRadius: 5, backgroundColor: STAGE, zIndex: lifted ? 60 : 'auto' }}
      >
        <img src={still(p)} alt="" draggable={false} className={`absolute inset-0 h-full w-full ${fit(p)}`} />
      </motion.div>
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

/* ───────────────────────── case study ───────────────────────── */

const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: DUR.slow, ease: EASE_OUT, delay: 0.3 + i * 0.06 },
  }),
}

const Chapter = ({
  index,
  label,
  text,
  root,
}: {
  index: number
  label: string
  text: string
  root: React.RefObject<HTMLDivElement | null>
}) => {
  const last = index === CHAPTERS.length - 1
  return (
    <motion.section
      initial="hidden"
      whileInView="show"
      viewport={{ root, once: true, amount: 0.3 }}
      className="relative grid gap-4 border-t py-10 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:gap-12 md:py-16"
      style={{ borderColor: HAIRLINE }}
    >
      {/* the orange rule draws over the hairline */}
      <motion.div
        aria-hidden
        className="absolute -top-px left-0 h-[2px] w-12 origin-left bg-[var(--site-accent)]"
        variants={{
          hidden: { scaleX: 0 },
          show: { scaleX: 1, transition: { duration: DUR.slow, ease: EASE_OUT } },
        }}
      />
      <motion.p
        className={`flex items-baseline gap-4 md:pt-[0.6rem] ${LABEL}`}
        style={FONT_DISPLAY}
        variants={{
          hidden: { opacity: 0 },
          show: { opacity: 1, transition: { duration: DUR.base, delay: 0.12 } },
        }}
      >
        <span className="tabular-nums text-[var(--site-accent)]">{two(index + 1)}</span>
        <span className="text-[#E5E5E0]/65">{label}</span>
      </motion.p>
      <motion.p
        className={
          last
            ? 'max-w-[38ch] text-pretty text-[clamp(1.3rem,2.1vw,1.8rem)] leading-[1.3] tracking-[-0.02em] text-[#E5E5E0]'
            : 'max-w-[60ch] text-pretty text-[clamp(1.02rem,1.35vw,1.2rem)] leading-[1.75] text-[#E5E5E0]/75'
        }
        style={last ? FONT_DISPLAY : FONT_BODY}
        variants={{
          hidden: { opacity: 0, y: 16 },
          show: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT, delay: 0.2 } },
        }}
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

const Story = ({
  p,
  morph,
  root,
  onNext,
  next,
  turning,
  onTurned,
}: {
  p: PortfolioProject
  morph: boolean
  root: React.RefObject<HTMLDivElement | null>
  onNext: () => void
  next: PortfolioProject
  /** Page turn in progress: lift the whole story away in place, then the parent swaps it. */
  turning: boolean
  onTurned: () => void
}) => {
  const reduce = !!useReducedMotion()
  const [landed, setLanded] = useState(!morph)
  const titleId = `cs-title-${p.id}`

  return (
    <motion.article
      aria-labelledby={titleId}
      initial={false}
      animate={turning ? { opacity: 0, y: -16 } : { opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: DUR.instant } }}
      transition={{ duration: DUR.quick, ease: EASE_OUT }}
      onAnimationComplete={() => turning && onTurned()}
      className="mx-auto w-full max-w-[1240px] px-5 pb-20 pt-24 sm:px-8 md:pb-28 md:pt-28"
    >
      {/* ── title block ── */}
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
            className="max-w-[16ch] text-[clamp(2.6rem,8.4vw,7.75rem)] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#E5E5E0]"
            style={FONT_DISPLAY}
          >
            {p.title}
          </motion.h2>
        </div>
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
      </header>

      {/* ── cinematic hero: shared element when opened from the grid, a clip-path unwipe when turned to ── */}
      <motion.div
        // After a page turn the hero joins the shared element once it has landed, so closing
        // still morphs home, into the card of the project being read.
        layoutId={morph || landed ? `media-${p.id}` : undefined}
        transition={SPRING_SETTLE}
        onLayoutAnimationComplete={() => setLanded(true)}
        initial={morph ? undefined : { clipPath: 'inset(100% 0% 0% 0% round 4px)' }}
        animate={morph ? undefined : { clipPath: 'inset(0% 0% 0% 0% round 4px)' }}
        onAnimationComplete={() => !morph && setLanded(true)}
        {...(!morph && { transition: { duration: 0.6, ease: EASE_OUT } })}
        className="relative mt-10 aspect-video overflow-hidden md:mt-14"
        style={{
          borderRadius: 4,
          backgroundColor: STAGE,
          boxShadow: '0 40px 80px -40px rgba(0,0,0,0.7), 0 0 0 1px rgba(229,229,224,0.06)',
        }}
      >
        <img src={still(p)} alt="" className={`absolute inset-0 h-full w-full ${fit(p)}`} />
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

      {/* ── overview: lead paragraph + facts ── */}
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
          <Fact label="Built with">
            <ProjectTechStack stack={p.stack} variant="dark" className="normal-case tracking-normal" />
          </Fact>
          {p.github && (
            <Fact label="Source">
              <a
                href={p.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 underline decoration-[#E5E5E0]/25 underline-offset-4 transition-colors duration-200 hover:decoration-[var(--site-accent)]"
              >
                GitHub <ArrowUpRight />
              </a>
            </Fact>
          )}
        </motion.dl>
      </div>

      {/* ── the story ── */}
      <div className="mt-20 md:mt-32">
        {CHAPTERS.map((c, i) => (
          <Chapter key={c.key} index={i} label={c.label} text={p[c.key]} root={root} />
        ))}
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

      {/* ── next project ── */}
      <button
        type="button"
        onClick={onNext}
        className="group mt-24 block w-full border-t pt-8 text-left md:mt-36 md:pt-10"
        style={{ borderColor: HAIRLINE }}
      >
        <span className={`flex items-center justify-between ${LABEL} text-[#E5E5E0]/50`} style={FONT_DISPLAY}>
          <span>Next project</span>
          <span className="tabular-nums">{counter(next)}</span>
        </span>
        <span className="mt-6 grid items-end gap-6 md:mt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:gap-12">
          <span
            className="flex items-end gap-4 text-[clamp(2.2rem,6.4vw,5.75rem)] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#E5E5E0]/80 transition-colors duration-300 [@media(hover:hover)]:group-hover:text-[#E5E5E0]"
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
          <span className="relative block aspect-video overflow-hidden rounded-[4px]" style={{ backgroundColor: STAGE }}>
            <img
              src={still(next)}
              alt=""
              className={`h-full w-full ${fit(next)} opacity-80 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)]:group-hover:scale-[1.04] [@media(hover:hover)]:group-hover:opacity-100 motion-reduce:transition-none`}
            />
          </span>
        </span>
      </button>
    </motion.article>
  )
}

const CaseStudy = ({ start, onClose }: { start: PortfolioProject; onClose: (current: PortfolioProject) => void }) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [p, setP] = useState(start)
  const pRef = useRef(p)
  pRef.current = p
  const [morph, setMorph] = useState(true)
  const [turning, setTurning] = useState(false)
  const reduce = !!useReducedMotion()
  const next = PROJECTS[(PROJECTS.findIndex((x) => x.id === p.id) + 1) % PROJECTS.length]
  const { scrollYProgress } = useScroll({ container: scrollRef })
  // Once closing starts, the (now see-through) layer stays mounted until the image has flown
  // home: let clicks through and hand focus back to the card right away, not when it unmounts.
  const present = useIsPresent()
  const presentRef = useRef(present)
  presentRef.current = present
  const opener = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!present && opener.current?.isConnected) opener.current.focus({ preventScroll: true })
  }, [present])

  // Scroll lock, focus in, Tab trap, Esc, focus restore.
  useEffect(() => {
    opener.current = document.activeElement as HTMLElement | null
    const html = document.documentElement
    if (scrollLocks++ === 0) html.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (!presentRef.current) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current(pRef.current)
        return
      }
      if (e.key !== 'Tab' || !scrollRef.current) return
      const items = [...scrollRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (--scrollLocks === 0) html.style.overflow = ''
      if (opener.current?.isConnected && !opener.current.contains(document.activeElement)) opener.current.focus({ preventScroll: true })
    }
  }, [])

  // The old story has faded out in place; swap stories and start the new one at the top.
  const turnPage = () => {
    setMorph(false)
    setP(next)
    setTurning(false)
    scrollRef.current?.scrollTo({ top: 0 })
    closeRef.current?.focus({ preventScroll: true })
  }

  return (
    <motion.div
      ref={scrollRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${p.title} case study`}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain text-[#E5E5E0]"
      style={{ pointerEvents: present ? 'auto' : 'none' }}
      initial={{ backgroundColor: 'rgba(25,24,22,0)' }}
      animate={{ backgroundColor: 'rgba(25,24,22,1)' }}
      exit={{ backgroundColor: 'rgba(25,24,22,0)', transition: { duration: DUR.quick } }}
      transition={{ duration: DUR.base }}
    >
      {/* top bar: counter, reading progress, close (original modal's bordered button) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: DUR.instant } }}
        transition={{ duration: DUR.quick, delay: 0.15 }}
        className="sticky top-0 z-[70] h-0"
      >
        <motion.div
          aria-hidden
          className="absolute inset-x-0 top-0 h-[2px] origin-left bg-[var(--site-accent)]"
          style={{ scaleX: scrollYProgress }}
        />
        <div
          className="flex items-center justify-between px-4 pb-6 pt-4 sm:px-6 sm:pt-5"
          style={{ background: `linear-gradient(${CHARCOAL} 40%, rgba(25,24,22,0))` }}
        >
          <p className={`${LABEL} tabular-nums text-[#E5E5E0]/50`} style={FONT_DISPLAY}>
            Case study <span className="ml-2 text-[#E5E5E0]/80">{counter(p)}</span>
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={() => onClose(p)}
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
      <Story
        key={p.id}
        p={p}
        morph={morph}
        root={scrollRef}
        next={next}
        turning={turning}
        onNext={() => {
          if (reduce) turnPage()
          else setTurning(true)
        }}
        onTurned={turnPage}
      />
    </motion.div>
  )
}

/* ───────────────────────── prototype shell ───────────────────────── */

const CaseStudyTransition = () => {
  const [open, setOpen] = useState<PortfolioProject | null>(null)
  const [lifted, setLifted] = useState<number | null>(null)

  return (
    <MotionConfig reducedMotion="user">
      <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-5" aria-label="Case study prototype">
        <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {PROJECTS.map((p) => (
            <Card
              key={p.id}
              p={p}
              lifted={lifted === p.id}
              onSettled={() => setLifted((id) => (id === p.id ? null : id))}
              onOpen={(proj) => {
                setLifted(null)
                setOpen(proj)
              }}
            />
          ))}
        </div>
      </section>
      <AnimatePresence>
        {open && (
          <CaseStudy
            key={open.id}
            start={open}
            onClose={(current) => {
              setLifted(current.id)
              setOpen(null)
            }}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}

export default CaseStudyTransition
