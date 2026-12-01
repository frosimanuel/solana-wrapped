import type { SlideMetrics } from "@/lib/slides/metrics";

export type Tone = "roast" | "warm" | "neutral";

export const SLIDE_KEYS = [
  "intro",
  "totals",
  "busiest-day",
  "biggest-win",
  "biggest-loss",
  "counterfactual",
  "graveyard",
  "percentile",
  "airdrops-and-fees",
  "sol-story",
  "closing-card",
  "share-card",
] as const;
export type SlideKey = (typeof SLIDE_KEYS)[number];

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
  readonly slideFields?: Readonly<Partial<Record<SlideKey | "pnl", PunchlineFields>>>;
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
