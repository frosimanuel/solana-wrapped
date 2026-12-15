/**
 * Pure derivation of the public token-death dataset (docs/specs/token-deaths-v1.md). No I/O, no clock, no provider
 * calls: scripts/build-autopsy.ts reads the committed fixtures and hands them in.
 *
 * The rule is the repo's own (lib/report/graveyard/death.ts): a token dies on its last day candle with at least
 * DEATH_VOLUME_USD of volume, once DEATH_SILENCE_DAYS quiet days have followed. The app's later "or your own last
 * trade if later" adjustment (lib/report/consistency.ts) is an inference from wallet activity, so a token it would
 * move is left out here rather than published with either date.
 */
import { walletTradeDays } from "@/lib/report/consistency";
import { DEATH_SILENCE_DAYS, DEATH_VOLUME_USD } from "@/lib/report/graveyard/constants";
import { dayIndexOfSeconds, dayIndexToIso, deathDate } from "@/lib/report/graveyard/death";
import type { Candle } from "@/lib/report/graveyard/types";
import { diffDays } from "@/lib/report/pricing/dates";
import type { Report } from "@/lib/report/types";
import {
  TOKEN_DEATHS_SCHEMA_VERSION,
  type Evidence,
  type Exclusion,
  type ExclusionReason,
  type TokenDeath,
  type TokenDeaths,
} from "./schema";

export const OHLCV_DAY_ENDPOINT = "onchain/networks/solana/tokens/{mint}/ohlcv/day";

/** One committed CoinGecko OHLCV day response, as the API returned it. */
export interface CandleFixture {
  readonly file: string;
  /** The UTC day the response was captured; the rule is judged as of this day, never as of today. */
  readonly capturedOn: string;
  readonly response: {
    readonly data: { readonly attributes: { readonly ohlcv_list: readonly Candle[] } };
    readonly meta: { readonly base: { readonly address: string; readonly symbol: string; readonly name: string } };
  };
}

/** One baked demo-wallet report (real wallet, real bake). */
export interface ReportFixture {
  readonly file: string;
  readonly report: Report;
}

export interface DeriveInput {
  readonly generatedAt: string;
  readonly candleFixtures: readonly CandleFixture[];
  readonly reportFixtures: readonly ReportFixture[];
  /** The slide-deck demo fixture's placeholder graveyard: listed as excluded, never published. */
  readonly syntheticDemoMints: readonly string[];
}

interface CandleVerdict {
  readonly mint: string;
  readonly symbol: string;
  readonly name: string;
  readonly kind: "dead" | "alive" | "dust" | "unknown";
  readonly lastTradingDay: string | null;
  readonly firstCandleDay: string | null;
  readonly peakVolumeUsd: number | null;
  readonly capturedOn: string;
}

interface BakedSighting {
  readonly deathDate: string;
  readonly symbol: string;
  readonly bakedOn: string;
  readonly tradeDays: readonly string[];
}

function minDay(days: readonly string[]): string {
  return days.reduce((acc, d) => (d < acc ? d : acc));
}

/** Merges the pages of each mint (WIF ships as two) and runs the death rule once per mint. */
export function judgeCandles(fixtures: readonly CandleFixture[]): readonly CandleVerdict[] {
  const byMint = new Map<string, { fixture: CandleFixture; candles: Candle[] }>();
  for (const f of fixtures) {
    const mint = f.response.meta.base.address;
    const entry = byMint.get(mint) ?? { fixture: f, candles: [] };
    entry.candles.push(...f.response.data.attributes.ohlcv_list);
    if (f.capturedOn > entry.fixture.capturedOn) entry.fixture = f;
    byMint.set(mint, entry);
  }
  const verdicts: CandleVerdict[] = [];
  for (const [mint, { fixture, candles }] of byMint) {
    const asOf = new Date(`${fixture.capturedOn}T00:00:00Z`);
    const result = deathDate(candles, { thresholdUsd: DEATH_VOLUME_USD, asOf });
    const hasCandles = candles.length > 0;
    const firstCandleDay = hasCandles ? dayIndexToIso(Math.min(...candles.map((c) => dayIndexOfSeconds(c[0])))) : null;
    const peakVolumeUsd = hasCandles ? Math.max(...candles.map((c) => c[5])) : null;
    verdicts.push({
      mint,
      symbol: fixture.response.meta.base.symbol,
      name: fixture.response.meta.base.name,
      kind: result.kind,
      lastTradingDay: result.lastQualifyingDay,
      firstCandleDay,
      peakVolumeUsd,
      capturedOn: fixture.capturedOn,
    });
  }
  return verdicts;
}

/** Every graveyard row of every baked report, grouped by mint, with the days the report proves the wallet traded it. */
export function collectBakedSightings(fixtures: readonly ReportFixture[]): ReadonlyMap<string, readonly BakedSighting[]> {
  const byMint = new Map<string, BakedSighting[]>();
  for (const { report } of fixtures) {
    const bakedOn = report.generatedAt.slice(0, 10);
    for (const section of report.sections) {
      if (section.kind !== "graveyard") continue;
      for (const t of section.tokens) {
        const tradeDays = report.extras === undefined ? [] : walletTradeDays(report.extras, t.mint);
        const list = byMint.get(t.mint) ?? [];
        list.push({ deathDate: t.deathDate.slice(0, 10), symbol: t.symbol, bakedOn, tradeDays });
        byMint.set(t.mint, list);
      }
    }
  }
  return byMint;
}

function addExclusion(map: Map<ExclusionReason, string[]>, reason: ExclusionReason, mint: string): void {
  const list = map.get(reason) ?? [];
  if (!list.includes(mint)) list.push(mint);
  map.set(reason, list);
}

const EXCLUSION_ORDER: readonly ExclusionReason[] = [
  "death-date-before-a-wallet-trade",
  "synthetic-demo-token",
  "not-dead-as-of-capture",
  "never-reached-threshold",
];

export const RULE_STATEMENT =
  `A token dies on its last UTC day with at least $${DEATH_VOLUME_USD} of trading volume in CoinGecko's daily ` +
  `candles, once ${DEATH_SILENCE_DAYS} quiet days have followed.`;

export const DATASET_LIMITS: readonly string[] = [
  "Survivorship: only tokens a handful of demo wallets traded are here. It is not a sample of Solana tokens and says nothing about how often tokens die.",
  "Unobserved tokens: a token none of these wallets traded, or one outside a wallet's 25 most-traded, was never checked.",
  "No history before first sighting: days lived counts from the token's first committed candle or a demo wallet's first trade, so a token may be older than it reads.",
  "Graduated pump.fun tokens have no candles before graduation, so their bonding-curve days are not counted.",
  "Rows marked baked-report come from dates the 2026-12-04 demo bake recorded; their candles are not committed, so peak volume is unknown.",
  "Dead is judged as of the capture or bake day. A token can trade again later; this file does not follow it.",
];

/** Disagreement between two observations of the same rule is a bug in the inputs, never something to average. */
function assertOneDate(mint: string, dates: readonly string[]): string {
  const unique = [...new Set(dates)];
  if (unique.length !== 1) throw new Error(`autopsy: ${mint} has conflicting observed death dates: ${unique.join(", ")}`);
  return unique[0]!;
}

export function deriveTokenDeaths(input: DeriveInput): TokenDeaths {
  const verdicts = judgeCandles(input.candleFixtures);
  const sightings = collectBakedSightings(input.reportFixtures);
  const excluded = new Map<ExclusionReason, string[]>();
  const tokens: TokenDeath[] = [];

  const verdictByMint = new Map(verdicts.map((v) => [v.mint, v]));
  const mints = new Set<string>([...verdictByMint.keys(), ...sightings.keys()]);

  for (const mint of mints) {
    const verdict = verdictByMint.get(mint);
    const seen = sightings.get(mint) ?? [];

    if (verdict !== undefined && verdict.kind === "dust") {
      addExclusion(excluded, "never-reached-threshold", mint);
      continue;
    }
    const isCandleDead = verdict !== undefined && verdict.kind === "dead";
    if (verdict !== undefined && !isCandleDead && seen.length === 0) {
      addExclusion(excluded, "not-dead-as-of-capture", mint);
      continue;
    }

    const evidence: Evidence = isCandleDead ? "candles" : "baked-report";
    const observedDates = [...(isCandleDead ? [verdict.lastTradingDay!] : []), ...seen.map((s) => s.deathDate)];
    const lastTradingDay = assertOneDate(mint, observedDates);

    const tradeDays = seen.flatMap((s) => s.tradeDays);
    const isContradicted = tradeDays.some((d) => d > lastTradingDay);
    if (isContradicted) {
      addExclusion(excluded, "death-date-before-a-wallet-trade", mint);
      continue;
    }

    const firstCandidates = [...tradeDays, ...(isCandleDead && verdict.firstCandleDay !== null ? [verdict.firstCandleDay] : [])];
    const firstSeenDay = firstCandidates.length > 0 ? minDay(firstCandidates) : lastTradingDay;
    const observedAsOf = isCandleDead ? verdict.capturedOn : minDay(seen.map((s) => s.bakedOn));

    tokens.push({
      mint,
      symbol: verdict?.symbol ?? seen[0]!.symbol,
      name: verdict?.name ?? null,
      lastTradingDay,
      firstSeenDay,
      daysLived: diffDays(firstSeenDay, lastTradingDay),
      peakVolumeUsd: isCandleDead ? verdict.peakVolumeUsd : null,
      observedAsOf,
      observedIn: seen.length,
      evidence,
    });
  }

  for (const mint of input.syntheticDemoMints) addExclusion(excluded, "synthetic-demo-token", mint);

  tokens.sort((a, b) => (a.lastTradingDay === b.lastTradingDay ? a.mint.localeCompare(b.mint) : b.lastTradingDay.localeCompare(a.lastTradingDay)));

  const exclusions: Exclusion[] = EXCLUSION_ORDER.flatMap((reason) => {
    const list = excluded.get(reason);
    if (list === undefined || list.length === 0) return [];
    return [{ reason, count: list.length, mints: [...list].sort() }];
  });

  const realWallets = new Set(input.reportFixtures.map((r) => r.report.address));

  return {
    schemaVersion: TOKEN_DEATHS_SCHEMA_VERSION,
    generatedAt: input.generatedAt,
    rule: {
      volumeThresholdUsd: DEATH_VOLUME_USD,
      silenceDays: DEATH_SILENCE_DAYS,
      candle: "One CoinGecko onchain day candle (UTC) per token: [unix seconds, open, high, low, close, volume in USD]. Days without trades have no candle.",
      statement: RULE_STATEMENT,
    },
    source: {
      endpoint: OHLCV_DAY_ENDPOINT,
      provider: "CoinGecko API (Pro, onchain)",
      providerCalls: 0,
      candleFixtures: input.candleFixtures.map((f) => ({ file: f.file, mint: f.response.meta.base.address, capturedOn: f.capturedOn })),
      reportFixtures: input.reportFixtures.map((r) => ({
        file: r.file,
        bakedOn: r.report.generatedAt.slice(0, 10),
        graveyardRows: r.report.sections.reduce((n, s) => n + (s.kind === "graveyard" ? s.tokens.length : 0), 0),
      })),
      demoWallets: realWallets.size,
    },
    limits: DATASET_LIMITS,
    tokens,
    excluded: exclusions,
  };
}
