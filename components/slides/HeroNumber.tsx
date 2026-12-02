import { CountUp } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "gain" | "loss" | "grave";

/** Hero fit rule (docs/design/slides.md section 3): 72, then 56, then 44, never smaller. */
export function heroSizeFor(value: string): 72 | 56 | 44 {
  if (value.length <= 6) return 72;
  if (value.length <= 7) return 56;
  return 44;
}

/** Longer than a figure: it is a sentence, so it wraps at headline size instead of cropping. */
const SENTENCE_MIN_LENGTH = 10;

const TONE_CLASS: Readonly<Record<Tone, string>> = {
  neutral: "text-text",
  gain: "text-gain",
  loss: "text-loss",
  grave: "text-grave",
};

const SIZE_CLASS = { 72: "text-[84px]", 56: "text-[60px]", 44: "text-[44px]" } as const;

export interface HeroNumberProps {
  /** Already formatted, at most 3 significant digits. */
  readonly value: string;
  /** Full sentence for screen readers. */
  readonly a11yLabel: string;
  readonly tone?: Tone;
  readonly signed?: boolean;
  /** The one accent block of the slide, behind the figure. Radius 0, never animated. */
  readonly accent?: boolean;
  /** Count the digits up (motion.md section 5). Off for ranks, multiples and anything that is not a balance or a count. */
  readonly count?: boolean;
  /** `display` (default) is the one giant figure of a screen. `headline` is 40px, for a screen that already has its display figure. */
  readonly size?: "display" | "headline";
  readonly className?: string;
}

export function HeroNumber({ value, a11yLabel, tone = "neutral", signed = false, accent = false, count = true, size = "display", className }: HeroNumberProps): React.JSX.Element {
  const isSentence = size === "headline" || value.length >= SENTENCE_MIN_LENGTH;
  let glyph = "";
  if (signed && tone === "gain") glyph = "▲";
  if (signed && tone === "loss") glyph = "▼";
  const shown = glyph === "" ? value : value.replace(/^[+-]/, "");
  const sizeClass = isSentence ? "text-[40px] leading-[1] tracking-[-0.02em]" : cn(SIZE_CLASS[heroSizeFor(shown)], "leading-[0.9] tracking-[-0.03em] whitespace-nowrap");
  const figure = count && !isSentence ? <CountUp value={shown} /> : <span>{shown}</span>;
  return (
    <p className={cn("m-settle font-display font-extrabold tabular-nums", sizeClass, TONE_CLASS[tone], className)} style={{ "--d": 60 } as React.CSSProperties}>
      <span aria-hidden="true" className={cn(isSentence ? "box-decoration-clone" : "inline-flex items-baseline", accent ? "bg-accent px-[0.08em] text-ink" : "")}>
        {glyph === "" ? null : <span className="mr-[0.18em] align-[0.28em] text-[0.3em]">{glyph}</span>}
        {figure}
      </span>
      <span className="sr-only">{a11yLabel}</span>
    </p>
  );
}
