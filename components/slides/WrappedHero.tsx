"use client";

import { useBeat } from "@/components/stage/use-beat";
import { useCountTo } from "@/lib/motion/use-count-to";
import { heroFormatter, type Hero } from "@/lib/slides/view-model";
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

const LAND_MS = 200;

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
 * reserved: hidden through setup and beat, it lands at reveal (opacity and a small rise, nothing else) and counts from
 * zero when `countTo` is set. Settled (tap, seen screen, reduced motion) and inactive screens never count.
 * Reduced motion arrives as `settled` from the shell; the count hook also reads the OS query as a second guard.
 * Screen readers get one string (number, unit, tag); the animated span is aria-hidden so they never hear the count.
 * The unit uses `.type-headline` so it reads as part of the number, not as a caption.
 */
export function WrappedHero({ hero, showTag = true, className, immediate = false }: WrappedHeroProps): React.JSX.Element {
  const { phase, settled, active } = useBeat();
  // A multiple lands whole: counted from 0x it passes through values under 1x, which read as a loss (R4a: "0.9x" next
  // to "Profit $19").
  const isMultiple = hero.format.kind === "multiple";
  const counts = hero.countTo !== null && !isMultiple;
  // The clock moves `phase` to "settled" at 1,500 ms on its own; only a tap or reduced motion sets `settled`. A clock
  // settle keeps the hero shown and lets a running count finish (it ends about 1,400 ms).
  const revealed = phase === "reveal" || phase === "settled";
  const counting = !immediate && counts && active && revealed && !settled;
  const count = useCountTo({ target: hero.countTo ?? 0, format: heroFormatter(hero), active: counting });
  const showsCount = counting && count.phase === "counting";
  const text = showsCount ? count.text : hero.text;
  const visible = immediate || settled || revealed;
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
          {text}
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
