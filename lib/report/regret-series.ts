/**
 * The regret chart's data (wave 2): the lead what-if sale's daily closes, cut from candles the counterfactual already
 * used. Pure; the backfill script and the live pipeline both build `extras.regretSeries` through here, and
 * lib/slides/regret-chart.ts checks the result against the stored counterfactual before anything is drawn.
 */
import type { RegretSeries } from "./extras-schema";
import { CF_WINDOW_DAYS, DEATH_VOLUME_USD } from "./pricing/constants";
import type { Counterfactuals } from "./pricing/counterfactual";
import { addDays } from "./pricing/dates";
import { candleUsd } from "./pricing/lookup";
import type { DailySeries, Mint } from "./pricing/types";

/** Days of price history drawn before the sale. */
export const REGRET_LEAD_DAYS = 10;

export interface RegretCandle {
  readonly day: string;
  /** USD close. */
  readonly close: number;
  readonly volumeUsd: number | null;
}

/**
 * The last day of the counterfactual window: the rule of `buildWindow` (lib/report/pricing/counterfactual.ts). A complete
 * window ends 30 days after the sale; a window still open when the report was made ends the day before the report.
 */
export function counterfactualWindowEnd(saleDay: string, asOfDay: string): string {
  const isComplete = addDays(saleDay, CF_WINDOW_DAYS) < asOfDay;
  return isComplete ? addDays(saleDay, CF_WINDOW_DAYS) : addDays(asOfDay, -1);
}

/** Same floor as the counterfactual's peak rule (`meetsVolumeFloor`): a day under it cannot be the peak. */
function isThin(candle: RegretCandle): boolean {
  return candle.volumeUsd === null || candle.volumeUsd < DEATH_VOLUME_USD;
}

export interface RegretSeriesInput {
  readonly kind: "missed" | "dodged";
  readonly mint: string;
  readonly symbol: string;
  readonly coinId: string | null;
  readonly saleDate: string;
  readonly peakDate: string | null;
  /** The report's own day (asOf): fixes the window end exactly as the counterfactual saw it. */
  readonly asOfDay: string;
  readonly candles: readonly RegretCandle[];
  readonly salePriceUsd?: number;
  readonly fetchedAt: string;
}

export function buildRegretSeries(input: RegretSeriesInput): RegretSeries {
  const windowEnd = counterfactualWindowEnd(input.saleDate, input.asOfDay);
  const from = addDays(input.saleDate, -REGRET_LEAD_DAYS);
  const byDay = new Map<string, RegretCandle>();
  for (const c of input.candles) {
    const isInRange = c.day >= from && c.day <= windowEnd;
    if (isInRange && Number.isFinite(c.close) && c.close > 0) byDay.set(c.day, c);
  }
  const kept = [...byDay.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
  const thinDays = kept.filter((c) => c.day > input.saleDate && isThin(c)).map((c) => c.day);
  return {
    kind: input.kind,
    mint: input.mint,
    symbol: input.symbol,
    pool: null,
    coinId: input.coinId,
    currency: "usd",
    source: "coingecko-onchain-ohlcv-day",
    saleDate: input.saleDate,
    peakDate: input.peakDate,
    windowEnd,
    closes: kept.map((c) => [c.day, c.close] as [string, number]),
    ...(thinDays.length === 0 ? {} : { thinDays }),
    ...(input.salePriceUsd === undefined ? {} : { salePriceUsd: input.salePriceUsd }),
    fetchedAt: input.fetchedAt,
  };
}

export interface RegretFromPricingInput {
  readonly headline: Counterfactuals["headline"];
  readonly series: ReadonlyMap<Mint, DailySeries>;
  readonly sol: DailySeries | null;
  readonly symbol: string;
  readonly asOfDay: string;
  readonly fetchedAt: string;
}

/**
 * The live pipeline's regret series: the lead counterfactual's token candles the price stage already fetched, converted to
 * USD by `candleUsd` (the function the counterfactual itself used), with the sale's own unit price so the guard's multiple
 * check runs. Null when there is no headline, no series for its mint, or a dodged sale with neither a low nor a stop.
 */
export function regretSeriesFromPricing(input: RegretFromPricingInput): RegretSeries | null {
  const head = input.headline;
  if (head === null) return null;
  const item = head.item;
  const daily = input.series.get(item.mint);
  if (daily === undefined) return null;
  const candles: RegretCandle[] = [];
  for (const c of daily.candles.values()) {
    const close = candleUsd(daily, c, input.sol);
    if (close !== null) candles.push({ day: c.day, close, volumeUsd: c.volumeUsd });
  }
  const peakDate = head.kind === "missed" ? item.peakDay : item.lowDay;
  const hasEndPoint = peakDate !== null || (head.kind === "dodged" && item.stoppedTrading);
  if (!hasEndPoint) return null;
  return buildRegretSeries({
    kind: head.kind,
    mint: item.mint,
    symbol: input.symbol,
    coinId: daily.coingeckoCoinId,
    saleDate: item.day,
    peakDate,
    asOfDay: input.asOfDay,
    candles,
    salePriceUsd: item.sellPriceUsd,
    fetchedAt: input.fetchedAt,
  });
}
