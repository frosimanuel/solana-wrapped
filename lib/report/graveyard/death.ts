import { DEATH_SILENCE_DAYS } from "./constants";
import type { Candle, DeathOptions, DeathResult, QuietGap } from "./types";

const SECONDS_PER_DAY = 86400;

export function dayIndexOfSeconds(unixSeconds: number): number {
  return Math.floor(unixSeconds / SECONDS_PER_DAY);
}

export function dayIndexOfDate(date: Date): number {
  return dayIndexOfSeconds(Math.floor(date.getTime() / 1000));
}

export function dayIndexToIso(dayIndex: number): string {
  return new Date(dayIndex * SECONDS_PER_DAY * 1000).toISOString().slice(0, 10);
}

/** Candles up to and including the asOf UTC day, ascending by timestamp. */
export function prepareCandles(candles: readonly Candle[], asOf: Date): readonly Candle[] {
  const asOfDay = dayIndexOfDate(asOf);
  return candles
    .filter((c) => dayIndexOfSeconds(c[0]) <= asOfDay)
    .slice()
    .sort((a, b) => a[0] - b[0]);
}

export function deathProvenance(thresholdUsd: number, silenceDays: number, asOf: Date): string {
  const day = asOf.toISOString().slice(0, 10);
  return (
    `Death date: last day with at least $${thresholdUsd} trading volume in CoinGecko daily candles ` +
    `(onchain/networks/solana/tokens/{mint}/ohlcv/day), dead after ${silenceDays} quiet days, as of ${day}.`
  );
}

/**
 * Death rule (spec 1.2): the death date is the last day candle with volume >= thresholdUsd.
 * `reserve_in_usd` and `last_trade_timestamp` are never consulted. Volume is read as USD (sixth element).
 */
export function deathDate(candles: readonly Candle[], options: DeathOptions): DeathResult {
  const silenceDays = options.silenceDays ?? DEATH_SILENCE_DAYS;
  const provenance = deathProvenance(options.thresholdUsd, silenceDays, options.asOf);
  const usable = prepareCandles(candles, options.asOf);

  if (usable.length === 0) {
    return { kind: "unknown", lastQualifyingDay: null, lastQualifyingVolumeUsd: null, daysSilent: null, deathDate: null, qualifyingCount: 0, gaps: [], provenance };
  }

  const qualifying = usable.filter((c) => c[5] >= options.thresholdUsd);
  if (qualifying.length === 0) {
    return { kind: "dust", lastQualifyingDay: null, lastQualifyingVolumeUsd: null, daysSilent: null, deathDate: null, qualifyingCount: 0, gaps: [], provenance };
  }

  const gaps: QuietGap[] = [];
  for (let i = 1; i < qualifying.length; i += 1) {
    const earlier = dayIndexOfSeconds(qualifying[i - 1]![0]);
    const later = dayIndexOfSeconds(qualifying[i]![0]);
    const isQuietGap = later - earlier >= silenceDays;
    if (isQuietGap) {
      gaps.push({ diedOn: dayIndexToIso(earlier), revivedOn: dayIndexToIso(later), silentDays: later - earlier });
    }
  }

  const last = qualifying[qualifying.length - 1];
  const lastDay = dayIndexOfSeconds(last![0]);
  const daysSilent = dayIndexOfDate(options.asOf) - lastDay;
  const isDead = daysSilent >= silenceDays;
  const lastQualifyingDay = dayIndexToIso(lastDay);

  return {
    kind: isDead ? "dead" : "alive",
    lastQualifyingDay,
    lastQualifyingVolumeUsd: last![5],
    daysSilent,
    deathDate: isDead ? lastQualifyingDay : null,
    qualifyingCount: qualifying.length,
    gaps,
    provenance,
  };
}
