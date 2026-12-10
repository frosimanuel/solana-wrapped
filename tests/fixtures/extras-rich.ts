// SYNTHETIC. Every number, date and token below is invented for tests: it is NOT wallet data and the product never
// imports this file. One variant per deck shape (docs/plans/wave-c.md 2.1) so screen and deck lanes can build before
// the Wave C bake lands. Each variant is parsed through the real schema, so a schema change fails here first.
import { reportExtrasSchema, type ReportExtras } from "@/lib/report/extras-schema";

// WIF carries its real mint (lib/content/canonical-mints.ts): a WIF on any other mint is a copycat and shows a mint suffix (R4-08).
const WIF = { symbol: "WIF", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" };
// The real BONK mint (lib/content/canonical-mints.ts): a made-up one now reads as a copycat (R4-08).
const BONK = { symbol: "BONK", mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" };
const PEPE = { symbol: "PEPE", mint: "SyntheticMintPEPE111111111111111111111111111" };
const MOON = { symbol: "MOON", mint: "SyntheticMintMOON111111111111111111111111111" };
const DEAD = { symbol: "RUGZ", mint: "SyntheticMintRUGZ111111111111111111111111111" };

function days(from: string, n: number, swaps: number): { date: string; swaps: number }[] {
  const out: { date: string; swaps: number }[] = [];
  const start = Date.parse(`${from}T00:00:00Z`);
  for (let i = 0; i < n; i++) out.push({ date: new Date(start + i * 86400000).toISOString().slice(0, 10), swaps });
  return out;
}

const solYear = {
  first: { date: "2026-01-01", usd: 120 },
  last: { date: "2026-11-30", usd: 80 },
  high: { date: "2026-01-20", usd: 150 },
  low: { date: "2026-06-10", usd: 60 },
  worstDay: { date: "2026-02-06", pct: -15 },
  points: [
    ["2026-01-01", 120],
    ["2026-04-01", 100],
    ["2026-06-10", 60],
    ["2026-09-01", 90],
    ["2026-11-30", 80],
  ] as [string, number][],
  windowEnd: "2026-11-30",
};

const tokenFacts = [
  { mint: WIF.mint, categories: ["Animal", "Meme"], holders: 40000, graduatedAt: "2026-03-01" },
  { mint: BONK.mint, categories: ["Meme"], holders: 90000 },
  { mint: PEPE.mint, categories: [] },
];

const baseCoverage = { sharingOff: false, windowStart: "2026-01-04" };

/** Heavy trader: 300+ swaps, many active days, everything present. */
const heavy = {
  totals: { tokenCount: 40, volumeUsd: 120000, activeDays: 90, topToken: WIF },
  busiest: { date: "2026-03-12", swaps: 41, volumeUsd: 9000, busiestHourUtc: 14, topToken: WIF },
  win: { token: WIF, boughtAt: "2026-02-01", soldAt: "2026-02-20", holdDays: 19, profitUsd: 4000, multiple: 6, realized: true },
  loss: { token: DEAD, boughtAt: "2026-04-01", soldAt: "2026-04-03", holdDays: 2, lossUsd: 900, realized: true },
  firstSwap: { date: "2026-01-04", token: BONK },
  lastSwap: { date: "2026-11-28", token: WIF },
  rhythm: {
    activeDays: days("2026-03-01", 30, 3),
    longestStreak: { days: 30, from: "2026-03-01", to: "2026-03-30" },
    longestBreak: { days: 40, from: "2026-05-01", to: "2026-06-09" },
    monthly: [{ month: "2026-03", swaps: 90 }, { month: "2026-07", swaps: 60 }],
  },
  topTokens: [
    { token: WIF, swaps: 80, volumeUsd: 30000 },
    { token: BONK, swaps: 60, volumeUsd: 20000 },
    { token: PEPE, swaps: 40 },
    { token: MOON, swaps: 20 },
    { token: DEAD, swaps: 10 },
  ],
  holds: { longest: { token: BONK, days: 120, from: "2026-01-04", to: "2026-05-04" }, medianDays: 6, fastest: { token: WIF, days: 0, multiple: 3.5 } },
  moves: { biggestBuy: { token: WIF, usd: 5000 }, biggestSale: { token: WIF, usd: 8000 } },
  sellStats: { sells: 120, winRate: 0.45, missedTotalUsd: 9000, savedTotalUsd: 1200 },
  pumpShare: { labeled: 300, pumpfun: 210 },
  solYear,
  tokenFacts,
  holdings: { totalValueUsd: 1500, count: 12, top: [{ token: WIF, valueUsd: 800 }, { token: BONK, valueUsd: 300 }], truncated: false },
  counterfactuals: [{ kind: "missed", token: PEPE, soldAt: "2026-05-01", peakAt: "2026-05-10", daysBetween: 9, multiple: 4, missedUsd: 700, priced: true }],
  graveyardDetails: [{ mint: DEAD.mint, firstTradedAt: "2026-04-01", livedDays: 10 }],
  fees: { usd: 40, sol: 0.4, failedCount: 14, tipsUsd: 0 },
  airdrops: { count: 5, valueUsd: 30 },
  solStory: { solFromUsd: 120, solToUsd: 80, yourResultUsd: 3000, holdSolResultUsd: -2000 },
  pnlTotalUsd: 3000,
  pnlUnrealizedShare: 0.1,
  coverage: baseCoverage,
};

/** Degen: tens of swaps, a few tokens, one win and one loss. */
const degen = {
  ...heavy,
  totals: { tokenCount: 9, volumeUsd: 6000, activeDays: 6, topToken: BONK },
  busiest: { date: "2026-10-06", swaps: 12, volumeUsd: 2000, busiestHourUtc: 3, topToken: BONK },
  firstSwap: { date: "2026-10-06", token: BONK },
  lastSwap: { date: "2026-10-20", token: MOON },
  rhythm: { activeDays: days("2026-10-06", 3, 5), longestStreak: { days: 3, from: "2026-10-06", to: "2026-10-08" }, longestBreak: { days: 9, from: "2026-10-09", to: "2026-10-17" }, monthly: [{ month: "2026-10", swaps: 15 }] },
  topTokens: [{ token: BONK, swaps: 8 }, { token: MOON, swaps: 4 }, { token: PEPE, swaps: 3 }],
  sellStats: { sells: 9, winRate: 0.5 },
  pumpShare: { labeled: 20, pumpfun: 14 },
  holdings: undefined,
  holds: { longest: { token: BONK, days: 9, from: "2026-10-06", to: "2026-10-15" } },
  moves: { biggestBuy: { token: BONK, usd: 600 }, biggestSale: { token: BONK, usd: 900 } },
  coverage: { ...baseCoverage, windowStart: "2026-10-06" },
};

/** Graveyard-heavy: most tokens died. */
const graveyardHeavy = {
  ...degen,
  totals: { tokenCount: 6, volumeUsd: 700, activeDays: 3, topToken: DEAD },
  topTokens: [{ token: DEAD, swaps: 5 }, { token: MOON, swaps: 3 }, { token: PEPE, swaps: 2 }],
  graveyardDetails: [
    { mint: DEAD.mint, firstTradedAt: "2026-09-01", livedDays: 12 },
    { mint: MOON.mint, firstTradedAt: "2026-09-02", livedDays: 3 },
    { mint: PEPE.mint, firstTradedAt: "2026-09-02", livedDays: 0 },
  ],
  win: undefined,
  pnlTotalUsd: -240,
  pnlUnrealizedShare: 0.1,
  coverage: { ...baseCoverage, windowStart: "2026-09-01" },
};

/** Holder: mostly unrealized, no realized win, balances present. */
const holder = {
  totals: { tokenCount: 4, volumeUsd: 1800, activeDays: 4, topToken: WIF },
  firstSwap: { date: "2026-02-10", token: WIF },
  lastSwap: { date: "2026-02-14", token: BONK },
  rhythm: { activeDays: days("2026-02-10", 4, 2), longestStreak: { days: 4, from: "2026-02-10", to: "2026-02-13" }, monthly: [{ month: "2026-02", swaps: 8 }] },
  topTokens: [{ token: WIF, swaps: 4 }, { token: BONK, swaps: 3 }, { token: PEPE, swaps: 1 }],
  holds: { longest: { token: WIF, days: 4, from: "2026-02-10", to: "2026-02-14" } },
  moves: { biggestBuy: { token: WIF, usd: 700 } },
  solYear,
  holdings: { totalValueUsd: 2100, count: 4, top: [{ token: WIF, valueUsd: 1500 }, { token: BONK, valueUsd: 600 }], truncated: false },
  pnlTotalUsd: 300,
  pnlUnrealizedShare: 0.8,
  coverage: { ...baseCoverage, windowStart: "2026-02-10" },
};

/** Thin: one swap. Only the fields a one-swap wallet can honestly carry. */
const thin = {
  totals: { tokenCount: 1, volumeUsd: 50, activeDays: 1, topToken: BONK },
  firstSwap: { date: "2026-08-15", token: BONK },
  lastSwap: { date: "2026-08-15", token: BONK },
  rhythm: { activeDays: [{ date: "2026-08-15", swaps: 1 }], monthly: [{ month: "2026-08", swaps: 1 }] },
  solYear: { ...solYear, first: { date: "2026-08-15", usd: 95 }, windowEnd: "2026-11-30" },
  holdings: { totalValueUsd: 60, count: 2, top: [{ token: BONK, valueUsd: 55 }], truncated: false },
  fees: { usd: 0.1, sol: 0.001, failedCount: 0, tipsUsd: 0 },
  coverage: { ...baseCoverage, windowStart: "2026-08-15" },
};

export type RichShape = "heavy" | "degen" | "graveyard-heavy" | "holder" | "thin";

export const extrasRich: Readonly<Record<RichShape, ReportExtras>> = {
  heavy: reportExtrasSchema.parse(heavy),
  degen: reportExtrasSchema.parse(degen),
  "graveyard-heavy": reportExtrasSchema.parse(graveyardHeavy),
  holder: reportExtrasSchema.parse(holder),
  thin: reportExtrasSchema.parse(thin),
};
