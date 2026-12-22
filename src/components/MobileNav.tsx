/**
 * Mobile navigation (below 640px): a compact charcoal toolbar floating at the bottom centre.
 *
 *   [ ribbon ] │ [ Section name ▾ ] │ [ ‹ ] [ › ]
 *
 * Tapping the section name grows a compact section list upward from the same shell.
 * Nothing else: no logo, counters, dots or radial menu. The label lives in a fixed-width
 * slot so the closed toolbar never changes size between sections.
 *
 * Storyboard
 *  scroll    the active section follows the reader (the last section whose top has passed
 *            40% of the screen). A change rolls the label directionally: forward, the old name
 *            slides out left and the new one arrives from the right (and the reverse going
 *            back), 0.36s spring with a 3px blur in/out. The ribbon wave slides one wavelength
 *            the same way, so the mark seems to carry you along.
 *  arrows    press: the button sinks (scale 0.88) and its chevron nudges 2px in its direction;
 *            release springs back. The page glides to the previous or next section and the
 *            label names the destination at once instead of flickering through the sections
 *            passed on the way. The ends are disabled (Home has no previous, Contact no next).
 *  picker    tap the section name: the charcoal shell keeps its bottom edge anchored and
 *            springs taller (border-radius eases from pill → soft rectangle). The list rises
 *            out of the toolbar — height spring first, then each row fades/slides up with a
 *            35ms stagger from the bottom. Active row gets a thin orange bar. Choose a row
 *            (or tap outside / Escape) and the list sinks back into the bar; choosing also
 *            glides to that section. Chevron beside the name rotates to mark open/closed.
 *  reduced   MotionConfig reducedMotion="user": no sliding or nudges, label crossfades only;
 *            picker open/close is a short opacity fade without height choreography.
 *  a11y      arrow buttons say where they go; a polite live region announces the section
 *            reached by an arrow or picker jump (not every scroll change). Picker is a
 *            listbox: Escape closes, ↑/↓ move, Enter/Space select.
 */
import { AnimatePresence, MotionConfig, motion, type Variants } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'
import { FONT_DISPLAY } from '../theme/fonts'
import { backToDesktop } from '../desktopWindow'
import { SOUND_OFF_PATH, SOUND_ON_PATH, useSoundMuted } from '../sound/useSoundMuted'

const SECTIONS = [
  { id: 'hero', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'what-i-do', label: 'What I Do' },
  { id: 'experience', label: 'Experience' },
  { id: 'faq', label: 'Questions' },
  { id: 'contact', label: 'Contact' },
] as const

const SWAP = { type: 'spring', visualDuration: 0.36, bounce: 0 } as const
const PRESS = { type: 'spring', visualDuration: 0.18, bounce: 0.3 } as const
const GROW = { type: 'spring', visualDuration: 0.34, bounce: 0.08 } as const
const GROW_EXIT = { type: 'spring', visualDuration: 0.26, bounce: 0 } as const
const ROW = { type: 'spring', visualDuration: 0.28, bounce: 0.05 } as const

/** Index of the section the reader is in. */
const useActiveIndex = (pinned: React.RefObject<{ index: number; until: number } | null>) => {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>('[data-main] main')
    if (!scroller) return
    let raf = 0
    const measure = () => {
      raf = 0
      const pin = pinned.current
      if (pin && performance.now() < pin.until) {
        setIndex(pin.index)
        return
      }
      const probe = window.innerHeight * 0.4
      let current = 0
      SECTIONS.forEach((s, i) => {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= probe) current = i
      })
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) current = SECTIONS.length - 1
      setIndex(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    measure()
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [pinned])
  return index
}

/* ── ribbon mark: a short cut of the bento's ribbon, as a seamless wave ── */

const WAVE = 12 // wavelength in px
const wavePath = (() => {
  // Three wavelengths, so sliding by one never shows an end.
  let d = `M${-WAVE} 9`
  for (let i = -1; i < 2; i++) {
    const x = i * WAVE
    d += ` C${x + 3} 3.5 ${x + 3} 3.5 ${x + 6} 9 S${x + 9} 14.5 ${x + 12} 9`
  }
  return d
})()

const Ribbon = ({ index, dir, still }: { index: number; dir: number; still: boolean }) => (
  <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden className="shrink-0 overflow-hidden">
    <defs>
      <linearGradient id="nav-ribbon" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#FF8A57" />
        <stop offset="1" stopColor="#F15720" />
      </linearGradient>
    </defs>
    <motion.g
      key={index}
      initial={still ? false : { x: 2 + dir * WAVE }}
      animate={{ x: 2 }}
      transition={{ type: 'spring', visualDuration: 0.5, bounce: 0 }}
    >
      <path d={wavePath} fill="none" stroke="url(#nav-ribbon)" strokeWidth="3.4" strokeLinecap="round" />
    </motion.g>
  </svg>
)

/* ── directional label ── */

const label: Variants = {
  enter: (dir: number) => ({ x: dir * 16, opacity: 0, filter: 'blur(3px)' }),
  center: { x: 0, opacity: 1, filter: 'blur(0px)' },
  exit: (dir: number) => ({ x: dir * -16, opacity: 0, filter: 'blur(3px)' }),
}

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.04 } },
  exit: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
}

const rowVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: ROW },
  exit: { opacity: 0, y: 6, transition: { duration: 0.14 } },
}

const Chevron = ({ dir }: { dir: -1 | 1 }) => (
  <motion.svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    aria-hidden
    variants={{ rest: { x: 0 }, press: { x: dir * 2 } }}
    transition={PRESS}
  >
    <path
      d={dir < 0 ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </motion.svg>
)

const Arrow = ({ dir, to, onGo }: { dir: -1 | 1; to: string | null; onGo: () => void }) => (
  <motion.button
    type="button"
    disabled={!to}
    onClick={onGo}
    aria-label={to ? `${dir < 0 ? 'Previous' : 'Next'} section: ${to}` : dir < 0 ? 'No previous section' : 'No next section'}
    initial="rest"
    animate="rest"
    whileTap={to ? 'press' : undefined}
    variants={{ rest: { scale: 1 }, press: { scale: 0.88 } }}
    transition={PRESS}
    className="flex h-11 w-11 items-center justify-center rounded-full text-[#F4F4F4] transition-[opacity,background-color] duration-150 active:bg-[#F4F4F4]/[0.08] disabled:opacity-25"
  >
    <Chevron dir={dir} />
  </motion.button>
)

type Props = {
  /** Smooth-scrolls the page to a hash (the site's own section scroller). */
  navigate: (hash: string) => void
}

const MobileNav = ({ navigate }: Props) => {
  const pinned = useRef<{ index: number; until: number } | null>(null)
  const index = useActiveIndex(pinned)
  const [announce, setAnnounce] = useState('')
  const [open, setOpen] = useState(false)
  const sound = useSoundMuted()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  const listId = useId()
  // Direction of the last section change (stable across unrelated re-renders, so an
  // exiting label keeps sliding the way it started).
  const last = useRef(index)
  const dirRef = useRef(1)
  const moved = useRef(false)
  if (index !== last.current) {
    dirRef.current = index > last.current ? 1 : -1
    last.current = index
    moved.current = true
  }
  const dir = dirRef.current

  const close = (returnFocus = false) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }

  const jumpTo = (target: number) => {
    if (target < 0 || target >= SECTIONS.length) return
    pinned.current = { index: target, until: performance.now() + 900 }
    navigate(`#${SECTIONS[target].id}`)
    setAnnounce(SECTIONS[target].label)
    close(true)
  }

  const go = (step: -1 | 1) => {
    if (open) close()
    const target = index + step
    if (target < 0 || target >= SECTIONS.length) return
    // Name the destination at once; scroll tracking takes over again after the glide.
    pinned.current = { index: target, until: performance.now() + 900 }
    navigate(`#${SECTIONS[target].id}`)
    setAnnounce(SECTIONS[target].label)
  }

  useEffect(() => {
    if (!open) return

    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close(true)
        return
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') {
        return
      }
      event.preventDefault()
      const activeEl = document.activeElement
      const currentOpt = optionRefs.current.findIndex((el) => el === activeEl)
      const from = currentOpt >= 0 ? currentOpt : index
      let next = from
      if (event.key === 'ArrowDown') next = Math.min(SECTIONS.length - 1, from + 1)
      if (event.key === 'ArrowUp') next = Math.max(0, from - 1)
      if (event.key === 'Home') next = 0
      if (event.key === 'End') next = SECTIONS.length - 1
      optionRefs.current[next]?.focus()
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    // Focus the active option once the list has painted.
    const focusTimer = window.setTimeout(() => {
      optionRefs.current[index]?.focus()
    }, 90)

    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(focusTimer)
    }
  }, [open, index])

  const prev = SECTIONS[index - 1]?.label ?? null
  const next = SECTIONS[index + 1]?.label ?? null
  const current = SECTIONS[index].label

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center sm:hidden"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 1.25rem)' }}
      >
        <motion.nav
          aria-label="Sections"
          initial={false}
          animate={{ borderRadius: open ? 22 : 999 }}
          transition={open ? GROW : GROW_EXIT}
          className="pointer-events-auto flex flex-col overflow-hidden bg-[#201D1D] text-[#F4F4F4]"
          style={{
            ...FONT_DISPLAY,
            boxShadow: '0 10px 28px -12px rgba(32,29,29,0.45), inset 0 0 0 1px rgba(244,244,244,0.06)',
          }}
        >
          <AnimatePresence initial={false}>
            {open ? (
              <motion.div
                key="picker"
                initial={{ height: 0, opacity: 0.6 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0.55, transition: GROW_EXIT }}
                transition={GROW}
                className="overflow-hidden"
              >
                <a href="/#desktop" onClick={backToDesktop} className="mx-2.5 mt-2 flex h-10 items-center gap-2 rounded-[10px] pl-3.5 text-[0.9rem] hover:bg-white/10">
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <rect x="2" y="3" width="20" height="15" rx="3.5" />
                    <path d="M12 18v3M8 21h8M9.5 8.3v1M14.5 8.3v1M8.5 12c1.6 2.8 5.4 2.8 7 0" />
                  </svg>
                  Back to desktop
                </a>
                {sound.available && (
                  <button
                    type="button"
                    data-sound="none"
                    onClick={sound.toggle}
                    aria-pressed={!sound.muted}
                    className="mx-2.5 mt-1 flex h-10 w-[calc(100%-1.25rem)] items-center gap-2 rounded-[10px] pl-3.5 text-left text-[0.9rem] hover:bg-white/10"
                  >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={sound.muted ? SOUND_OFF_PATH : SOUND_ON_PATH} />
                    </svg>
                    {sound.muted ? 'Sound effects off' : 'Sound effects on'}
                  </button>
                )}
                <motion.ul
                  id={listId}
                  role="listbox"
                  aria-label="Jump to section"
                  className="flex flex-col px-2.5 pb-1.5 pt-2.5"
                  variants={listVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                >
                  {SECTIONS.map((section, i) => {
                    const active = i === index
                    return (
                      <motion.li key={section.id} variants={rowVariants} className="list-none">
                        <button
                          ref={(el) => {
                            optionRefs.current[i] = el
                          }}
                          type="button"
                          role="option"
                          aria-selected={active}
                          data-sound="shift"
                          onClick={() => jumpTo(i)}
                          className="relative flex h-10 w-full items-center rounded-[10px] pl-3.5 pr-3 text-left transition-colors duration-150 active:bg-[#F4F4F4]/[0.06]"
                        >
                          <span
                            aria-hidden
                            className="absolute left-1.5 top-1/2 h-3.5 w-[2px] -translate-y-1/2 rounded-full bg-[#F15720] transition-opacity duration-200"
                            style={{ opacity: active ? 1 : 0 }}
                          />
                          <span
                            className="whitespace-nowrap text-[0.9rem] leading-none tracking-[-0.01em] transition-colors duration-200"
                            style={{ color: active ? '#F4F4F4' : 'rgba(244,244,244,0.48)' }}
                          >
                            {section.label}
                          </span>
                        </button>
                      </motion.li>
                    )
                  })}
                </motion.ul>
                <div aria-hidden className="mx-4 h-px bg-[#F4F4F4]/12" />
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="flex h-[3.25rem] items-center pl-4 pr-1.5">
            <a href="/#desktop" onClick={backToDesktop} aria-label="Back to desktop" title="Back to desktop"
              className="-mx-2 flex size-11 items-center justify-center rounded-full active:bg-white/10">
              <Ribbon index={index} dir={dir} still={!moved.current} />
            </a>
            <span aria-hidden className="mx-3 h-5 w-px bg-[#F4F4F4]/15" />

            {/* fixed-width slot: the closed toolbar never resizes between sections */}
            <button
              ref={triggerRef}
              type="button"
              aria-label={`Current section: ${current}. Choose a section`}
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-haspopup="listbox"
              onClick={() => setOpen((value) => !value)}
              className="relative flex h-full w-[7.35rem] items-center justify-center gap-1 overflow-hidden rounded-full transition-colors duration-150 active:bg-[#F4F4F4]/[0.06]"
            >
              <span className="relative flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden">
                <AnimatePresence initial={false} custom={dir} mode="popLayout">
                  <motion.span
                    key={current}
                    custom={dir}
                    variants={label}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={SWAP}
                    className="whitespace-nowrap text-[0.92rem] leading-none tracking-[-0.01em]"
                  >
                    {current}
                  </motion.span>
                </AnimatePresence>
              </span>
              <motion.svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                aria-hidden
                animate={{ rotate: open ? 180 : 0 }}
                transition={PRESS}
                className="shrink-0 text-[#F4F4F4]/55"
              >
                <path
                  d="M2.2 3.6 5 6.4l2.8-2.8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
            </button>

            <span aria-hidden className="mx-1.5 h-5 w-px bg-[#F4F4F4]/15" />
            <Arrow dir={-1} to={prev} onGo={() => go(-1)} />
            <Arrow dir={1} to={next} onGo={() => go(1)} />
            <span className="sr-only" aria-live="polite">
              {announce}
            </span>
          </div>
        </motion.nav>
      </div>
    </MotionConfig>
  )
}

export default MobileNav
