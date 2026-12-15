"use client";

import { useScreenActive, useSettled } from "@/components/stage/use-settle";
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

/** Display size and the usable column at 375px, in px (the same numbers as DISPLAY_MAX_LENGTH's measurements). */
const DISPLAY_PX = 96;
const COLUMN_PX = 327;

/**
 * Width of a display figure in em, measured on the baked reports at 96px ("▲$313" is 311px, "▲$5,666" at 40px is 164px):
 * 0.58em per digit or "$", 0.3em per comma or point, 0.76em for the glyph with its gap, 0.16em of accent padding.
 */
export function figureWidthEm(shown: string, hasGlyph: boolean): number {
  let em = 0.16;
  if (hasGlyph) em += 0.76;
  for (const ch of shown) em += ch === "," || ch === "." ? 0.3 : 0.58;
  return em;
}

/** The font size, in px, that keeps a display-tier figure inside the column: 96 when it fits, smaller when it does not. */
export function fitDisplayPx(shown: string, hasGlyph: boolean): number {
  const fitted = Math.floor((COLUMN_PX * 0.98) / figureWidthEm(shown, hasGlyph));
  return Math.min(DISPLAY_PX, fitted);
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
  /**
   * Hold the slot empty while the screen is not yet active (the wipe), then show the final figure on arrival. The digits
   * never count up (wave 2 one-tap: a count shows partial figures on the frame a judge sees). Off: always shown.
   */
  readonly count?: boolean;
  /** `display` (default) is the one giant figure of a screen. `headline` is 40px, for a screen that already has its display figure. */
  readonly size?: "display" | "headline";
  /**
   * Keep the display tier for a long figure by shrinking it to the column, instead of stepping down to headline.
   * The hierarchy of a screen with two figures (the win above the loss) needs the first to stay the bigger one.
   */
  readonly fit?: boolean;
  readonly className?: string;
}

/**
 * The figure is always the final string. While the screen is not active (the wipe) the slot is empty: `hidden` is true
 * and the caller paints it at opacity 0, keeping its width. A settled screen shows it at once.
 */
function useHeroCount(shown: string, enabled: boolean): { readonly text: string; readonly hidden: boolean } {
  const active = useScreenActive();
  const settled = useSettled();
  if (!enabled || settled) return { text: shown, hidden: false };
  return { text: shown, hidden: !active };
}

export function HeroNumber({ value, a11yLabel, tone = "neutral", signed = false, accent = false, count = true, size = "display", fit = false, className }: HeroNumberProps): React.JSX.Element {
  const isSentence = size === "headline" || value.length >= SENTENCE_MIN_LENGTH;
  let glyph = "";
  if (signed && tone === "gain") glyph = "▲";
  if (signed && tone === "loss") glyph = "▼";
  const shown = glyph === "" ? value : value.replace(/^[+-]/, "");
  const isDisplay = !isSentence && (fit || heroSizeFor(shown, glyph !== "") === "display");
  const fitPx = fit && isDisplay ? fitDisplayPx(shown, glyph !== "") : DISPLAY_PX;
  const pStyle = fitPx < DISPLAY_PX ? { fontSize: `${fitPx}px` } : undefined;
  let sizeClass = "text-headline";
  if (isDisplay) sizeClass = "text-display whitespace-nowrap";
  if (!isSentence && !isDisplay) sizeClass = "text-headline whitespace-nowrap";
  const counted = useHeroCount(shown, count && !isSentence);
  const figure = <span data-count-live={count && !isSentence ? "" : undefined}>{counted.text}</span>;
  return (
    <p className={cn("font-display font-extrabold tabular-nums", sizeClass, TONE_CLASS[tone], className)} style={pStyle}>
      <span aria-hidden="true" style={counted.hidden ? { opacity: 0 } : undefined} className={cn(isSentence ? "box-decoration-clone" : "inline-flex items-baseline", accent ? "bg-accent px-[0.08em] text-ink" : "", accent && !isSentence ? ACCENT_BOX : "")}>
        {glyph === "" ? null : <span className="mr-[0.1em] self-center text-[0.6em]">{glyph}</span>}
        {figure}
      </span>
      <span className="sr-only">{a11yLabel}</span>
    </p>
  );
}
