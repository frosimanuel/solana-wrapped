/** Bare OHLCV day candle as the CoinGecko endpoint returns it: [unix ts (00:00 UTC), o, h, l, c, volume USD]. */
export type Candle = readonly [number, number, number, number, number, number];

export type TokenStatusKind = "alive" | "dead" | "zombie" | "dust" | "unknown" | "unpriced";

export interface DeathOptions {
  readonly thresholdUsd: number;
  readonly asOf: Date;
  /** Silence needed to call a token dead; defaults to DEATH_SILENCE_DAYS. */
  readonly silenceDays?: number;
}

export interface DeathResult {
  readonly kind: "unknown" | "dust" | "alive" | "dead";
  /** UTC day (YYYY-MM-DD) of the last candle with volume >= threshold; null when none. */
  readonly lastQualifyingDay: string | null;
  readonly lastQualifyingVolumeUsd: number | null;
  /** Whole UTC days between that candle and asOf. */
  readonly daysSilent: number | null;
  /** Equals lastQualifyingDay when kind is "dead", else null. */
  readonly deathDate: string | null;
  /** Number of candles at or above the threshold (after the asOf cut). */
  readonly qualifyingCount: number;
  /** Every pair of consecutive qualifying candles at least `silenceDays` apart, ascending. */
  readonly gaps: readonly QuietGap[];
  readonly provenance: string;
}

export interface QuietGap {
  readonly diedOn: string;
  readonly revivedOn: string;
  readonly silentDays: number;
}

export interface TokenStatusInput {
  readonly candles: readonly Candle[];
  readonly asOf: Date;
  readonly firstInteraction: Date;
  /**
   * The wallet's last swap of this token. Its own trade proves the token traded that day, so a candle death date
   * before it moves to it, and a token traded inside the silence window is not dead. Absent: candles alone decide.
   */
  readonly lastInteraction?: Date;
  readonly thresholdUsd?: number;
  readonly launchpadCompletedAt?: Date;
  /** False when the token fell outside GRAVEYARD_TOKEN_CAP. Default true. */
  readonly inCap?: boolean;
}

export interface TokenStatus {
  readonly status: TokenStatusKind;
  /** Dead: the death date. Zombie: the day it died before coming back. Else null. */
  readonly diedOn: string | null;
  readonly revivedOn: string | null;
  /** Zombie: length of the quiet gap. */
  readonly silentDays: number | null;
  /** Dead: whole UTC days since death as of asOf. */
  readonly daysDead: number | null;
  readonly previousDeaths: readonly QuietGap[];
  readonly diedOnGraduationDay: boolean;
  readonly deathDayVolumeUsd: number | null;
  readonly provenance: string;
}

export interface RankableToken {
  readonly mint: string;
  readonly usdTraded: number;
}

export interface DeadTokenPercent {
  readonly count: number;
  readonly judged: number;
  /** Rounded to a whole percent. */
  readonly percent: number;
}
