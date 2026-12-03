import { CountUp } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "gain" | "loss" | "grave";

/**
 * Most characters that fit one line at display size (96px) in the 327px column at 375px. Measured on the baked
 * reports: "$5.7K" is 260px, with the triangle glyph 308px (the glyph counts as one character), "$1,284" about 290px.
 * A percent sign is as wide as two characters: "Top 3%" measured 330px, 3px past the column.
 */
const DISPLAY_MAX_LENGTH = 6;

/**
 * Hero fit rule (docs/design/style.md type scale): display (96px) while the figure fits one line, then headline (40px).
 * A figure is never cropped and never wrapped, so there is no step between the two.
 */
export function heroSizeFor(value: string, hasGlyph = false): "display" | "headline" {
  const percentSigns = value.split("%").length - 1;
  const length = value.length + percentSigns + (hasGlyph ? 1 : 0);
  if (length <= DISPLAY_MAX_LENGTH) return "display";
  return "headline";
}

/** Longer than a figure: it is a sentence, so it wraps at headline size instead of cropping. */
const SENTENCE_MIN_LENGTH = 10;

/**
 * The display line-height (0.9) is shorter than the glyphs, so a figure on an accent block overshot it top and bottom.
 * A taller line box plus a little vertical padding keeps "$5.7K" inside the block at both sizes.
 */
const ACCENT_BOX = "py-[0.06em] leading-[1.1]";

const TONE_CLASS: Readonly<Record<Tone, string>> = {
  neutral: "text-text",
  gain: "text-gain",
  loss: "text-loss",
  grave: "text-grave",
};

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
  const isDisplay = !isSentence && heroSizeFor(shown, glyph !== "") === "display";
  let sizeClass = "text-headline";
  if (isDisplay) sizeClass = "text-display whitespace-nowrap";
  if (!isSentence && !isDisplay) sizeClass = "text-headline whitespace-nowrap";
  const figure = count && !isSentence ? <CountUp value={shown} /> : <span>{shown}</span>;
  return (
    <p className={cn("m-settle font-display font-extrabold tabular-nums", sizeClass, TONE_CLASS[tone], className)} style={{ "--d": 60 } as React.CSSProperties}>
      <span aria-hidden="true" className={cn(isSentence ? "box-decoration-clone" : "inline-flex items-baseline", accent ? "bg-accent px-[0.08em] text-ink" : "", accent && !isSentence ? ACCENT_BOX : "")}>
        {glyph === "" ? null : <span className="mr-[0.1em] self-center text-[0.45em]">{glyph}</span>}
        {figure}
      </span>
      <span className="sr-only">{a11yLabel}</span>
    </p>
  );
}
