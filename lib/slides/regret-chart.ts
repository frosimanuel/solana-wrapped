/**
 * The regret chart's honesty contract (wave 2). A stored series is drawn only when it reproduces the counterfactual the
 * what-if slide leads with, by the same rules `evaluateSell` (lib/report/pricing/counterfactual.ts) used:
 * - missed: among the window days after the sale (sale + 1 to the window end, days under the volume floor excluded), the
 *   highest close falls on `peakAt`; when the sale's own price is stored, peak close / sale price equals `multiple`
 *   within 0.5%.
 * - dodged: the lowest close in the window falls on `lowAt`, and lowest close / the stored sale price equals
 *   1 - `dropPct` / 100 within 0.5%. A token that stopped trading has no window candle at all and `diedAt` on or before
 *   the sale day.
 * No series, or any mismatch, means no chart: the slide renders as it did before.
 */
import { CF_WINDOW_DAYS } from "@/lib/report/pricing/constants";
import { addDays } from "@/lib/report/pricing/dates";
import type { ReportExtras, RegretSeries } from "@/lib/report/extras-schema";

export type StoredCounterfactual = ReportExtras["counterfactuals"][number];

/** Relative tolerance of the price identity checks. */
export const RATIO_TOLERANCE = 0.005;
/** Fewer points than this and there is no line worth drawing. */
export const MIN_CHART_POINTS = 5;

export type GuardCheck = "mint" | "sale-date" | "kind" | "peak-day" | "multiple" | "low-day" | "drop" | "stopped-trading";

export interface GuardResult {
  readonly ok: boolean;
  /** Checks that ran and passed. */
  readonly passed: readonly GuardCheck[];
  /** The first check that failed, when one did. */
  readonly failed: GuardCheck | null;
  /** True when the multiple could not be checked because the sale's own price is not stored (baked reports). */
  readonly multipleUnchecked: boolean;
}

function within(actual: number, expected: number): boolean {
  if (!(expected > 0) || !Number.isFinite(actual)) return false;
  return Math.abs(actual / expected - 1) <= RATIO_TOLERANCE;
}

/** Window closes after the sale, oldest first: the days the counterfactual read. */
function windowCloses(series: RegretSeries): ReadonlyArray<readonly [string, number]> {
  const lastDay = addDays(series.saleDate, CF_WINDOW_DAYS);
  const end = series.windowEnd < lastDay ? series.windowEnd : lastDay;
  return series.closes.filter(([day]) => day > series.saleDate && day <= end);
}

/** First strict maximum, in time order (evaluateSell replaces the peak only on a strictly higher close). */
function peakOf(closes: ReadonlyArray<readonly [string, number]>): readonly [string, number] | null {
  let peak: readonly [string, number] | null = null;
  for (const c of closes) if (peak === null || c[1] > peak[1]) peak = c;
  return peak;
}

function lowestClose(closes: ReadonlyArray<readonly [string, number]>): number | null {
  let low: number | null = null;
  for (const [, close] of closes) if (low === null || close < low) low = close;
  return low;
}

export function seriesMatchesCounterfactual(series: RegretSeries, counterfactual: StoredCounterfactual): GuardResult {
  const passed: GuardCheck[] = [];
  let multipleUnchecked = false;
  const fail = (check: GuardCheck): GuardResult => ({ ok: false, passed, failed: check, multipleUnchecked });

  if (counterfactual.token.mint !== series.mint) return fail("mint");
  passed.push("mint");
  if (counterfactual.soldAt !== series.saleDate) return fail("sale-date");
  passed.push("sale-date");
  if (counterfactual.kind !== series.kind) return fail("kind");
  passed.push("kind");

  const window = windowCloses(series);
  if (counterfactual.kind === "missed") {
    const thin = new Set(series.thinDays ?? []);
    const peak = peakOf(window.filter(([day]) => !thin.has(day)));
    const isPeakDay = peak !== null && peak[0] === counterfactual.peakAt && peak[0] === series.peakDate;
    if (!isPeakDay) return fail("peak-day");
    passed.push("peak-day");
    if (series.salePriceUsd === undefined) {
      multipleUnchecked = true;
    } else {
      if (counterfactual.multiple === undefined || !within(peak[1] / series.salePriceUsd, counterfactual.multiple)) return fail("multiple");
      passed.push("multiple");
    }
    return { ok: true, passed, failed: null, multipleUnchecked };
  }

  if (counterfactual.lowAt === undefined) {
    // Stopped trading: no candle after the sale inside the window, and the last real trading day is on or before the sale.
    const hasDeathDay = counterfactual.diedAt !== undefined && counterfactual.diedAt <= counterfactual.soldAt;
    if (window.length > 0 || !hasDeathDay || series.peakDate !== null) return fail("stopped-trading");
    passed.push("stopped-trading");
    return { ok: true, passed, failed: null, multipleUnchecked };
  }
  const low = lowestClose(window);
  const lowOnDay = window.find(([day]) => day === counterfactual.lowAt);
  const isLowDay = low !== null && lowOnDay !== undefined && lowOnDay[1] === low && series.peakDate === counterfactual.lowAt;
  if (!isLowDay) return fail("low-day");
  passed.push("low-day");
  const hasDrop = counterfactual.salePriceUsd !== undefined && counterfactual.dropPct !== undefined;
  if (!hasDrop || !within(low / (counterfactual.salePriceUsd as number), 1 - (counterfactual.dropPct as number) / 100)) return fail("drop");
  passed.push("drop");
  return { ok: true, passed, failed: null, multipleUnchecked };
}

export interface RegretPoint {
  readonly date: string;
  readonly close: number;
}

export interface RegretChartView {
  readonly mint: string;
  readonly symbol: string;
  /**
   * Points drawn: the daily closes before the sale, the sale itself at the price it was made at, then the closes after
   * it through the end point (the peak or the low). The sale day's own close is left out: the sale happened inside that
   * day, at its own price, and that price is what the multiple and the drop were measured from.
   */
  readonly points: readonly RegretPoint[];
  readonly saleIndex: number;
  /** The ghost line's end (peak, or low); null when the token stopped trading after the sale. */
  readonly peakIndex: number | null;
  readonly direction: "up" | "down" | "stopped";
  readonly saleDate: string;
  readonly peakDate: string | null;
  readonly coinId: string | null;
}

/**
 * The price the sale was made at, from stored data only: the series' own sale price when the pipeline stored it, the
 * stored dodged sale price, or for a baked missed sale the peak close divided by the stored multiple, which is the sale
 * price the multiple was computed from (ratio = peak / sale price in evaluateSell).
 */
function salePriceOf(series: RegretSeries, cf: StoredCounterfactual): number | null {
  if (series.salePriceUsd !== undefined) return series.salePriceUsd;
  if (cf.kind === "dodged") return cf.salePriceUsd ?? null;
  const peakClose = series.closes.find(([day]) => day === series.peakDate)?.[1];
  if (peakClose === undefined || cf.multiple === undefined || !(cf.multiple > 0)) return null;
  return peakClose / cf.multiple;
}

/**
 * The chart for the report's stored series, or null. The series must match a stored counterfactual of the same token,
 * sale day and kind under `seriesMatchesCounterfactual`; WhatIfSlide additionally draws it only beside that sale.
 */
export function regretChartFor(extras: Pick<ReportExtras, "counterfactuals" | "regretSeries"> | undefined): RegretChartView | null {
  const series = extras?.regretSeries;
  if (series === undefined) return null;
  const candidates = (extras?.counterfactuals ?? []).filter((c) => c.priced && c.token.mint === series.mint && c.soldAt === series.saleDate && c.kind === series.kind);
  const cf = candidates.find((c) => seriesMatchesCounterfactual(series, c).ok);
  if (cf === undefined) return null;
  const salePrice = salePriceOf(series, cf);
  if (salePrice === null || !(salePrice > 0)) return null;

  const endDate = series.peakDate ?? series.saleDate;
  const toPoint = ([date, close]: readonly [string, number]): RegretPoint => ({ date, close });
  const before = series.closes.filter(([day]) => day < series.saleDate).map(toPoint);
  const after = series.closes.filter(([day]) => day > series.saleDate && day <= endDate).map(toPoint);
  const points = [...before, { date: series.saleDate, close: salePrice }, ...after];
  if (points.length < MIN_CHART_POINTS) return null;
  const saleIndex = before.length;
  const peakIndex = series.peakDate === null ? null : points.findIndex((p) => p.date === series.peakDate);
  if (peakIndex !== null && peakIndex <= saleIndex) return null;

  let direction: RegretChartView["direction"] = "stopped";
  if (series.kind === "missed") direction = "up";
  else if (series.peakDate !== null) direction = "down";
  return {
    mint: series.mint,
    symbol: series.symbol,
    points,
    saleIndex,
    peakIndex,
    direction,
    saleDate: series.saleDate,
    peakDate: series.peakDate,
    coinId: series.coinId,
  };
}
