import { DENOM_TOLERANCE, WSOL_MINT } from "./constants";
import { dayOfUnix, diffDays } from "./dates";
import { solUsd } from "./lookup";
import type { Candle, DailySeries, Denomination, Mint, PoolFill } from "./types";

export interface RawCandleLike {
  readonly timestamp: number;
  readonly close: number;
  readonly volumeUsd: number;
  /** Day range, when the provider gives it; used only to check a swap-implied reference. */
  readonly high?: number;
  readonly low?: number;
}

/** USD price per token implied by one of the wallet's own swaps (spec 3.3 step 1). */
export interface SwapReferencePrice {
  readonly timestamp: number;
  readonly usd: number;
}

const SWAP_REFERENCE_MAX_DAYS = 2;

export interface ReferencePrice {
  /** A USD price for the series' latest candle day: current token_price, or a swap-implied price within 2 days. */
  readonly usd: number;
}

export interface SolPoint {
  readonly timestampMs: number;
  readonly priceUsd: number;
}

function isWithin(ratio: number): boolean {
  return Math.abs(ratio - 1) <= DENOM_TOLERANCE;
}

function matchesCandle(candle: RawCandleLike, priceUsd: number, scale: number): boolean {
  if (isWithin((candle.close * scale) / priceUsd)) return true;
  const hasRange = candle.low !== undefined && candle.high !== undefined && candle.low > 0 && candle.high > 0;
  if (!hasRange) return false;
  // A trade can land anywhere in the day, so it only has to sit inside the day's range (with the same slack).
  const low = (candle.low as number) * scale * (1 - DENOM_TOLERANCE);
  const high = (candle.high as number) * scale * (1 + DENOM_TOLERANCE);
  return priceUsd >= low && priceUsd <= high;
}

/**
 * One vote per swap reference: the candle nearest in time (within 2 days) read as usd, and read as sol. A reference
 * that fits exactly one reading votes for it; unanimity decides, anything else is unresolved.
 */
function resolveFromSwaps(candles: readonly RawCandleLike[], swaps: readonly SwapReferencePrice[], sol: DailySeries | null): Denomination {
  const votes = new Set<Denomination>();
  for (const swap of swaps) {
    if (!(swap.usd > 0)) continue;
    const swapDay = dayOfUnix(swap.timestamp);
    let nearest: RawCandleLike | undefined;
    let nearestGap = Number.POSITIVE_INFINITY;
    for (const c of candles) {
      const gap = Math.abs(c.timestamp - swap.timestamp);
      const dayGap = Math.abs(diffDays(dayOfUnix(c.timestamp), swapDay));
      if (dayGap <= SWAP_REFERENCE_MAX_DAYS && gap < nearestGap) {
        nearest = c;
        nearestGap = gap;
      }
    }
    if (nearest === undefined || !(nearest.close > 0)) continue;
    const asUsd = matchesCandle(nearest, swap.usd, 1);
    const solPrice = solUsd(sol, dayOfUnix(nearest.timestamp));
    const asSol = solPrice.kind !== "unpriced" && matchesCandle(nearest, swap.usd, solPrice.usd);
    if (asUsd && !asSol) votes.add("usd");
    if (asSol && !asUsd) votes.add("sol");
  }
  if (votes.size !== 1) return "unresolved";
  return [...votes][0] as Denomination;
}

/**
 * Spec 3.3. Run once per onchain series at load time. `meta.quote` is deliberately not an input.
 * Never defaults to usd: no reference, no SOL price (when needed) or a mismatch is 'unresolved'.
 * Without a current price (a dead token) the wallet's own swaps are the reference (step 1, second branch).
 */
export function resolveDenomination(
  candles: readonly RawCandleLike[],
  reference: ReferencePrice | null,
  sol: DailySeries | null,
  swapReferences: readonly SwapReferencePrice[] = [],
): Denomination {
  if (reference === null || !(reference.usd > 0)) return resolveFromSwaps(candles, swapReferences, sol);
  let latest: RawCandleLike | undefined;
  for (const c of candles) {
    if (latest === undefined || c.timestamp > latest.timestamp) latest = c;
  }
  if (latest === undefined || !(latest.close > 0)) return "unresolved";
  const ratio = latest.close / reference.usd;
  if (isWithin(ratio)) return "usd";
  const solPrice = solUsd(sol, dayOfUnix(latest.timestamp));
  if (solPrice.kind === "unpriced") return "unresolved";
  if (isWithin(ratio * solPrice.usd)) return "sol";
  return "unresolved";
}

/** Merge pages (any order), dedupe by timestamp, oldest first. */
export function mergeCandlePages<T extends RawCandleLike>(pages: readonly (readonly T[])[]): T[] {
  const byTimestamp = new Map<number, T>();
  for (const page of pages) {
    for (const c of page) byTimestamp.set(c.timestamp, c);
  }
  return [...byTimestamp.values()].sort((a, b) => a.timestamp - b.timestamp);
}

export interface OnchainSeriesInput {
  readonly mint: Mint;
  readonly history: {
    readonly candles: readonly RawCandleLike[];
    readonly coingeckoCoinId: string | null;
    readonly endpoint: string;
    readonly poolFill?: PoolFill;
  };
  readonly reference: ReferencePrice | null;
  readonly sol: DailySeries | null;
  readonly swapReferences?: readonly SwapReferencePrice[];
}

export function buildOnchainSeries(input: OnchainSeriesInput): DailySeries {
  const candles = new Map<string, Candle>();
  for (const c of mergeCandlePages([input.history.candles])) {
    const day = dayOfUnix(c.timestamp);
    candles.set(day, { day, close: c.close, volumeUsd: c.volumeUsd });
  }
  return {
    mint: input.mint,
    denomination: resolveDenomination(input.history.candles, input.reference, input.sol, input.swapReferences ?? []),
    candles,
    origin: "onchain/ohlcv/day",
    endpoint: input.history.endpoint,
    coingeckoCoinId: input.history.coingeckoCoinId,
    ...(input.history.poolFill === undefined ? {} : { poolFill: input.history.poolFill }),
  };
}

function dailyFromPoints(points: readonly SolPoint[]): Map<string, Candle> {
  const sorted = [...points].sort((a, b) => a.timestampMs - b.timestampMs);
  const candles = new Map<string, Candle>();
  // Sub-daily responses (range under 90 days): the last point of each UTC day wins.
  for (const p of sorted) {
    const day = new Date(p.timestampMs).toISOString().slice(0, 10);
    candles.set(day, { day, close: p.priceUsd, volumeUsd: null });
  }
  return candles;
}

export function buildMarketChartSeries(input: {
  readonly mint: Mint;
  readonly coinId: string;
  readonly points: readonly SolPoint[];
}): DailySeries {
  return {
    mint: input.mint,
    denomination: "usd",
    candles: dailyFromPoints(input.points),
    origin: "coins/market_chart/range",
    endpoint: `coins/${input.coinId}/market_chart/range`,
    coingeckoCoinId: input.coinId,
  };
}

export function buildSolSeries(points: readonly SolPoint[]): DailySeries {
  return buildMarketChartSeries({ mint: WSOL_MINT, coinId: "solana", points });
}
