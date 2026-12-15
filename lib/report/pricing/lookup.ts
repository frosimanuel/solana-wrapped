import { LOOKBACK_DAYS, OPENING_MAX_FORWARD_DAYS, SOL_LOOKBACK_DAYS, WSOL_MINT, YEAR_START_DAY } from "./constants";
import { addDays } from "./dates";
import type { Candle, DailySeries, OpeningPrice, PriceLookup, UnpricedReason } from "./types";

function isUsablePrice(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function unpriced(reason: UnpricedReason): PriceLookup {
  return { kind: "unpriced", reason };
}

/** Candle close in USD. SOL-denominated candles use the SOL price of the candle's own day. Null when unconvertible. */
export function candleUsd(series: DailySeries, candle: Candle, sol: DailySeries | null): number | null {
  if (!isUsablePrice(candle.close)) return null;
  if (series.denomination === "usd") return candle.close;
  if (series.denomination === "unresolved") return null;
  if (sol === null) return null;
  const solPrice = solUsd(sol, candle.day);
  if (solPrice.kind === "unpriced") return null;
  return candle.close * solPrice.usd;
}

/** Spec 3.2. Exact day, else the nearest previous candle within the lookback; never forward, never 0. */
export function closeUsd(series: DailySeries | null | undefined, day: string, sol: DailySeries | null): PriceLookup {
  if (series === null || series === undefined) return unpriced("no-series");
  if (series.denomination === "unresolved") return unpriced("denomination-unresolved");
  const lookback = series.mint === WSOL_MINT ? SOL_LOOKBACK_DAYS : LOOKBACK_DAYS;
  let sawNonPositive = false;
  let sawConversionGap = false;
  for (let age = 0; age <= lookback; age += 1) {
    const candleDay = addDays(day, -age);
    const candle = series.candles.get(candleDay);
    if (candle === undefined) continue;
    if (!isUsablePrice(candle.close)) {
      sawNonPositive = true;
      continue;
    }
    const usd = candleUsd(series, candle, sol);
    if (usd === null) {
      sawConversionGap = true;
      continue;
    }
    if (age === 0) return { kind: "exact", usd, day: candleDay };
    return { kind: "carried", usd, day: candleDay, ageDays: age };
  }
  if (series.denomination === "sol" && sol === null) return unpriced("no-series");
  if (sawConversionGap) return unpriced("no-candle-in-lookback");
  if (sawNonPositive) return unpriced("non-positive");
  return unpriced("no-candle-in-lookback");
}

/** SOL/USD for a day (3-day lookback because the SOL series is dense). */
export function solUsd(sol: DailySeries | null, day: string): PriceLookup {
  if (sol === null) return unpriced("no-series");
  return closeUsd(sol, day, null);
}

/**
 * Spec 4.1. Jan 1 2026 close, else the first candle after it within 30 days (flagged with substituteDay). `startDay` is the
 * first day of the window read: January 1, or the day a cut that kept the newest transactions reaches back to.
 */
export function openingPrice(series: DailySeries | null | undefined, sol: DailySeries | null, startDay: string = YEAR_START_DAY): OpeningPrice {
  if (series === null || series === undefined) return { kind: "unpriced", reason: "no-series" };
  if (series.denomination === "unresolved") return { kind: "unpriced", reason: "denomination-unresolved" };
  for (let ahead = 0; ahead <= OPENING_MAX_FORWARD_DAYS; ahead += 1) {
    const day = addDays(startDay, ahead);
    const candle = series.candles.get(day);
    if (candle === undefined) continue;
    const usd = candleUsd(series, candle, sol);
    if (usd === null) continue;
    if (ahead === 0) return { kind: "exact", usd, day };
    return { kind: "substitute", usd, day, substituteDay: day };
  }
  return { kind: "unpriced", reason: "no-candle-in-lookback" };
}
