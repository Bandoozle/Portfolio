import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import AboutMeSection from './AboutMeSection'
import MobileNav from './MobileNav'
import HeroAboutDraw from './HeroAboutDraw'
import about1 from '../images/optimized/about1.webp'
import about2 from '../images/optimized/about2.webp'
import about3 from '../images/optimized/about3.webp'
import about4 from '../images/optimized/about4.webp'
import { preloadPortfolioAssets } from '../preloadPortfolioAssets'
import { createMomentum, type Momentum, type MomentumFrame } from './heroMomentum'
import { HINTS } from '../data/hints'
import { FONT_DISPLAY } from '../theme/fonts'
import { backToDesktop } from '../desktopWindow'
import { SOUND_OFF_PATH, SOUND_ON_PATH, useSoundMuted } from '../sound/useSoundMuted'

const EASE = [0.22, 1, 0.36, 1] as const

/** Same set used by the cursor image spawn trail */
const ARC_IMAGES = [about1, about2, about3, about4] as const

/** Repeat so the denser ribbon still fills the wheel */
const ARC_ITEMS = [...ARC_IMAGES, ...ARC_IMAGES, ...ARC_IMAGES, ...ARC_IMAGES, ...ARC_IMAGES] as const

/**
 * The wheel never rests: it drifts about one photo every five seconds (deg/s), and only
 * holds still while it is grabbed. On load it gets a livelier push that eases into the
 * drift (deg/s, time constant in s); throws ease back into it the same way.
 */
const ARC_DRIFT = 3.6
const ARC_INTRO = { vel: 14, tau: 1.2 }

/**
 * Landscape cards (~5:4). Radius + slot count keep neighbor gaps close to
 * the earlier ~4.4vw clear spacing while the crest stays dramatic.
 */
const CARD_W = '21vw'
const CARD_H = '16.5vw'

/**
 * Tighter radius → steeper crest. Fewer slots (20) preserve card gaps.
 */
const ARC_RADIUS = '82vw'

/** How far the apex card-center sits below the stage top — extra room so crest isn’t clipped */
const APEX_INSET = `calc(${CARD_H} / 2 + 2.25rem)`

/**
 * Crest band tall enough for the upper arc. Lower-half spokes are hidden in JS
 * so the bottom of the wheel never shows; overflow is a safety clip only.
 */
const STAGE_H = `calc(${CARD_H} + 28vw)`

/** Black frame around the media */
const CARD_FRAME = '0.26em'
const FRAME_COLOR = '#201D1D'

const MENU_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Projects', href: '#projects' },
  { label: 'What I Do', href: '#what-i-do' },
  { label: 'Experience', href: '#experience' },
  { label: 'Questions', href: '#faq' },
  { label: 'Contact', href: '#contact' },
] as const

/**
 * Per-tab landing offset (px). Change these, save, then click the tab again.
 * +N → section sits lower (more space above)
 * -N → section sits higher
 * Start with ±80 or ±120 if you want a very obvious move.
 */
const NAV_SCROLL_OFFSET: Record<string, number> = {
  hero: 0,
  about: 100,
  projects: -40,
  'what-i-do': -40,
  experience: -120,
  faq: -110,
  contact: -140,
}

/** Sticky nav clearance before per-tab offsets apply. */
const NAV_SCROLL_PAD_MOBILE = 96
const NAV_SCROLL_PAD_DESKTOP = 112

/** Ease-out cubic — snappy section swipes inside the portfolio scroller. */
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

let navScrollRaf = 0

const scrollMainToHash = (hash: string, instant = false) => {
  const id = hash.replace(/^#/, '')
  if (!id) return

  const scroller = document.querySelector('[data-main] main')
  const target = document.getElementById(id)
  if (!(scroller instanceof HTMLElement) || !target) return

  const desktop = window.matchMedia('(min-width: 640px)').matches
  const pad = desktop ? NAV_SCROLL_PAD_DESKTOP : NAV_SCROLL_PAD_MOBILE
  const extra = NAV_SCROLL_OFFSET[id] ?? 0

  // Hero always pins to the top of the scroller (+ optional offset).
  const nextTop =
    id === 'hero'
      ? Math.max(0, -extra)
      : scroller.scrollTop +
        (target.getBoundingClientRect().top - scroller.getBoundingClientRect().top) -
        pad -
        extra

  if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scroller.scrollTo({ top: nextTop, behavior: 'auto' })
    return
  }

  const start = scroller.scrollTop
  const delta = nextTop - start
  if (Math.abs(delta) < 1) return

  // Fast swipe: short floor, hard cap so long jumps stay quick
  const duration = Math.min(520, Math.max(240, Math.abs(delta) * 0.28))
  const t0 = performance.now()

  cancelAnimationFrame(navScrollRaf)
  const tick = (now: number) => {
    const t = Math.min(1, (now - t0) / duration)
    scroller.scrollTo({ top: start + delta * easeOutCubic(t), behavior: 'auto' })
    if (t < 1) navScrollRaf = requestAnimationFrame(tick)
  }
  navScrollRaf = requestAnimationFrame(tick)
}

const onNavHashClick = (event: MouseEvent<HTMLAnchorElement>) => {
  const href = event.currentTarget.getAttribute('href')
  if (!href?.startsWith('#')) return
  event.preventDefault()
  scrollMainToHash(href)
  history.pushState(null, '', href)
}

const StickyNav = () => {
  const [overExperience, setOverExperience] = useState(false)
  const sound = useSoundMuted()

  // The site scrolls inside <main>. Resolve links from Ask and old bookmarks after React mounts.
  useEffect(() => {
    let frame = 0
    const followLink = () => {
      cancelAnimationFrame(frame)
      const hash = window.location.hash
      if (hash && Object.prototype.hasOwnProperty.call(NAV_SCROLL_OFFSET, hash.slice(1))) {
        frame = requestAnimationFrame(() => scrollMainToHash(hash, true))
      }
    }
    followLink()
    window.addEventListener('hashchange', followLink)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('hashchange', followLink)
    }
  }, [])

  useEffect(() => {
    const scroller = document.querySelector('[data-main] main')
    if (!(scroller instanceof HTMLElement)) return

    const update = () => {
      const experience = document.getElementById('experience')
      if (!experience) {
        setOverExperience(false)
        return
      }
      // Desktop bar only: it darkens slightly while it floats over the dark Experience band.
      const rect = experience.getBoundingClientRect()
      const navBand = 96
      setOverExperience(rect.top < navBand && rect.bottom > navBand)
    }

    scroller.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => {
      scroller.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const barBg = overExperience ? '#2E2B2B' : '#201D1D'
  const barBorder = '2px solid rgba(244, 244, 244, 0.28)'

  return (
    <>
      {/* Mobile — compact floating toolbar (ribbon · section · previous/next) */}
      <MobileNav
        navigate={(hash) => {
          scrollMainToHash(hash)
          history.pushState(null, '', hash)
        }}
      />

      {/* Desktop — full tab bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 hidden justify-center px-4 pt-6 sm:flex md:px-5 md:pt-7">
        <nav
          className="pointer-events-auto flex w-fit max-w-[calc(100vw-1.5rem)] items-center justify-center gap-2 lg:gap-4 text-[#F4F4F4]"
          style={FONT_DISPLAY}
          aria-label="Primary"
        >
          <a
            href="/#desktop"
            onClick={backToDesktop}
            aria-label="Back to desktop"
            title="Back to desktop"
            className="flex size-[clamp(2.75rem,4.5vw,3.35rem)] shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-75"
            style={{ backgroundColor: barBg, border: barBorder }}
          >
            <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="2" y="3" width="20" height="15" rx="3.5" />
              <path d="M12 18v3M8 21h8M9.5 8.3v1M14.5 8.3v1M8.5 12c1.6 2.8 5.4 2.8 7 0" />
            </svg>
          </a>

          {sound.available && (
            <button
              type="button"
              data-sound="none"
              onClick={sound.toggle}
              aria-label={sound.muted ? 'Enable sound effects' : 'Mute sound effects'}
              title={sound.muted ? 'Enable sound effects' : 'Mute sound effects'}
              className="flex size-[clamp(2.75rem,4.5vw,3.35rem)] shrink-0 items-center justify-center rounded-[10px] transition-opacity hover:opacity-75"
              style={{ backgroundColor: barBg, border: barBorder }}
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={sound.muted ? SOUND_OFF_PATH : SOUND_ON_PATH} />
              </svg>
            </button>
          )}

          <ul
            className="flex h-[clamp(2.75rem,4.5vw,3.35rem)] items-center gap-x-3 rounded-[10px] px-3 transition-[background-color,border-color] duration-300 ease-out md:gap-x-5 md:px-5 lg:gap-x-7 lg:px-7"
            style={{ backgroundColor: barBg, border: barBorder }}
          >
            {MENU_LINKS.map((link) => (
              <li key={link.label} className="shrink-0">
                <a
                  href={link.href}
                  onClick={onNavHashClick}
                  className="block whitespace-nowrap text-[clamp(0.95rem,1.7vw,1.15rem)] font-normal leading-none tracking-[-0.015em] transition-opacity hover:opacity-70"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  )
}

type CaptionPart =
  | { type: 'text'; value: string }
  | { type: 'pill'; value: string; bg: string; border: string; ink: string }

const CAPTION_PARTS: CaptionPart[] = [
  { type: 'text', value: 'A portfolio of ' },
  {
    type: 'pill',
    value: 'full-stack',
    bg: '#FFE8DE',
    border: '#F5C4B0',
    ink: '#9A3D1C',
  },
  { type: 'text', value: ' products, ' },
  {
    type: 'pill',
    value: 'ML',
    bg: '#E8EEF8',
    border: '#B8C6E0',
    ink: '#2F4A7A',
  },
  { type: 'text', value: ', and ' },
  {
    type: 'pill',
    value: 'AI',
    bg: '#E7F3EA',
    border: '#B7D9C0',
    ink: '#2F6B3C',
  },
  { type: 'text', value: ' tools, shipped with ' },
  {
    type: 'pill',
    value: 'React',
    bg: '#EAF6FB',
    border: '#A9D2E4',
    ink: '#1F5F78',
  },
  { type: 'text', value: ', ' },
  {
    type: 'pill',
    value: 'Python',
    bg: '#FFF3D6',
    border: '#E6C98A',
    ink: '#8A5A12',
  },
  { type: 'text', value: ', and clean ' },
  {
    type: 'pill',
    value: 'product',
    bg: '#F5EAF2',
    border: '#D9B8CF',
    ink: '#7A3D66',
  },
  { type: 'text', value: ' thinking.' },
]

const HeroCaption = () => (
  <p
    className="mx-auto mt-[clamp(1.25rem,4vw,3.75rem)] mb-[clamp(1.25rem,3vw,2.75rem)] max-w-[52rem] px-3 text-center text-[clamp(1.15rem,3.6vw,2.25rem)] leading-[1.45] text-[var(--site-ink)] sm:leading-[1.55]"
    style={FONT_DISPLAY}
  >
    {CAPTION_PARTS.map((part, i) =>
      part.type === 'pill' ? (
        <span
          key={`${part.value}-${i}`}
          className="mx-[0.08em] inline-flex translate-y-[-0.05em] items-center rounded-full px-[0.5em] py-[0.08em] text-[0.92em] leading-none"
          style={{
            backgroundColor: part.bg,
            border: `1px solid ${part.border}`,
            color: part.ink,
          }}
        >
          {part.value}
        </span>
      ) : (
        <span key={`t-${i}`}>{part.value}</span>
      ),
    )}
  </p>
)

/**
 * OSMO-style image arc: cards are bolted to spokes on a spinning wheel.
 * Only the upper half is visible — lower-half spokes are hidden every frame
 * so the crest never needs aggressive clipping that would cut the top cards.
 * Desktop / tablet only — mobile uses ImageCarousel.
 */
/** Lift + shadow while the photos are held (desktop wheel and mobile strip share it). */
const HELD_FRAME =
  'transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none group-data-[held]/photos:scale-[1.025] group-data-[held]/photos:shadow-[0_18px_40px_-18px_rgba(32,29,29,0.45)]'

const PHOTO_STAGE_LABEL = 'Photos of Marco. Drag, or use the left and right arrow keys, to spin.'

/**
 * Pointer handling for a momentum strip. Mouse drags start at once; touch drags only
 * after the finger has clearly moved sideways, so vertical swipes stay native page
 * scrolls (with `touch-action: pan-y`, the browser cancels the pointer when it scrolls).
 */
const useMomentumDrag = (
  engine: React.RefObject<Momentum | null>,
  pxToUnits: (px: number) => number,
  onTouch: () => void,
) => {
  const ptr = useRef<null | { id: number; x: number; y: number; locked: boolean; mouse: boolean }>(null)
  const [held, setHeld] = useState(false)

  const end = (e: React.PointerEvent<HTMLElement>, throwIt: boolean) => {
    const p = ptr.current
    if (!p || p.id !== e.pointerId) return
    ptr.current = null
    setHeld(false)
    if (p.locked) engine.current?.release(e.timeStamp, throwIt)
  }

  const handlers = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !engine.current || ptr.current) return
      const mouse = e.pointerType === 'mouse'
      ptr.current = { id: e.pointerId, x: e.clientX, y: e.clientY, locked: mouse, mouse }
      if (mouse) {
        e.currentTarget.setPointerCapture(e.pointerId)
        engine.current.grab(e.timeStamp)
        setHeld(true)
      } else {
        onTouch()
      }
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const p = ptr.current
      if (!p || p.id !== e.pointerId || !engine.current) return
      if (!p.locked) {
        const dx = Math.abs(e.clientX - p.x)
        const dy = Math.abs(e.clientY - p.y)
        if (dy > 8 && dy > dx) {
          ptr.current = null // a scroll: let the browser have it
          return
        }
        if (dx < 8) return
        p.locked = true
        p.x = e.clientX
        engine.current.grab(e.timeStamp)
        setHeld(true)
      }
      engine.current.track(pxToUnits(e.clientX - p.x), e.timeStamp)
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => end(e, true),
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => end(e, false),
  }

  return { handlers, held }
}

const WHEEL_TAU = 0.55
const WHEEL_MAX_VEL = 420 // deg/s
const WHEEL_LEAN = 0.045 // deg of lean per deg/s
const WHEEL_MAX_LEAN = 5
const STEP_MS = 280

const ImageArc = ({ reducedMotion }: { reducedMotion: boolean }) => {
  const wheelRef = useRef<HTMLDivElement>(null)
  const spokeRefs = useRef<(HTMLDivElement | null)[]>([])
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const engine = useRef<Momentum | null>(null)
  const slot = 360 / ARC_ITEMS.length

  const radiusPx = () => window.innerWidth * (parseFloat(ARC_RADIUS) / 100)
  const { handlers, held } = useMomentumDrag(engine, (px) => (px / radiusPx()) * (180 / Math.PI), () => {})

  useEffect(() => {
    const wheel = wheelRef.current
    if (!wheel) return

    // Last written state per spoke: only touch the DOM when a card crosses the
    // horizon, instead of 40 style writes every frame.
    const shown: (boolean | undefined)[] = []
    let leanWritten = ''

    const paint = ({ pos, lean }: MomentumFrame) => {
      wheel.style.transform = `rotate(${pos}deg)`
      const deg = Math.max(-WHEEL_MAX_LEAN, Math.min(WHEEL_MAX_LEAN, -lean * WHEEL_LEAN))
      const leanStr = Math.abs(deg) < 0.01 ? '' : `rotate(${deg.toFixed(2)}deg)`
      const leanChanged = leanStr !== leanWritten
      leanWritten = leanStr
      spokeRefs.current.forEach((spoke, index) => {
        if (!spoke) return
        let angleDeg = (slot * index + pos) % 360
        if (angleDeg < 0) angleDeg += 360
        const onUpper = Math.cos((angleDeg * Math.PI) / 180) > 0.02
        const card = cardRefs.current[index]
        // Lean is written on each visible card's own transform (no inherited CSS vars).
        if (onUpper && card && (leanChanged || shown[index] !== onUpper)) card.style.transform = leanStr
        if (shown[index] === onUpper) return
        shown[index] = onUpper
        spoke.style.visibility = onUpper ? 'visible' : 'hidden'
        spoke.style.opacity = onUpper ? '1' : '0'
      })
    }

    const e = createMomentum({ ambient: ARC_DRIFT, intro: ARC_INTRO, dir: 1, tau: WHEEL_TAU, maxVel: WHEEL_MAX_VEL, stepMs: STEP_MS, paint })
    engine.current = e

    // Run only on desktop/tablet widths and while the hero is on screen.
    const mq = window.matchMedia('(min-width: 640px)')
    let onScreen = true
    const sync = () => e.setOnScreen(onScreen && mq.matches)
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      sync()
    })
    if (wheel.parentElement) io.observe(wheel.parentElement)
    mq.addEventListener('change', sync)
    e.repaint()
    sync()
    return () => {
      io.disconnect()
      mq.removeEventListener('change', sync)
      e.destroy()
      engine.current = null
    }
  }, [slot])

  useEffect(() => {
    engine.current?.setReduce(reducedMotion)
  }, [reducedMotion])

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    // → brings the next photo in from the right (the wheel turns counter-clockwise).
    engine.current?.step(event.key === 'ArrowRight' ? -1 : 1, slot)
  }

  return (
    <div
      className="group/photos relative z-[2] hidden w-screen max-w-none sm:block"
      style={{ marginLeft: 'calc(50% - 50vw)' }}
      data-held={held || undefined}
    >
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={PHOTO_STAGE_LABEL}
        data-hint={HINTS.photos}
        tabIndex={0}
        onKeyDown={onKeyDown}
        {...handlers}
        className="relative w-full select-none overflow-x-hidden overflow-y-hidden outline-none [touch-action:pan-y] focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--site-accent)]"
        style={{
          height: STAGE_H,
          ['--arc-radius' as string]: ARC_RADIUS,
          cursor: held ? 'grabbing' : 'grab',
        }}
      >
        {/* Crest band — wheel spokes only; no guide ring */}
        <div
          ref={wheelRef}
          className="absolute left-1/2 z-[2] will-change-transform"
          style={{
            top: `calc(${APEX_INSET} + ${ARC_RADIUS})`,
            width: 0,
            height: 0,
          }}
        >
          {ARC_ITEMS.map((src, index) => (
            <div
              key={`${src}-${index}`}
              ref={(el) => {
                spokeRefs.current[index] = el
              }}
              className="absolute left-0 top-0 will-change-[opacity,visibility]"
              style={{
                width: 0,
                height: 0,
                transform: `rotate(${slot * index}deg)`,
                visibility: 'hidden',
              }}
            >
              <div
                ref={(el) => {
                  cardRefs.current[index] = el
                }}
                className="absolute"
                style={{
                  width: CARD_W,
                  height: CARD_H,
                  left: `calc(${CARD_W} / -2)`,
                  top: `calc((var(--arc-radius) * -1) - (${CARD_H} / 2))`,
                  transformOrigin: '50% 100%',
                }}
              >
                <div
                  className={`box-border h-full w-full overflow-hidden rounded-[7px] ${HELD_FRAME}`}
                  style={{ padding: CARD_FRAME, backgroundColor: FRAME_COLOR }}
                >
                  <div className="relative h-full w-full overflow-hidden rounded-[5px]" style={{ backgroundColor: FRAME_COLOR }}>
                    <img
                      src={src}
                      alt=""
                      className="absolute inset-0 block h-full w-full object-cover"
                      draggable={false}
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Mobile — straight L→R marquee of the same hero images. */
const CAROUSEL_CARD_W = 'min(68vw, 15.5rem)'
const CAROUSEL_CARD_H = 'min(54vw, 12.25rem)'
/** Same gentle settle-to-rest push as the wheel, in px/s. */
/** Mobile strip: same rhythm as the wheel, about one card every five seconds (px/s). */
const CAROUSEL_DRIFT = 50
const CAROUSEL_INTRO = { vel: 90, tau: 1.2 }
const CAROUSEL_ITEMS = [...ARC_IMAGES, ...ARC_IMAGES, ...ARC_IMAGES] as const
const CAROUSEL_GAP_PX = 12
const CAROUSEL_MAX_VEL = 3200 // px/s
const CAROUSEL_LEAN = 0.004 // deg of lean per px/s
const CAROUSEL_MAX_LEAN = 4

const ImageCarousel = ({ reducedMotion }: { reducedMotion: boolean }) => {
  const trackRef = useRef<HTMLDivElement>(null)
  const cardEls = useRef<(HTMLDivElement | null)[]>([])
  const engine = useRef<Momentum | null>(null)
  const { handlers, held } = useMomentumDrag(engine, (px) => px, () => {})

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    let loopWidth = 0
    let leanWritten = ''
    const measure = () => {
      loopWidth = track.scrollWidth / 2
    }

    const paint = ({ pos, lean }: MomentumFrame) => {
      let x = pos
      if (loopWidth > 0) {
        const wrapped = ((pos % loopWidth) + loopWidth) % loopWidth
        x = wrapped === 0 ? 0 : wrapped - loopWidth
      }
      track.style.transform = x === 0 ? '' : `translate3d(${x}px, 0, 0)`
      const deg = Math.max(-CAROUSEL_MAX_LEAN, Math.min(CAROUSEL_MAX_LEAN, -lean * CAROUSEL_LEAN))
      const leanStr = Math.abs(deg) < 0.01 ? '' : `rotate(${deg.toFixed(2)}deg)`
      if (leanStr === leanWritten) return
      leanWritten = leanStr
      cardEls.current.forEach((el) => {
        if (el) el.style.transform = leanStr
      })
    }

    const e = createMomentum({
      ambient: CAROUSEL_DRIFT,
      intro: CAROUSEL_INTRO,
      dir: -1,
      tau: WHEEL_TAU,
      maxVel: CAROUSEL_MAX_VEL,
      stepMs: STEP_MS,
      paint,
    })
    engine.current = e

    // Run only on phone widths and while the strip is on screen.
    const mq = window.matchMedia('(max-width: 639px)')
    let onScreen = true
    const sync = () => {
      measure()
      e.setOnScreen(onScreen && mq.matches)
    }
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      sync()
    })
    if (track.parentElement) io.observe(track.parentElement)
    mq.addEventListener('change', sync)
    const onResize = () => {
      measure()
      e.repaint()
    }
    window.addEventListener('resize', onResize)
    sync()
    return () => {
      io.disconnect()
      mq.removeEventListener('change', sync)
      window.removeEventListener('resize', onResize)
      e.destroy()
      engine.current = null
    }
  }, [])

  useEffect(() => {
    engine.current?.setReduce(reducedMotion)
  }, [reducedMotion])

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const card = cardEls.current[0]
    const unit = (card?.offsetWidth ?? 240) + CAROUSEL_GAP_PX
    engine.current?.step(event.key === 'ArrowRight' ? -1 : 1, unit)
  }

  const renderCards = (keyPrefix: string, offset: number) =>
    CAROUSEL_ITEMS.map((src, index) => (
      <div
        key={`${keyPrefix}-${src}-${index}`}
        ref={(el) => {
          cardEls.current[offset + index] = el
        }}
        className="shrink-0"
        style={{ width: CAROUSEL_CARD_W, height: CAROUSEL_CARD_H, transformOrigin: '50% 100%' }}
      >
        <div
          className={`box-border h-full w-full overflow-hidden rounded-[7px] ${HELD_FRAME}`}
          style={{ padding: CARD_FRAME, backgroundColor: FRAME_COLOR }}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[5px]" style={{ backgroundColor: FRAME_COLOR }}>
            <img
              src={src}
              alt=""
              className="absolute inset-0 block h-full w-full object-cover"
              draggable={false}
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </div>
    ))

  return (
    <div
      className="group/photos relative z-[2] w-screen max-w-none sm:hidden"
      style={{ marginLeft: 'calc(50% - 50vw)' }}
      data-held={held || undefined}
    >
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={PHOTO_STAGE_LABEL}
        data-hint={HINTS.photos}
        data-hint-place="below"
        data-hint-touch
        tabIndex={0}
        onKeyDown={onKeyDown}
        {...handlers}
        className="relative overflow-x-hidden outline-none [touch-action:pan-y] select-none focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[var(--site-accent)]"
      >
        <div ref={trackRef} className="flex w-max items-center gap-3 will-change-transform px-3 py-1">
          {renderCards('a', 0)}
          {renderCards('b', CAROUSEL_ITEMS.length)}
        </div>
      </div>
    </div>
  )
}

const IntroHero = () => {
  const prefersReducedMotion = useReducedMotion()
  const reducedMotion = prefersReducedMotion === true

  useEffect(() => {
    preloadPortfolioAssets()
  }, [])

  return (
    <div id="hero" className="hero-section-scope relative overflow-visible" style={{ color: 'var(--site-ink)' }}>
      <section
        className="relative flex flex-col items-center pt-[clamp(3.5rem,10svh,12.5rem)] pb-[4.5rem] text-center sm:pb-0 sm:pt-[clamp(6.5rem,18svh,12.5rem)]"
        aria-label="Portfolio hero"
      >
        <StickyNav />

        <div id="content" tabIndex={-1} className="relative z-20 w-full px-3 outline-none sm:px-4 md:px-5 lg:px-6">
          <motion.h1
            className="hero-mega-type mt-4 w-full font-normal text-[clamp(2.75rem,12vw,min(10rem,20svh))] leading-[0.82] tracking-[-0.05em] sm:mt-8"
            style={{ textTransform: 'none', fontWeight: 400 }}
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            Marco Areliano Suteja
          </motion.h1>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
          >
            <HeroCaption />
          </motion.div>
        </div>

        <div className="relative mt-2 w-full overflow-visible sm:mt-3">
          <motion.div
            className="relative z-[2] w-full"
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.16, ease: EASE }}
          >
            <ImageCarousel reducedMotion={reducedMotion} />
            <ImageArc reducedMotion={reducedMotion} />
          </motion.div>

          {/* Draw starts at About — path origin sits with this block */}
          <div className="relative z-[1] mx-auto mt-8 w-full max-w-[min(64rem,96vw)] overflow-visible bg-transparent px-3 pb-4 sm:-mt-[clamp(5rem,12vw,11rem)] sm:mt-0 sm:px-6 sm:pb-[clamp(2rem,5vw,3.5rem)]">
            <HeroAboutDraw />
            <div className="relative z-[1]">
              <AboutMeSection />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default IntroHero
