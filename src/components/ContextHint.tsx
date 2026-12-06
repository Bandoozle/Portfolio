/**
 * Contextual hint bubble: a subtle layer of personality, not an assistant.
 *
 * Mark an element with data-hint="…" (and optionally data-hint-place, data-hint-touch,
 * and a descendant with data-hint-anchor). The element is the hitbox; one bubble exists
 * at a time. The visitor's own cursor is never replaced or hidden.
 *
 *  hover     after 350ms inside a hitbox the bubble appears 14px below-right of the real
 *            cursor and follows it on a tight, critically damped spring (~50ms settle, no
 *            overshoot). Moving between children of the same hitbox changes nothing
 *  edges     near the right/bottom edge it flips to the other side of the cursor
 *  switch    moving straight into another hitbox swaps the text on the same bubble;
 *            within 300ms of one closing, the next opens instantly (no repeated delay)
 *  look      a filled capsule, like a tag: no border, tail or shadow; one centred line of ink
 *            text on a soft fill. Each hint has its own fill from a curated set (hints.ts),
 *            or data-hint-tone="peach|lilac|butter|mint|sky" on the element
 *  enter     spring, 0.25s visual, bounce 0.15: scale 0.9→1 from the corner nearest the cursor;
 *            the fill arrives a shade deeper and settles to its tone over 450ms
 *  tone      moving straight into a hitbox with another tone crossfades the fill (220ms)
 *  leave     leaving the hitbox (or the window) fades it out over 120ms
 *  discover  pressing/clicking the element dismisses its hint for the rest of the visit
 *  keyboard  focus-visible shows it anchored to the element after 150ms; blur hides it
 *  touch     no hover is simulated; elements with data-hint-touch show their hint once,
 *            anchored to the element, after 700ms in view; it leaves after 2.6s or on touch
 *  reduced   follows the cursor directly (no spring), fades only
 *  never     takes clicks (pointer-events none), shows while a modal is open, or carries
 *            information that exists only in the bubble (aria-hidden)
 *
 * Anchored placements (keyboard, touch): above (centered; flips below near the top edge),
 * below (centered), inside-start (inside the top-left corner), below-start (under the
 * [data-hint-anchor] descendant, left aligned).
 */
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HINT_TONES, hintTone, type HintTone } from '../data/hints'
import { FONT_DISPLAY } from '../theme/fonts'

const INK = '#201D1D'
const HOVER_DELAY = 350
const FOCUS_DELAY = 150
const WARM_MS = 300
const OFFSET = 14
const GAP = 10
const INSET = 12
const EDGE = 12
const MAX_W = 300
const TOUCH_SHOW_MS = 2600
const SPRING = { type: 'spring', visualDuration: 0.25, bounce: 0.15 } as const
/** Critically damped (damping = 2·√(k·m) ≈ 49): settles in ~50ms, no overshoot, barely trails. */
const FOLLOW = { stiffness: 1500, damping: 49, mass: 0.4 }

type Place = 'above' | 'below' | 'inside-start' | 'below-start'
type Shown = { id: number; text: string; tone: HintTone; translate: string; origin: string; instant: boolean }

const modalOpen = () => !!document.querySelector('[aria-modal="true"]')

/** Element-anchored position (keyboard and touch), as a point plus a CSS translate. */
const anchorFor = (el: HTMLElement) => {
  const want = (el.dataset.hintPlace as Place | undefined) ?? 'above'
  const anchor = el.querySelector<HTMLElement>('[data-hint-anchor]') ?? el
  const r = anchor.getBoundingClientRect()
  const vw = window.innerWidth
  const start = { translate: '0 0', origin: '0% 0%' }
  if (want === 'inside-start') return { x: Math.max(EDGE, r.left + INSET), y: r.top + INSET, ...start }
  if (want === 'below-start') return { x: Math.min(Math.max(EDGE, r.left), vw - MAX_W - EDGE), y: r.bottom + GAP, ...start }
  const cx = Math.min(Math.max(r.left + r.width / 2, EDGE + MAX_W / 2), vw - EDGE - MAX_W / 2)
  const below = { x: cx, y: r.bottom + GAP, translate: '-50% 0', origin: '50% 0%' }
  // Not enough room above (bubble is ~40px tall): flip below.
  if (want === 'below' || r.top - GAP - 44 < 8) return below
  return { x: cx, y: r.top - GAP, translate: '-50% -100%', origin: '50% 100%' }
}

const ContextHint = () => {
  const reduce = !!useReducedMotion()
  const [shown, setShown] = useState<Shown | null>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const springX = useSpring(rawX, FOLLOW)
  const springY = useSpring(rawY, FOLLOW)

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const discovered = new WeakSet<HTMLElement>()
    let target: HTMLElement | null = null
    let mode: 'cursor' | 'anchor' = 'cursor'
    let seq = 0
    let showTimer = 0
    let autoHide = 0
    let scrollRaf = 0
    let lastVisibleAt = -Infinity
    let visible = false
    let cx = -1
    let cy = -1
    let flip = ''

    const moveTo = (x: number, y: number, jump: boolean) => {
      rawX.set(x)
      rawY.set(y)
      if (jump) {
        springX.jump(x)
        springY.jump(y)
      }
    }

    /** Cursor placement: offset below-right, flipped to the other side near an edge. */
    const placeAtCursor = (jump: boolean) => {
      const w = bubble.current?.offsetWidth ?? MAX_W
      const h = bubble.current?.offsetHeight ?? 44
      const fx = cx + OFFSET + w > window.innerWidth - EDGE
      const fy = cy + OFFSET + h > window.innerHeight - EDGE
      const f = `${+fx}${+fy}`
      // A flip moves the bubble to the other side of the cursor: jump, don't glide across it.
      moveTo(fx ? cx - OFFSET : cx + OFFSET, fy ? cy - OFFSET : cy + OFFSET, jump || f !== flip)
      const changed = f !== flip
      flip = f
      return {
        changed,
        translate: `${fx ? '-100%' : '0'} ${fy ? '-100%' : '0'}`,
        origin: `${fx ? '100%' : '0%'} ${fy ? '100%' : '0%'}`,
      }
    }

    const hide = () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(autoHide)
      if (visible) lastVisibleAt = performance.now()
      visible = false
      target = null
      flip = ''
      setShown(null)
    }

    const reveal = (el: HTMLElement, instant: boolean, touchMs = 0) => {
      if (target !== el || modalOpen() || !el.isConnected) return
      const text = el.dataset.hint ?? ''
      const p = mode === 'cursor' ? placeAtCursor(true) : anchorFor(el)
      if (mode === 'anchor' && 'x' in p) moveTo(p.x, p.y, true)
      // Continuing from another hitbox keeps the same bubble and swaps only the text.
      const keep = visible
      visible = true
      setShown((s) => ({
        id: keep && s ? s.id : ++seq,
        text,
        tone: hintTone(text, el.dataset.hintTone),
        translate: p.translate,
        origin: p.origin,
        instant: instant || (keep && !!s),
      }))
      if (touchMs) autoHide = window.setTimeout(hide, touchMs)
    }

    const hintOf = (node: EventTarget | null) => {
      const el = node instanceof Element ? node.closest<HTMLElement>('[data-hint]') : null
      return el && el.dataset.hint && !discovered.has(el) ? el : null
    }

    /** The hitbox under the cursor changed (or didn't). */
    const evaluate = (el: HTMLElement | null) => {
      if (modalOpen()) el = null
      if (el === target && mode === 'cursor') {
        if (visible) {
          const p = placeAtCursor(false)
          if (p.changed) setShown((s) => (s ? { ...s, translate: p.translate, origin: p.origin } : s))
        }
        return
      }
      window.clearTimeout(showTimer)
      if (!el) {
        if (target) hide()
        return
      }
      target = el
      mode = 'cursor'
      if (visible || performance.now() - lastVisibleAt < WARM_MS) reveal(el, true)
      else showTimer = window.setTimeout(() => reveal(el, false), HOVER_DELAY)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      cx = e.clientX
      cy = e.clientY
      evaluate(hintOf(e.target))
    }
    const onOut = (e: PointerEvent) => {
      // Left the window entirely.
      if (e.pointerType === 'mouse' && !e.relatedTarget && target) hide()
    }
    const onDown = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-hint]') : null
      if (el) discovered.add(el)
      if (visible || target) hide()
    }
    const onFocusIn = (e: FocusEvent) => {
      const el = hintOf(e.target)
      if (!el || !(e.target as Element).matches(':focus-visible')) return
      window.clearTimeout(showTimer)
      target = el
      mode = 'anchor'
      showTimer = window.setTimeout(() => reveal(el, false), FOCUS_DELAY)
    }
    const onFocusOut = (e: FocusEvent) => {
      if (mode === 'anchor' && hintOf(e.target) === target) hide()
    }
    // Content scrolls under a still cursor: re-check what it's over, or re-anchor.
    const onScroll = () => {
      if (scrollRaf || (!visible && !target)) return
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0
        if (mode === 'cursor') {
          if (cx >= 0) evaluate(hintOf(document.elementFromPoint(cx, cy)))
        } else if (visible && target) {
          const a = anchorFor(target)
          moveTo(a.x, a.y, true)
        }
      })
    }

    if (fine) {
      document.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerout', onOut)
    }
    document.addEventListener('pointerdown', onDown, { capture: true })
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    window.addEventListener('scroll', onScroll, { passive: true, capture: true })

    // Touch: a one-time hint when a gesture-driven element has settled into view.
    const io: IntersectionObserver | null = fine
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const el = entry.target as HTMLElement
              const timer = Number(el.dataset.hintTimer || 0)
              if (entry.intersectionRatio >= 0.6 && !timer) {
                el.dataset.hintTimer = String(
                  window.setTimeout(() => {
                    io?.unobserve(el)
                    if (visible || discovered.has(el)) return
                    target = el
                    mode = 'anchor'
                    reveal(el, false, TOUCH_SHOW_MS)
                  }, 700),
                )
              } else if (entry.intersectionRatio < 0.6 && timer) {
                window.clearTimeout(timer)
                delete el.dataset.hintTimer
              }
            }
          },
          { threshold: [0, 0.6] },
        )
    const observeTouch = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('[data-hint-touch]').forEach((el) => {
        if (el.offsetParent) io?.observe(el)
      })
    }, 500)

    return () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onOut)
      document.removeEventListener('pointerdown', onDown, { capture: true })
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.clearTimeout(showTimer)
      window.clearTimeout(autoHide)
      window.clearTimeout(observeTouch)
      cancelAnimationFrame(scrollRaf)
      io?.disconnect()
    }
  }, [rawX, rawY, springX, springY])

  const still = reduce || !!shown?.instant
  const node = (
    <AnimatePresence>
      {shown && (
        <motion.p
          key={shown.id}
          ref={bubble}
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-[120] w-max whitespace-nowrap rounded-full px-[14px] py-[7px] text-center text-[13.5px] leading-[1.25] tracking-[-0.01em]"
          style={{
            ...FONT_DISPLAY,
            x: reduce ? rawX : springX,
            y: reduce ? rawY : springY,
            translate: shown.translate,
            transformOrigin: shown.origin,
            color: INK,
          }}
          initial={
            still
              ? { opacity: 0, backgroundColor: HINT_TONES[shown.tone].fill }
              : { opacity: 0, scale: 0.9, backgroundColor: HINT_TONES[shown.tone].hover }
          }
          animate={{
            opacity: 1,
            scale: 1,
            backgroundColor: HINT_TONES[shown.tone].fill,
            transition: {
              ...(still ? { duration: reduce ? 0.15 : 0.08 } : SPRING),
              backgroundColor: { duration: shown.instant ? 0.22 : 0.45, ease: [0.23, 1, 0.32, 1] },
            },
          }}
          exit={{ opacity: 0, transition: { duration: 0.12, ease: 'easeOut' } }}
        >
          <motion.span
            key={shown.text}
            className="block"
            initial={{ opacity: 0.35 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
          >
            {shown.text}
          </motion.span>
        </motion.p>
      )}
    </AnimatePresence>
  )

  return createPortal(node, document.body)
}

export default ContextHint
