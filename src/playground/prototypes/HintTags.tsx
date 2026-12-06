/**
 * Hint tags: the restyled ContextHint bubble, shown as a static swatch row and live on
 * hover targets (the real component, mounted here).
 */
import ContextHint from '../../components/ContextHint'
import { HINT_TONES, type HintTone } from '../../data/hints'
import { FONT_DISPLAY } from '../../theme/fonts'

const SAMPLES: { tone: HintTone; text: string; where: string }[] = [
  { tone: 'peach', text: 'Go ahead, give it a spin.', where: 'Hero photo wheel' },
  { tone: 'mint', text: 'Try pressing deploy.', where: 'What I Do · Full stack' },
  { tone: 'lilac', text: 'Click a shape to rearrange it.', where: 'What I Do · Design' },
  { tone: 'sky', text: 'Click to give the orbit a nudge.', where: 'What I Do · Engineering' },
  { tone: 'butter', text: 'There is more to this one.', where: 'Projects · a highlighted card' },
]

const Tag = ({ tone, text, hover }: { tone: HintTone; text: string; hover?: boolean }) => (
  <span
    className="inline-flex w-max items-center justify-center whitespace-nowrap rounded-full px-[14px] py-[7px] text-[13.5px] leading-[1.25] tracking-[-0.01em] text-[#201D1D]"
    style={{ ...FONT_DISPLAY, background: hover ? HINT_TONES[tone].hover : HINT_TONES[tone].fill }}
  >
    {text}
  </span>
)

const HintTags = () => (
  <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-6" style={FONT_DISPLAY}>
    <ContextHint />
    <h2 className="text-[1.6rem] tracking-[-0.03em]">The tones</h2>
    <p className="mt-1 text-[0.9rem] text-[var(--site-muted)]">At rest, and the deeper shade each one settles from as it appears.</p>
    <div className="mt-5 grid gap-3">
      {SAMPLES.map((s) => (
        <div key={s.tone} className="grid grid-cols-[6rem_auto_auto_1fr] items-center gap-4">
          <span className="text-[0.85rem] text-[var(--site-muted)]">{s.tone}</span>
          <Tag tone={s.tone} text={s.text} />
          <Tag tone={s.tone} text={s.text} hover />
          <span className="text-[0.8rem] text-[var(--site-muted)]">{s.where}</span>
        </div>
      ))}
    </div>

    <h2 className="mt-12 text-[1.6rem] tracking-[-0.03em]">Live</h2>
    <p className="mt-1 text-[0.9rem] text-[var(--site-muted)]">
      Hover a card (or Tab to it). Move straight from one card to the next and the same tag swaps its text and fill.
    </p>
    <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
      {SAMPLES.map((s) => (
        <button
          key={s.tone}
          type="button"
          data-hint={s.text}
          data-hint-tone={s.tone}
          data-hint-place="below"
          className="flex h-36 items-end rounded-[18px] bg-[var(--site-surface)] p-4 text-left text-[0.9rem] transition-colors duration-150 hover:bg-[#e2e2e2]"
        >
          {s.where}
        </button>
      ))}
    </div>
    <div className="mt-3 rounded-[18px] bg-[#201D1D] p-6 text-[0.9rem] text-[#F4F4F4]">
      <button type="button" data-hint="Still reads on the dark case study." data-hint-tone="peach" data-hint-place="below" className="rounded-full bg-[#F4F4F4]/10 px-4 py-2">
        On charcoal
      </button>
    </div>
  </div>
)

export default HintTags
