import { SOL_YEAR_START } from "@/lib/report/consistency";
import type { WalletEvent } from "@/lib/events/types";
import { NON_TOKEN_MINTS } from "@/lib/report/graveyard/constants";
import { dayOfUnix, diffDays } from "@/lib/report/pricing/dates";
import type { DailySeries, Ledger, Mint } from "@/lib/report/pricing/types";
import type { Totals } from "@/lib/report/totals/types";

// Wave C facts that need the event list or the ledger. Pure: no I/O. Mints stay mints here; assemble.ts turns them into
// token refs. Everything is "absent" (undefined) rather than zero when the wallet is too thin to say it honestly.

/** A sell-side win rate on fewer sells than this reads as noise (S1 Z18). */
export const MIN_SELLS_FOR_WIN_RATE = 5;
/** A median hold over fewer round trips than this is not a median (S1 Z37). */
export const MIN_TRIPS_FOR_MEDIAN = 5;
/** Daily SOL points are downsampled to one per week. */
export const SOL_POINT_STEP_DAYS = 7;

export interface WaveFacts {
  readonly firstSwap?: { readonly date: string; readonly mint: Mint };
  readonly lastSwap?: { readonly date: string; readonly mint: Mint };
  readonly rhythm?: {
    readonly activeDays: readonly { readonly date: string; readonly swaps: number }[];
    readonly longestStreak?: { readonly days: number; readonly from: string; readonly to: string };
    readonly longestBreak?: { readonly days: number; readonly from: string; readonly to: string };
    readonly monthly: readonly { readonly month: string; readonly swaps: number }[];
  };
  readonly topTokens?: readonly { readonly mint: Mint; readonly swaps: number; readonly volumeUsd?: number }[];
  /** The token with the most swaps on the busiest day, when one leads outright (same count as topTokens). */
  readonly busiestDayTop?: Mint;
  readonly holds?: {
    readonly longest: { readonly mint: Mint; readonly days: number; readonly from: string; readonly to: string };
    readonly medianDays?: number;
    readonly fastest?: { readonly mint: Mint; readonly days: number; readonly multiple: number };
  };
  readonly moves?: { readonly biggestBuy?: { readonly mint: Mint; readonly usd: number }; readonly biggestSale?: { readonly mint: Mint; readonly usd: number } };
  readonly sellStats?: { readonly sells: number; readonly winRate?: number; readonly missedTotalUsd?: number; readonly savedTotalUsd?: number };
  readonly pumpShare?: { readonly labeled: number; readonly pumpfun: number };
  /** Daily SOL/USD closes [date, usd], oldest first. Assemble cuts them to the window end, then computes solYear. */
  readonly solDaily?: readonly (readonly [string, number])[];
}

export interface WaveInput {
  readonly events: readonly WalletEvent[];
  readonly ledger: Ledger;
  readonly totals: Totals;
  readonly sol: DailySeries | null;
  readonly missedTotalUsd: number;
  readonly savedTotalUsd: number;
}

function isoDay(unix: number): string {
  return dayOfUnix(unix);
}

/** The token a swap is "about": what you received, unless that was SOL or a stablecoin, then what you gave. */
function aboutMint(tokenIn: string | null, tokenOut: string | null): Mint | null {
  if (tokenOut !== null && !NON_TOKEN_MINTS.has(tokenOut)) return tokenOut;
  if (tokenIn !== null && !NON_TOKEN_MINTS.has(tokenIn)) return tokenIn;
  return null;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] as number;
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

function sumBySignature(rows: readonly { readonly signature: string; readonly mint: Mint; readonly usd: number }[]): { mint: Mint; usd: number } | undefined {
  const perTx = new Map<string, { mint: Mint; usd: number }>();
  for (const r of rows) {
    const cur = perTx.get(r.signature);
    perTx.set(r.signature, { mint: cur?.mint ?? r.mint, usd: (cur?.usd ?? 0) + r.usd });
  }
  let best: { mint: Mint; usd: number } | undefined;
  for (const v of perTx.values()) if (v.usd > 0 && (best === undefined || v.usd > best.usd)) best = v;
  return best;
}

export function computeWaveFacts(input: WaveInput): WaveFacts {
  const { events, ledger, totals } = input;
  const swaps = events.filter((e) => e.kind === "swap" && !e.failed && !e.circular);
  const out: { -readonly [K in keyof WaveFacts]: WaveFacts[K] } = {};

  // firstSwap and lastSwap: swaps only, never a transfer or an airdrop (S1 Z1, Z30).
  const first = totals.firstTrade;
  const last = totals.lastTrade;
  const firstMint = first === null ? null : aboutMint(first.tokenIn, first.tokenOut);
  const lastMint = last === null ? null : aboutMint(last.tokenIn, last.tokenOut);
  if (first !== null && firstMint !== null) out.firstSwap = { date: isoDay(first.timestamp), mint: firstMint };
  if (last !== null && lastMint !== null) out.lastSwap = { date: isoDay(last.timestamp), mint: lastMint };

  // rhythm
  if (swaps.length > 0) {
    const perDay = new Map<string, number>();
    const perMonth = new Map<string, number>();
    for (const s of swaps) {
      const d = isoDay(s.blockTime);
      perDay.set(d, (perDay.get(d) ?? 0) + 1);
      perMonth.set(d.slice(0, 7), (perMonth.get(d.slice(0, 7)) ?? 0) + 1);
    }
    const streak = totals.streaks?.longestStreak;
    const gap = totals.streaks?.longestBreak;
    out.rhythm = {
      activeDays: [...perDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, 366).map(([date, n]) => ({ date, swaps: n })),
      longestStreak: streak !== undefined && streak.days > 0 && streak.from !== null && streak.to !== null ? { days: streak.days, from: streak.from, to: streak.to } : undefined,
      longestBreak: gap !== undefined && gap.days > 0 && gap.from !== null && gap.to !== null ? { days: gap.days, from: gap.from, to: gap.to } : undefined,
      monthly: [...perMonth.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([month, n]) => ({ month, swaps: n })),
    };
  }

  // topTokens: ranked by swap count, volume only when the token was priced (tradedUsd above zero).
  const counts = new Map<Mint, number>();
  for (const s of swaps) {
    if (s.kind !== "swap") continue;
    const m = aboutMint(s.tokenIn?.mint ?? null, s.tokenOut?.mint ?? null);
    if (m !== null) counts.set(m, (counts.get(m) ?? 0) + 1);
  }
  if (counts.size > 0) {
    out.topTokens = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .slice(0, 5)
      .map(([mint, n]) => {
        const traded = ledger.perToken.get(mint)?.tradedUsd ?? 0;
        return traded > 0 ? { mint, swaps: n, volumeUsd: traded } : { mint, swaps: n };
      });
  }

  // busiestDayTop: the busiest day's own leader by swap count, never the year's (lib/report/consistency.ts rule 1).
  const busiestDate = totals.busiestDay?.date;
  if (busiestDate !== undefined) {
    const dayCounts = new Map<Mint, number>();
    for (const s of swaps) {
      if (s.kind !== "swap" || isoDay(s.blockTime) !== busiestDate) continue;
      const m = aboutMint(s.tokenIn?.mint ?? null, s.tokenOut?.mint ?? null);
      if (m !== null) dayCounts.set(m, (dayCounts.get(m) ?? 0) + 1);
    }
    const ranked = [...dayCounts.entries()].sort((a, b) => b[1] - a[1]);
    const lead = ranked[0];
    const isOutright = lead !== undefined && (ranked[1] === undefined || ranked[1][1] < lead[1]);
    if (isOutright) out.busiestDayTop = lead[0];
  }

  // holds: first buy to last sell per token (moving-average basis: a token bought twice has no single hold, S1 Z10).
  const trips: { mint: Mint; days: number; from: string; to: string }[] = [];
  for (const [mint] of ledger.perToken) {
    const buys = ledger.buys.filter((b) => b.mint === mint).map((b) => b.blockTime);
    const sells = ledger.sells.filter((s) => s.mint === mint).map((s) => s.blockTime);
    if (buys.length === 0 || sells.length === 0) continue;
    const from = isoDay(Math.min(...buys));
    const to = isoDay(Math.max(...sells));
    if (to < from) continue;
    trips.push({ mint, days: diffDays(from, to), from, to });
  }
  if (trips.length > 0) {
    const longest = [...trips].sort((a, b) => b.days - a.days || (a.from < b.from ? -1 : 1) || (a.mint < b.mint ? -1 : 1))[0] as (typeof trips)[number];
    const byMint = new Map<Mint, { proceeds: number; basis: number }>();
    for (const r of ledger.realizations) {
      const cur = byMint.get(r.mint) ?? { proceeds: 0, basis: 0 };
      byMint.set(r.mint, { proceeds: cur.proceeds + r.proceedsUsd, basis: cur.basis + r.basisUsd });
    }
    let fastest: { mint: Mint; days: number; multiple: number } | undefined;
    for (const t of trips) {
      const agg = byMint.get(t.mint);
      const isWin = agg !== undefined && agg.basis > 0 && agg.proceeds > agg.basis;
      if (!isWin) continue;
      if (fastest === undefined || t.days < fastest.days) fastest = { mint: t.mint, days: t.days, multiple: agg.proceeds / agg.basis };
    }
    out.holds = {
      longest: { mint: longest.mint, days: longest.days, from: longest.from, to: longest.to },
      medianDays: trips.length >= MIN_TRIPS_FOR_MEDIAN ? median(trips.map((t) => t.days)) : undefined,
      fastest,
    };
  }

  // moves: per transaction, not per hop.
  const biggestBuy = sumBySignature(ledger.buys.map((b) => ({ signature: b.signature, mint: b.mint, usd: b.costUsd })));
  const biggestSale = sumBySignature(ledger.sells.map((s) => ({ signature: s.signature, mint: s.mint, usd: s.proceedsUsd })));
  if (biggestBuy !== undefined || biggestSale !== undefined) out.moves = { biggestBuy, biggestSale };

  // sellStats: "of the tokens we could price".
  const sellSignatures = new Set(ledger.sells.map((s) => s.signature));
  if (sellSignatures.size > 0) {
    const perSell = new Map<string, number>();
    for (const r of ledger.realizations) perSell.set(r.signature, (perSell.get(r.signature) ?? 0) + r.pnlUsd);
    const withBasis = [...perSell.values()];
    const hasEnough = withBasis.length >= MIN_SELLS_FOR_WIN_RATE;
    out.sellStats = {
      sells: sellSignatures.size,
      winRate: hasEnough ? withBasis.filter((p) => p > 0).length / withBasis.length : undefined,
      missedTotalUsd: input.missedTotalUsd > 0 ? input.missedTotalUsd : undefined,
      savedTotalUsd: input.savedTotalUsd > 0 ? input.savedTotalUsd : undefined,
    };
  }

  // pumpShare: the denominator is the swaps whose protocol label we have.
  let labeled = 0;
  let pumpfun = 0;
  for (const e of swaps) {
    if (e.kind !== "swap" || e.protocol === null) continue;
    labeled += 1;
    if (e.protocol === "pump_fun" || e.protocol === "pump_fun_amm") pumpfun += 1;
  }
  if (labeled > 0) out.pumpShare = { labeled, pumpfun };

  if (input.sol !== null && input.sol.candles.size > 0) {
    out.solDaily = [...input.sol.candles.values()].sort((a, b) => (a.day < b.day ? -1 : 1)).map((c) => [c.day, c.close] as const);
  }
  return out;
}

export interface SolYear {
  readonly first: { readonly date: string; readonly usd: number };
  readonly last: { readonly date: string; readonly usd: number };
  readonly high: { readonly date: string; readonly usd: number };
  readonly low: { readonly date: string; readonly usd: number };
  readonly worstDay: { readonly date: string; readonly pct: number };
  readonly points: readonly (readonly [string, number])[];
  readonly windowEnd: string;
}

/**
 * SOL's daily path from the first daily point to the wallet's window end (never the bake-time price). High, low and
 * worst day come from the daily series BEFORE the weekly downsample, so they are daily values (the intraday extreme is
 * higher). Needs at least two daily points; otherwise there is nothing to draw and the field is absent.
 */
export function computeSolYear(daily: readonly (readonly [string, number])[] | undefined, windowEnd: string): SolYear | undefined {
  if (daily === undefined) return undefined;
  // The pricing lookback reaches into late December; SOL's year starts on January 1 (consistency rule 3).
  const inWindow = daily.filter(([d, usd]) => d >= SOL_YEAR_START && d <= windowEnd && usd > 0);
  if (inWindow.length < 2) return undefined;
  const first = inWindow[0] as readonly [string, number];
  const last = inWindow[inWindow.length - 1] as readonly [string, number];
  let high = first;
  let low = first;
  let worst: { date: string; pct: number } | undefined;
  for (let i = 0; i < inWindow.length; i++) {
    const cur = inWindow[i] as readonly [string, number];
    if (cur[1] > high[1]) high = cur;
    if (cur[1] < low[1]) low = cur;
    const prev = inWindow[i - 1];
    const isNextDay = prev !== undefined && diffDays(prev[0], cur[0]) === 1;
    if (!isNextDay || prev === undefined) continue;
    const pct = ((cur[1] - prev[1]) / prev[1]) * 100;
    if (worst === undefined || pct < worst.pct) worst = { date: cur[0], pct };
  }
  if (worst === undefined) return undefined;
  const points: [string, number][] = [];
  for (let i = 0; i < inWindow.length; i += SOL_POINT_STEP_DAYS) points.push(inWindow[i] as [string, number]);
  if (points[points.length - 1]?.[0] !== last[0]) points.push(last as [string, number]);
  const capped = points.length > 60 ? points.filter((_, i) => i % Math.ceil(points.length / 59) === 0 || i === points.length - 1) : points;
  return {
    first: { date: first[0], usd: first[1] },
    last: { date: last[0], usd: last[1] },
    high: { date: high[0], usd: high[1] },
    low: { date: low[0], usd: low[1] },
    worstDay: worst,
    points: capped,
    windowEnd,
  };
}
