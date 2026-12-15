"use client";

import { useBeat } from "@/components/stage/use-beat";
import { type Hero } from "@/lib/slides/view-model";
import { cn } from "@/lib/utils";
import { splitMintSuffix } from "@/components/kit/TokenLabel";

export interface WrappedHeroProps {
  readonly hero: Hero;
  /** The small caption under the number. Default true. */
  readonly showTag?: boolean;
  readonly className?: string;
  /** Use the final figure from the first frame for a cover that supplies its own entrance. */
  readonly immediate?: boolean;
}

/** Short enough that a hero landing at the reveal (400 ms) is fully opaque by about 520 ms (wave 2 one-tap: by 600). */
const LAND_MS = 120;

/** The fit assumes 0.47 em a character. Anton's widest glyphs, measured at 100 px: "%" 1.06 em, "M" 0.75 em. */
const WIDE_GLYPH_CHARS: Readonly<Record<string, number>> = { "%": 2.25, M: 1.6 };

/** The character count the CSS fit divides by: the view model's count, raised by the extra width of any wide glyph. */
export function fitChars(text: string, chars: number): number {
  let extra = 0;
  for (const glyph of text) extra += (WIDE_GLYPH_CHARS[glyph] ?? 1) - 1;
  return Math.round((chars + extra) * 100) / 100;
}

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 3);
}

/** True when the unit and the tag share a word ("trades" over "trades this year"): the tag is dropped, never both. */
export function tagRepeatsUnit(unit: string | undefined, tag: string): boolean {
  if (unit === undefined) return false;
  const tagWords = new Set(wordsOf(tag));
  return wordsOf(unit).some((word) => tagWords.has(word));
}

/**
 * The big number of a Wrapped screen (direction section 4 and 6). The final text is always in the DOM, so the width is
 * reserved: hidden through setup and beat, it lands at reveal (opacity and a small rise, nothing else), already the
 * final value, so it is whole by about 520 ms. It never counts up: wave 2 one-tap found the count read as "0 days", then
 * "3 days", for a real 62, on the frame a judge saw. Settled (tap, seen screen, reduced motion) shows it at once.
 * Screen readers get one string (number, unit, tag); the visual copy is aria-hidden.
 * The unit uses `.type-headline` so it reads as part of the number, not as a caption.
 */
export function WrappedHero({ hero, showTag = true, className, immediate = false }: WrappedHeroProps): React.JSX.Element {
  const { phase, settled } = useBeat();
  // The clock moves `phase` on its own; only a tap, a seen screen or reduced motion sets `settled`.
  const landed = phase === "reveal" || phase === "settled";
  const visible = immediate || settled || landed;
  const lands: React.CSSProperties = {
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(0.06em)",
    transition: immediate || settled ? "none" : `opacity ${LAND_MS}ms var(--arrival-ease), transform ${LAND_MS}ms var(--arrival-ease)`,
    color: "var(--ink)",
  };
  // The 96 px floor keeps a number big (digits and commas run narrower than the 0.47 em fit); a word has no narrow
  // glyphs, so the floor would only push it past the edge (R2: "SUPERCYCLE" clipped to "SUPERCYC" at 375).
  // R4-07: a token name with a mint suffix ("T*RD EB8y") is still a word; the suffix's digits are not a figure.
  const isWord = !/\d/.test(splitMintSuffix(hero.text).ticker);
  const numberStyle = {
    ...lands,
    "--hero-chars": fitChars(hero.text, hero.chars),
    ...(isWord ? { "--hero-floor": "0px" } : {}),
  } as React.CSSProperties;
  const tagShown = showTag && !tagRepeatsUnit(hero.unit, hero.tag);
  const spoken = [hero.text, hero.unit, tagShown ? hero.tag : undefined].filter((part) => part !== undefined).join(" ");
  return (
    <div className={cn(className)} style={{ containerType: "inline-size" }}>
      <div aria-hidden="true">
        <p className="type-hero tabular-nums" style={numberStyle}>
          {hero.text}
        </p>
        {hero.unit === undefined ? null : (
          <p className="type-headline mt-1" style={lands}>
            {hero.unit}
          </p>
        )}
        {tagShown ? (
          <p className="type-tag mt-2" style={lands}>
            {hero.tag}
          </p>
        ) : null}
      </div>
      <span className="sr-only">{spoken}</span>
    </div>
  );
}
