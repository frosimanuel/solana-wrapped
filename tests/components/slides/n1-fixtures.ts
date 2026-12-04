import type { BusiestSlide, Day1Slide, Hero, LongHoldSlide, RhythmSlide } from "@/lib/slides/view-model";

const common = {
  headline: "h",
  subline: "s",
  source: "src",
  provenance: { entries: [] } as unknown as Day1Slide["provenance"],
  punchlines: [],
  emptyText: null,
  thin: false,
};

function hero(text: string, tag: string, unit?: string, countTo: number | null = null): Hero {
  const base = { text, chars: text.length, countTo, format: { kind: "fixed" } as const, tag };
  return unit === undefined ? base : { ...base, unit };
}

export const day1View: Day1Slide = {
  ...common,
  key: "day1",
  label: "Day one",
  setup: "It started on...",
  hero: hero("OCT 6", "your first trade"),
  data: { dateLabel: "October 6", token: { symbol: "BONK", mint: "Mint1" }, sentence: "Your first trade of the year was BONK.", windowStartsLate: false },
};

export const busiestView: BusiestSlide = {
  ...common,
  key: "busiest",
  label: "Busiest day",
  setup: "The busiest day.",
  hero: hero("94", "trades in one day", undefined, 94),
  data: { dateLabel: "March 3", swaps: 94, hourLabel: "05:00 UTC", token: { symbol: "WIF", mint: "Mint2" }, sentence: "March 3: 94 trades, at its peak around 05:00 UTC." },
};

export const longHoldView: LongHoldSlide = {
  ...common,
  key: "longhold",
  label: "Longest hold",
  setup: "You held on.",
  hero: hero("41 DAYS", "longest hold"),
  data: {
    token: { symbol: "JUP", mint: "Mint3" },
    days: 41,
    from: "2026-02-01",
    to: "2026-03-14",
    medianDays: 3,
    sentence: "You held JUP for 41 days, from February 1 to March 14.",
  },
};

export const RHYTHM_DAYS = [
  { date: "2026-01-02", swaps: 4 },
  { date: "2026-01-03", swaps: 1 },
  { date: "2026-01-10", swaps: 7 },
  { date: "2026-02-01", swaps: 2 },
  { date: "2026-03-30", swaps: 9 },
] as const;

export type RhythmFixtureData = NonNullable<RhythmSlide["data"]> & {
  readonly days: readonly { readonly date: string; readonly swaps: number }[];
  readonly windowStart: string;
  readonly windowEnd: string;
};

export const rhythmData: RhythmFixtureData = {
  activeDays: RHYTHM_DAYS.length,
  streak: { days: 2, from: "January 2", to: "January 3" },
  longestBreak: { days: 56, from: "February 2", to: "March 29" },
  months: [],
  busiestMonth: null,
  sentence: "5 active days.",
  days: RHYTHM_DAYS,
  windowStart: "2026-01-01",
  windowEnd: "2026-03-31",
};

export const rhythmView: RhythmSlide = {
  ...common,
  key: "rhythm",
  label: "Your rhythm",
  setup: "Here is when you showed up.",
  hero: hero("5", "active days", undefined, 5),
  data: rhythmData,
};
