import { z } from "zod";

/**
 * The public token-death dataset, version 1 (docs/specs/token-deaths-v1.md). Rows are token-side: no row names a wallet
 * (`source` lists the committed fixture files, named after the public demo wallets). Every row is a token whose death
 * date was observed by the repo's death rule
 * (lib/report/graveyard/death.ts), never inferred from a wallet's own activity.
 */

export const TOKEN_DEATHS_SCHEMA_VERSION = 1;
export const TOKEN_DEATHS_DATA_PATH = "/data/token-deaths.v1.json";
export const TOKEN_DEATHS_SCHEMA_PATH = "/data/token-deaths.v1.schema.json";

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * How the death date was observed.
 * - `candles`: the rule was re-run by `pnpm autopsy:build` on raw CoinGecko day candles committed in fixtures/coingecko.
 * - `baked-report`: the rule ran on real CoinGecko day candles during the 2026-12-04 demo bake, and the bake stored
 *   the date in fixtures/report/<wallet>.json. The candles themselves are not committed, so peak volume is unknown.
 */
export const evidenceSchema = z.enum(["candles", "baked-report"]);
export type Evidence = z.infer<typeof evidenceSchema>;

export const tokenDeathSchema = z.object({
  mint: z.string().min(32).max(44),
  /** The ticker as the source gave it (unmasked; screens mask slurs at display, D-061). */
  symbol: z.string().min(1),
  /** The token name from the CoinGecko OHLCV response's `meta.base.name`; null when no committed fixture carries it. */
  name: z.string().min(1).nullable(),
  /** The last UTC day with a day candle of at least `rule.volumeThresholdUsd` volume. */
  lastTradingDay: isoDay,
  /** The earliest day this dataset saw the token: its first committed candle or a demo wallet's first trade. */
  firstSeenDay: isoDay,
  /** lastTradingDay minus firstSeenDay, in whole UTC days. A lower bound: the token may be older than its first sighting. */
  daysLived: z.number().int().nonnegative(),
  /** The highest day-candle volume in USD across the committed candles; null when the candles are not committed. */
  peakVolumeUsd: z.number().nonnegative().nullable(),
  /** The day the rule was judged on (30 quiet days had passed by then). */
  observedAsOf: isoDay,
  /** How many of the demo wallets' baked reports list the token in their graveyard. */
  observedIn: z.number().int().nonnegative(),
  evidence: evidenceSchema,
});
export type TokenDeath = z.infer<typeof tokenDeathSchema>;

export const exclusionReasonSchema = z.enum([
  /** A demo wallet's own swap is dated after the candle death date, so the app would show an inferred date instead. */
  "death-date-before-a-wallet-trade",
  /** Synthetic placeholder tokens from the slide-deck demo fixture: not real mints. */
  "synthetic-demo-token",
  /** Committed candles exist but the rule does not call the token dead as of the capture day. */
  "not-dead-as-of-capture",
  /** Committed candles exist but none reaches the volume threshold. */
  "never-reached-threshold",
]);
export type ExclusionReason = z.infer<typeof exclusionReasonSchema>;

export const exclusionSchema = z.object({
  reason: exclusionReasonSchema,
  count: z.number().int().positive(),
  /** Mints, so the exclusion is checkable. Synthetic placeholders are listed as given in the fixture. */
  mints: z.array(z.string()).readonly(),
});
export type Exclusion = z.infer<typeof exclusionSchema>;

export const tokenDeathsSchema = z.object({
  schemaVersion: z.literal(TOKEN_DEATHS_SCHEMA_VERSION),
  generatedAt: z.string(),
  rule: z.object({
    volumeThresholdUsd: z.number().positive(),
    silenceDays: z.number().int().positive(),
    candle: z.string(),
    statement: z.string(),
  }),
  source: z.object({
    endpoint: z.string(),
    provider: z.string(),
    providerCalls: z.literal(0),
    candleFixtures: z.array(z.object({ file: z.string(), mint: z.string(), capturedOn: isoDay })).readonly(),
    reportFixtures: z.array(z.object({ file: z.string(), bakedOn: isoDay, graveyardRows: z.number().int().nonnegative() })).readonly(),
    demoWallets: z.number().int().nonnegative(),
  }),
  limits: z.array(z.string()).readonly(),
  tokens: z.array(tokenDeathSchema).readonly(),
  excluded: z.array(exclusionSchema).readonly(),
});
export type TokenDeaths = z.infer<typeof tokenDeathsSchema>;
