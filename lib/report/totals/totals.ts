import { NON_TOKEN_MINTS } from "../graveyard/constants";
import type { WalletTradeRow } from "../percentile/rows";
import type { ActivityEvent, CoingeckoTotals, DayRun, Totals } from "./types";

/** Night = 00:00 up to (not including) 05:00 UTC, matching the punchline copy "midnight and 5 am UTC". Product choice, shown in the provenance drawer. */
export const NIGHT_WINDOW_UTC = { startHour: 0, endHour: 5 } as const;
export const WINDOW_START = "2026-01-01";

function isoDay(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

function dayNumber(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`) / 86400000;
}

function numberToIso(day: number): string {
  return new Date(day * 86400000).toISOString().slice(0, 10);
}

function compareEvents(a: ActivityEvent, b: ActivityEvent): number {
  if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

function runs(sortedUniqueDays: readonly number[]): { streak: DayRun; gap: DayRun } {
  let streak: DayRun = { days: 0, from: null, to: null };
  let gap: DayRun = { days: 0, from: null, to: null };
  let runStart = 0;
  for (let i = 0; i < sortedUniqueDays.length; i += 1) {
    const isRunEnd = i === sortedUniqueDays.length - 1 || sortedUniqueDays[i + 1] !== sortedUniqueDays[i]! + 1;
    if (isRunEnd) {
      const length = i - runStart + 1;
      if (length > streak.days) {
        streak = { days: length, from: numberToIso(sortedUniqueDays[runStart]!), to: numberToIso(sortedUniqueDays[i]!) };
      }
      if (i < sortedUniqueDays.length - 1) {
        const quiet = sortedUniqueDays[i + 1]! - sortedUniqueDays[i]! - 1;
        if (quiet > gap.days) {
          gap = { days: quiet, from: numberToIso(sortedUniqueDays[i]! + 1), to: numberToIso(sortedUniqueDays[i + 1]! - 1) };
        }
      }
      runStart = i + 1;
    }
  }
  return { streak, gap };
}

function topCount(counts: ReadonlyMap<string, number>): { key: string; count: number } | null {
  let best: { key: string; count: number } | null = null;
  for (const [key, count] of counts) {
    const isBetter = best === null || count > best.count || (count === best.count && key < best.key);
    if (isBetter) best = { key, count };
  }
  return best;
}

export function computeTotals(events: readonly ActivityEvent[], options: { readonly asOf: string }): Totals {
  const window = `Window: ${WINDOW_START} to ${options.asOf} UTC.`;
  const provenance: Record<string, string> = {
    tradesCount: `Swaps found in your wallet's 2026 transactions (Helius), one per transaction. ${window}`,
    distinctTokens: `Different tokens you swapped, SOL/USDC/USDT not counted. ${window}`,
    volumeUsd: `Sum of the USD value of each swap, priced from CoinGecko daily candles. ${window}`,
    busiestDay: `UTC calendar day with the most swaps. ${window}`,
    busiestHour: `Hour of day (UTC) in which you swapped most often. ${window}`,
    longestStreak: `Most days in a row (UTC) with at least one swap. ${window}`,
    longestBreak: `Longest quiet stretch between your first and last swap. ${window}`,
    nightShare: `Share of swaps between ${pad(NIGHT_WINDOW_UTC.startHour)}:00 and ${pad(NIGHT_WINDOW_UTC.endHour)}:00 UTC. ${window}`,
    firstTrade: `Earliest swap in 2026 (UTC). ${window}`,
    lastTrade: `Latest swap in 2026 (UTC). ${window}`,
    feesSol: `SOL paid as network fees (Helius transaction data), tips shown separately. ${window}`,
    airdropsCount: `Tokens that arrived without you swapping for them. ${window}`,
  };

  const swaps = events.filter((e) => e.kind === "swap").sort(compareEvents);
  const feesSol = events.reduce((sum, e) => sum + e.feeSol, 0);
  const tipsSol = events.reduce((sum, e) => sum + e.tipSol, 0);
  const airdropsCount = events.filter((e) => e.kind === "airdrop").length;

  if (swaps.length === 0) {
    return {
      tradesCount: null,
      distinctTokens: null,
      volume: null,
      busiestDay: null,
      busiestHour: null,
      activeDays: null,
      streaks: null,
      firstTrade: null,
      lastTrade: null,
      feesSol,
      tipsSol,
      airdropsCount,
      provenance,
    };
  }

  const mints = new Set<string>();
  let usd = 0;
  let notCounted = 0;
  const perDay = new Map<string, number>();
  const perHour = new Map<string, number>();
  let night = 0;
  for (const s of swaps) {
    for (const mint of [s.tokenIn, s.tokenOut]) {
      if (mint !== null && !NON_TOKEN_MINTS.has(mint)) mints.add(mint);
    }
    if (s.usdValue === null) notCounted += 1;
    else usd += s.usdValue;
    const day = isoDay(s.timestamp);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    const hour = new Date(s.timestamp * 1000).getUTCHours();
    perHour.set(String(hour).padStart(2, "0"), (perHour.get(String(hour).padStart(2, "0")) ?? 0) + 1);
    const isNight = hour >= NIGHT_WINDOW_UTC.startHour && hour < NIGHT_WINDOW_UTC.endHour;
    if (isNight) night += 1;
  }

  const busiestDay = topCount(perDay);
  const busiestHour = topCount(perHour);
  const uniqueDays = [...perDay.keys()].map(dayNumber).sort((a, b) => a - b);
  const { streak, gap } = runs(uniqueDays);

  return {
    tradesCount: swaps.length,
    distinctTokens: mints.size,
    volume: { usd, notCounted },
    busiestDay: busiestDay === null ? null : { date: busiestDay.key, count: busiestDay.count },
    busiestHour: busiestHour === null ? null : { hour: Number(busiestHour.key), count: busiestHour.count },
    activeDays: perDay.size,
    streaks: {
      longestStreak: streak,
      longestBreak: gap,
      nightShare: night / swaps.length,
      nightWindow: NIGHT_WINDOW_UTC,
    },
    firstTrade: swaps[0] ?? null,
    lastTrade: swaps[swaps.length - 1] ?? null,
    feesSol,
    tipsSol,
    airdropsCount,
    provenance,
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * CoinGecko-side totals (the percentile basis, D-010). Multi-hop swaps arrive as one row per pool hop sharing
 * `txHash`: one trade, and its USD value is the max over its rows, never the sum.
 */
export function coingeckoTotals(rows: readonly WalletTradeRow[]): CoingeckoTotals {
  const perHash = new Map<string, number>();
  const mints = new Set<string>();
  for (const r of rows) {
    const current = perHash.get(r.txHash);
    const value = Number.isFinite(r.volumeUsd) ? r.volumeUsd : 0;
    if (current === undefined || value > current) perHash.set(r.txHash, value);
    for (const mint of [r.fromToken, r.toToken]) {
      if (!NON_TOKEN_MINTS.has(mint)) mints.add(mint);
    }
  }
  let volumeUsd = 0;
  for (const v of perHash.values()) volumeUsd += v;
  return { tradesCount: perHash.size, distinctTokens: mints.size, volumeUsd };
}
