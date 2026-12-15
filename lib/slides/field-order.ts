// Field order for the deck (docs/plans/wave-c.md 2.3). Pure. The five fields, F6 (`sky`) dropped, never a green field:
// `mint` and `lime` are U1's deprecated aliases and must never be resolved here.
import type { SlideKey } from "@/lib/content/types";

export type DeckField = "night" | "ultraviolet" | "sun" | "coral" | "pink";

/** Palette order is the order a conflicting slide walks through to find its next field. */
export const DECK_PALETTE: readonly DeckField[] = ["night", "ultraviolet", "sun", "coral", "pink"];

/** The field each screen prefers (wave-c.md 2.2). */
export const PREFERRED_DECK_FIELD: Readonly<Record<SlideKey, DeckField>> = {
  intro: "ultraviolet",
  quiz: "pink",
  totals: "sun",
  day1: "night",
  busiest: "night",
  rhythm: "pink",
  top5: "coral",
  held: "coral",
  nfts: "night",
  ticker: "ultraviolet",
  fees: "ultraviolet",
  narr: "pink",
  solyear: "sun",
  when: "night",
  solmoments: "night",
  trades: "coral",
  longhold: "pink",
  graveyard: "night",
  doa: "night",
  survivors: "night",
  "what-if": "sun",
  percentile: "pink",
  persona: "ultraviolet",
  card: "sun",
  utility: "night",
};

/**
 * One field per slide, in deck order, with no two neighbors equal. A slide keeps its preference unless the previous
 * slide took it; then it walks the palette (wrapping) from its own preference to the first field that is neither the
 * previous slide's nor the next slide's preference, falling back to any field that differs from the previous one.
 */
export function assignFields(keys: readonly SlideKey[]): DeckField[] {
  const out: DeckField[] = [];
  keys.forEach((key, i) => {
    const preferred = PREFERRED_DECK_FIELD[key];
    const previous = out[i - 1];
    if (previous !== preferred) {
      out.push(preferred);
      return;
    }
    const nextKey = keys[i + 1];
    const nextPreferred = nextKey === undefined ? undefined : PREFERRED_DECK_FIELD[nextKey];
    const start = DECK_PALETTE.indexOf(preferred);
    const walk: DeckField[] = [];
    for (let step = 1; step <= DECK_PALETTE.length; step++) {
      const candidate = DECK_PALETTE[(start + step) % DECK_PALETTE.length];
      if (candidate !== undefined) walk.push(candidate);
    }
    const clean = walk.find((f) => f !== previous && f !== nextPreferred);
    const fallback = walk.find((f) => f !== previous);
    out.push(clean ?? fallback ?? preferred);
  });
  return out;
}
