import type { SlideMetrics } from "@/lib/slides/metrics";

export type Tone = "roast" | "warm" | "neutral";

/**
 * Every screen the deck can show, in master order (docs/plans/wave-c.md 2.2). A deck is a subset of this list, chosen by
 * `lib/slides/deck-shape.ts`. `narr` and `when` are Phase 5: they exist as keys and always skip until their builders land.
 */
export const SLIDE_KEYS = [
  "intro",
  "quiz",
  "totals",
  "day1",
  "busiest",
  "rhythm",
  "top5",
  "held",
  "nfts",
  "ticker",
  "fees",
  "narr",
  "solyear",
  "when",
  "solmoments",
  "trades",
  "longhold",
  "graveyard",
  "doa",
  "survivors",
  "what-if",
  "percentile",
  "persona",
  "card",
  "utility",
] as const;
export type SlideKey = (typeof SLIDE_KEYS)[number];

/**
 * Which per-scope field set fills a template. A scope is a slide key, or one of the content groups that merged into a
 * slide (the best and toughest trade share the "trades" slide but keep their own `{token}`).
 */
export type FieldScope = SlideKey | "pnl" | "biggest-win" | "biggest-loss" | "busiest-day" | "airdrops-and-fees" | "sol-story";

export interface Template {
  readonly id: string;
  /** Section heading in punchlines.md (totals, pnl, biggest-win, ...). */
  readonly pool: string;
  /** Condition over SlideMetrics, e.g. `win.usd >= 50 && win.holdDays <= 1`. */
  readonly when: string;
  readonly text: string;
  readonly priority: 1 | 2 | 3;
  readonly tone: Tone;
}

export interface Fallback {
  readonly id: string;
  readonly pool: string;
  readonly text: string;
}

export interface Catalog {
  readonly templates: readonly Template[];
  readonly fallbacks: readonly Fallback[];
}

/** Raw values per placeholder. Formatting is the engine's job (docs/content/punchlines.md, "Placeholders and formats"). */
export type PunchlineFields = Readonly<Partial<Record<string, number | string>>>;

export interface PunchlineContext {
  readonly address: string;
  /** "2026" or "2026 so far". */
  readonly period: string;
  readonly metrics: SlideMetrics;
  readonly fields: PunchlineFields;
  /** Per-slide overrides, for example `{token}` is a different token on the win and loss slides. */
  readonly slideFields?: Readonly<Partial<Record<FieldScope, PunchlineFields>>>;
}

export interface SelectedPunchline {
  readonly id: string;
  readonly text: string;
  readonly tone: Tone;
  readonly priority: number;
  readonly isFallback: boolean;
  readonly pool: string;
}

export type DeckPunchlines = Partial<Record<SlideKey, readonly SelectedPunchline[]>>;
