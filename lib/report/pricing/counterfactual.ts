/*
 * Plain-English definitions (quote these; they are what the code does).
 *
 * Both are about the price AFTER YOU SOLD a token, using daily closes in the 30 days after the sale day:
 * - missed: after you sold, the token's price climbed. Its highest close in those 30 days (days with real trading
 *   volume only) was at least 1.2x your sale price and would have been worth at least $50 more on the amount you sold.
 * - dodged: after you sold, the price fell. It never closed above your sale price, and either it fell by half or more
 *   (the last close in the window is at most half your sale price) or it stopped trading (no day with at least
 *   $100 of volume in the window). "Stopped trading" includes a token that never traded again after the sale day.
 * A sale under $25 is ignored. Buys have a mirror (a token that fell 50% or more within 30 days of a buy), which is a
 * separate list and never called "dodged".
 */
import {
  CF_WINDOW_DAYS,
  COUNTERFACTUAL_TOKEN_CAP,
  DEATH_VOLUME_USD,
  MIN_MISSED_USD,
  MIN_PARTIAL_DAYS,
  MIN_RATIO,
  MIN_SELL_USD,
  MIRROR_MIN_DROP,
} from "./constants";
import { addDays, dayOfDate, dayOfUnix, diffDays } from "./dates";
import { candleUsd } from "./lookup";
import { counterfactualProvenance, deathProvenance } from "./provenance";
import type { Provenance } from "./provenance-types";
import type { BuyRecord, DailySeries, Ledger, Mint, PricingInputs, SellRecord } from "./types";

export type CounterfactualReason =
  | "below-min-sell"
  | "too-recent"
  | "no-price-history"
  | "no-window-candles"
  | "beyond-token-cap";

export interface NotQualified {
  readonly kind: "sell" | "buy";
  readonly mint: Mint;
  readonly signature: string;
  readonly reason: CounterfactualReason;
}

export type SellOutcome = "missed" | "dodged" | "neutral";

export interface SellCounterfactual {
  readonly mint: Mint;
  readonly signature: string;
  readonly blockTime: number;
  readonly day: string;
  readonly qty: number;
  readonly sellPriceUsd: number;
  readonly proceedsUsd: number;
  readonly outcome: SellOutcome;
  /** A gain exists after the sale but it is under the slide thresholds. */
  readonly minor: boolean;
  readonly partial: boolean;
  readonly windowStart: string;
  readonly windowEnd: string;
  readonly windowDays: number;
  /** Highest close among eligible window days; null when none is eligible. */
  readonly peakUsd: number | null;
  readonly peakDay: string | null;
  readonly daysToPeak: number | null;
  readonly ratio: number | null;
  readonly missedUsd: number;
  readonly savedUsd: number;
  /** Last close in the window; null when the token stopped trading before the window opened. */
  readonly lastCloseUsd: number | null;
  /** Lowest close in the window (all candles, no volume guard) and its day; null when the window is empty. */
  readonly lowUsd: number | null;
  readonly lowDay: string | null;
  /** Onchain series with no window day above the death volume floor: the token was dead by the end of the window. */
  readonly deadAtEnd: boolean;
  /** The sell was followed by no trade at all: the series ends on or before the sale day (outcome dodged, spec 6). */
  readonly stoppedTrading: boolean;
  /** Last day with volume >= DEATH_VOLUME_USD over the whole series (onchain only). */
  readonly deathDay: string | null;
  readonly provenance: Provenance;
  readonly deathProvenance: Provenance | null;
}

export interface BuyCounterfactual {
  readonly mint: Mint;
  readonly signature: string;
  readonly blockTime: number;
  readonly day: string;
  readonly qty: number;
  readonly buyPriceUsd: number;
  readonly costUsd: number;
  readonly troughUsd: number;
  readonly troughDay: string;
  readonly drop: number;
  readonly lostUsd: number;
  readonly partial: boolean;
  readonly windowStart: string;
  readonly windowEnd: string;
  readonly qualifies: boolean;
  readonly provenance: Provenance;
}

export interface Counterfactuals {
  readonly sells: readonly SellCounterfactual[];
  readonly buys: readonly BuyCounterfactual[];
  readonly notQualified: readonly NotQualified[];
  readonly headline:
    | { readonly kind: "missed"; readonly item: SellCounterfactual }
    | { readonly kind: "dodged"; readonly item: SellCounterfactual }
    | null;
}

interface WindowCandle {
  readonly day: string;
  readonly close: number;
  readonly volumeUsd: number | null;
}

interface Window {
  readonly start: string;
  readonly end: string;
  readonly partial: boolean;
  readonly candles: readonly WindowCandle[];
}

type WindowResult =
  | { readonly ok: true; readonly window: Window }
  | { readonly ok: false; readonly reason: CounterfactualReason; readonly bounds?: { readonly start: string; readonly end: string; readonly partial: boolean } };

function usableSeries(series: DailySeries | undefined): series is DailySeries {
  return series !== undefined && series.denomination !== "unresolved" && series.candles.size > 0;
}

function buildWindow(series: DailySeries | undefined, day: string, asOfDay: string, inputs: PricingInputs): WindowResult {
  if (!usableSeries(series)) return { ok: false, reason: "no-price-history" };
  const complete = addDays(day, CF_WINDOW_DAYS) < asOfDay;
  if (!complete && diffDays(day, asOfDay) < MIN_PARTIAL_DAYS) return { ok: false, reason: "too-recent" };
  const start = addDays(day, 1);
  const end = complete ? addDays(day, CF_WINDOW_DAYS) : addDays(asOfDay, -1);
  const candles: WindowCandle[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const candle = series.candles.get(d);
    if (candle === undefined) continue;
    const usd = candleUsd(series, candle, inputs.sol);
    if (usd === null) continue;
    candles.push({ day: d, close: usd, volumeUsd: candle.volumeUsd });
  }
  if (candles.length === 0) return { ok: false, reason: "no-window-candles", bounds: { start, end, partial: !complete } };
  return { ok: true, window: { start, end, partial: !complete, candles } };
}

function meetsVolumeFloor(candle: WindowCandle): boolean {
  return candle.volumeUsd !== null && candle.volumeUsd >= DEATH_VOLUME_USD;
}

function deathDayOf(series: DailySeries): string | null {
  let last: string | null = null;
  for (const [day, candle] of series.candles) {
    const hasVolume = candle.volumeUsd !== null && candle.volumeUsd >= DEATH_VOLUME_USD;
    if (hasVolume && (last === null || day > last)) last = day;
  }
  return last;
}

function evaluateSell(sell: SellRecord, series: DailySeries, window: Window): SellCounterfactual {
  const day = dayOfUnix(sell.blockTime);
  const isOnchain = series.origin === "onchain/ohlcv/day";
  const eligible = isOnchain ? window.candles.filter(meetsVolumeFloor) : window.candles;

  let peak: WindowCandle | null = null;
  for (const c of eligible) {
    if (peak === null || c.close > peak.close) peak = c;
  }
  const last = window.candles[window.candles.length - 1] as WindowCandle;
  let low: WindowCandle = last;
  for (const c of window.candles) {
    if (c.close < low.close) low = c;
  }
  const price = sell.unitPriceUsd;
  const peakUsd = peak === null ? null : peak.close;
  const ratio = peakUsd === null ? null : peakUsd / price;
  const missedUsd = peakUsd === null ? 0 : sell.qty * Math.max(0, peakUsd - price);

  const isDeadAtEnd = isOnchain && !window.candles.some(meetsVolumeFloor);
  const peakAtOrBelowSell = peakUsd === null || peakUsd <= price;
  const halved = last.close <= 0.5 * price;
  const isMissed = ratio !== null && ratio >= MIN_RATIO && missedUsd >= MIN_MISSED_USD;
  const isDodged = peakAtOrBelowSell && (isDeadAtEnd || halved);

  let outcome: SellOutcome = "neutral";
  if (isMissed) {
    outcome = "missed";
  } else if (isDodged) {
    outcome = "dodged";
  }
  const savedUsd = outcome === "dodged" ? sell.qty * Math.max(0, price - last.close) : 0;
  const hasGainBelowThresholds = peakUsd !== null && peakUsd > price && outcome === "neutral";
  const deathDay = isOnchain ? deathDayOf(series) : null;

  return {
    mint: sell.mint,
    signature: sell.signature,
    blockTime: sell.blockTime,
    day,
    qty: sell.qty,
    sellPriceUsd: price,
    proceedsUsd: sell.proceedsUsd,
    outcome,
    minor: hasGainBelowThresholds,
    partial: window.partial,
    windowStart: window.start,
    windowEnd: window.end,
    windowDays: window.candles.length,
    peakUsd,
    peakDay: peak === null ? null : peak.day,
    daysToPeak: peak === null ? null : diffDays(day, peak.day),
    ratio,
    missedUsd,
    savedUsd,
    lastCloseUsd: last.close,
    lowUsd: low.close,
    lowDay: low.day,
    stoppedTrading: false,
    deadAtEnd: isDeadAtEnd,
    deathDay,
    provenance: counterfactualProvenance({
      seriesEndpoint: series.endpoint,
      seriesOrigin: series.origin,
      poolFill: series.poolFill,
      windowStart: window.start,
      windowEnd: window.end,
      peakDay: peak === null ? null : peak.day,
      isComplete: !window.partial,
      isMirror: false,
    }),
    deathProvenance: isOnchain && deathDay !== null ? deathProvenance(series.endpoint) : null,
  };
}

/**
 * Spec 6, dead branch with an empty window: an onchain series whose last day with volume is on or before the sale day
 * and that has no candle at all in the window after it. Candles are sparse (no trade, no candle), so an empty window
 * is "stopped trading", not a gap. Nothing is invented: no low, no last close, no drop percentage. savedUsd is the
 * sale proceeds, i.e. everything you sold could not have been sold later.
 */
function evaluateStoppedTrading(sell: SellRecord, series: DailySeries, bounds: { start: string; end: string; partial: boolean }, deathDay: string): SellCounterfactual {
  return {
    mint: sell.mint,
    signature: sell.signature,
    blockTime: sell.blockTime,
    day: dayOfUnix(sell.blockTime),
    qty: sell.qty,
    sellPriceUsd: sell.unitPriceUsd,
    proceedsUsd: sell.proceedsUsd,
    outcome: "dodged",
    minor: false,
    partial: bounds.partial,
    windowStart: bounds.start,
    windowEnd: bounds.end,
    windowDays: 0,
    peakUsd: null,
    peakDay: null,
    daysToPeak: null,
    ratio: null,
    missedUsd: 0,
    savedUsd: sell.proceedsUsd,
    lastCloseUsd: null,
    lowUsd: null,
    lowDay: null,
    stoppedTrading: true,
    deadAtEnd: true,
    deathDay,
    provenance: counterfactualProvenance({
      seriesEndpoint: series.endpoint,
      seriesOrigin: series.origin,
      poolFill: series.poolFill,
      windowStart: bounds.start,
      windowEnd: bounds.end,
      peakDay: null,
      isComplete: !bounds.partial,
      isMirror: false,
    }),
    deathProvenance: deathProvenance(series.endpoint),
  };
}

function evaluateBuy(buy: BuyRecord, series: DailySeries, window: Window): BuyCounterfactual {
  let trough = window.candles[0] as WindowCandle;
  for (const c of window.candles) {
    if (c.close < trough.close) trough = c;
  }
  const price = buy.unitPriceUsd;
  const drop = 1 - trough.close / price;
  const lostUsd = buy.qty * Math.max(0, price - trough.close);
  const qualifies = buy.costUsd >= MIN_SELL_USD && drop >= MIRROR_MIN_DROP && lostUsd >= MIN_MISSED_USD;
  return {
    mint: buy.mint,
    signature: buy.signature,
    blockTime: buy.blockTime,
    day: dayOfUnix(buy.blockTime),
    qty: buy.qty,
    buyPriceUsd: price,
    costUsd: buy.costUsd,
    troughUsd: trough.close,
    troughDay: trough.day,
    drop,
    lostUsd,
    partial: window.partial,
    windowStart: window.start,
    windowEnd: window.end,
    qualifies,
    provenance: counterfactualProvenance({
      seriesEndpoint: series.endpoint,
      seriesOrigin: series.origin,
      poolFill: series.poolFill,
      windowStart: window.start,
      windowEnd: window.end,
      peakDay: trough.day,
      isComplete: !window.partial,
      isMirror: true,
    }),
  };
}

function byTimeThenSignature(a: { blockTime: number; signature: string }, b: { blockTime: number; signature: string }): number {
  if (a.blockTime !== b.blockTime) return a.blockTime - b.blockTime;
  if (a.signature < b.signature) return -1;
  if (a.signature > b.signature) return 1;
  return 0;
}

function pickHeadline(sells: readonly SellCounterfactual[]): Counterfactuals["headline"] {
  const missed = sells.filter((s) => s.outcome === "missed").sort((a, b) => b.missedUsd - a.missedUsd || byTimeThenSignature(a, b));
  const topMissed = missed[0];
  if (topMissed !== undefined) return { kind: "missed", item: topMissed };
  const dodged = sells.filter((s) => s.outcome === "dodged").sort((a, b) => b.savedUsd - a.savedUsd || byTimeThenSignature(a, b));
  const topDodged = dodged[0];
  if (topDodged !== undefined) return { kind: "dodged", item: topDodged };
  return null;
}

/** Spec 6. Pure: reads the ledger's sell and buy records and the loaded series. */
export function computeCounterfactuals(ledger: Ledger, inputs: PricingInputs, asOf: Date): Counterfactuals {
  const asOfDay = dayOfDate(asOf);
  const ranked = [...ledger.perToken.values()].sort((a, b) => {
    if (a.tradedUsd !== b.tradedUsd) return b.tradedUsd - a.tradedUsd;
    if (a.mint < b.mint) return -1;
    if (a.mint > b.mint) return 1;
    return 0;
  });
  const allowed = new Set(ranked.slice(0, COUNTERFACTUAL_TOKEN_CAP).map((t) => t.mint));

  const sells: SellCounterfactual[] = [];
  const buys: BuyCounterfactual[] = [];
  const notQualified: NotQualified[] = [];

  for (const sell of [...ledger.sells].sort(byTimeThenSignature)) {
    const reject = (reason: CounterfactualReason): void => {
      notQualified.push({ kind: "sell", mint: sell.mint, signature: sell.signature, reason });
    };
    if (!allowed.has(sell.mint)) {
      reject("beyond-token-cap");
      continue;
    }
    if (sell.proceedsUsd < MIN_SELL_USD) {
      reject("below-min-sell");
      continue;
    }
    const series = inputs.series.get(sell.mint);
    const result = buildWindow(series, dayOfUnix(sell.blockTime), asOfDay, inputs);
    if (!result.ok && result.reason === "no-window-candles" && result.bounds !== undefined && series !== undefined && series.origin === "onchain/ohlcv/day") {
      const deathDay = deathDayOf(series);
      if (deathDay !== null && deathDay <= dayOfUnix(sell.blockTime)) {
        sells.push(evaluateStoppedTrading(sell, series, result.bounds, deathDay));
        continue;
      }
    }
    if (!result.ok || series === undefined) {
      reject(result.ok ? "no-price-history" : result.reason);
      continue;
    }
    sells.push(evaluateSell(sell, series, result.window));
  }

  for (const buy of [...ledger.buys].sort(byTimeThenSignature)) {
    const reject = (reason: CounterfactualReason): void => {
      notQualified.push({ kind: "buy", mint: buy.mint, signature: buy.signature, reason });
    };
    if (!allowed.has(buy.mint)) {
      reject("beyond-token-cap");
      continue;
    }
    if (buy.costUsd < MIN_SELL_USD) {
      reject("below-min-sell");
      continue;
    }
    const series = inputs.series.get(buy.mint);
    const result = buildWindow(series, dayOfUnix(buy.blockTime), asOfDay, inputs);
    if (!result.ok || series === undefined) {
      reject(result.ok ? "no-price-history" : result.reason);
      continue;
    }
    buys.push(evaluateBuy(buy, series, result.window));
  }

  return { sells, buys, notQualified, headline: pickHeadline(sells) };
}
