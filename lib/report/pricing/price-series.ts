import { DENOM_TOLERANCE, WSOL_MINT } from "./constants";
import { dayOfUnix } from "./dates";
import { solUsd } from "./lookup";
import type { Candle, DailySeries, Denomination, Mint } from "./types";

export interface RawCandleLike {
  readonly timestamp: number;
  readonly close: number;
  readonly volumeUsd: number;
}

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

/**
 * Spec 3.3. Run once per onchain series at load time. `meta.quote` is deliberately not an input.
 * Never defaults to usd: no reference, no SOL price (when needed) or a mismatch is 'unresolved'.
 */
export function resolveDenomination(
  candles: readonly RawCandleLike[],
  reference: ReferencePrice | null,
  sol: DailySeries | null,
): Denomination {
  if (reference === null || !(reference.usd > 0)) return "unresolved";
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
  };
  readonly reference: ReferencePrice | null;
  readonly sol: DailySeries | null;
}

export function buildOnchainSeries(input: OnchainSeriesInput): DailySeries {
  const candles = new Map<string, Candle>();
  for (const c of mergeCandlePages([input.history.candles])) {
    const day = dayOfUnix(c.timestamp);
    candles.set(day, { day, close: c.close, volumeUsd: c.volumeUsd });
  }
  return {
    mint: input.mint,
    denomination: resolveDenomination(input.history.candles, input.reference, input.sol),
    candles,
    origin: "onchain/ohlcv/day",
    endpoint: input.history.endpoint,
    coingeckoCoinId: input.history.coingeckoCoinId,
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
