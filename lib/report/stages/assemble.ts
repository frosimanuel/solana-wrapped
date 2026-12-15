import { buildLedger } from "@/lib/ledger/build";
import { writeLedger } from "@/lib/ledger/store";
import type { LedgerSeed } from "@/lib/ledger/types";
import type { Cache } from "@/lib/cache/types";
import { diffDays } from "@/lib/report/pricing/dates";
import { GRAVEYARD_METHOD, mostTradedToken } from "@/lib/report/consistency";
import { reportExtrasSchema, type RegretSeries, type ReportExtras, type TokenRef } from "@/lib/report/extras-schema";
import { seriesMatchesCounterfactual, type StoredCounterfactual } from "@/lib/slides/regret-chart";
import { reportSchema, type Report, type ReportCoverage, type Slide } from "@/lib/report/types";
import type { FetchState, MetricsState } from "./pipeline";
import type { PricingSummary } from "./summarize";
import { computeSolYear } from "./wave-extras";

export interface AssembleInput {
  readonly address: string;
  readonly generatedAt: string;
  readonly fetch: FetchState;
  readonly summary: PricingSummary;
  readonly metrics: MetricsState;
  readonly pricing: { readonly requested: number; readonly priced: number; readonly failed: number; readonly budgetHit: boolean; readonly poolFilled?: number };
  /** D-014: a placeholder percentile sample must never be shown in production. */
  readonly hidePlaceholderPercentile: boolean;
  /** `info` facts for the looked-up tokens (D2 supplies them from coingecko.ts; max 12 kept). Categories are today's tags. */
  readonly tokenInfo?: readonly { readonly mint: string; readonly categories?: readonly string[]; readonly holders?: number; readonly graduatedAt?: string }[];
  /** C2 wallet balances snapshot (D2). */
  readonly holdings?: { readonly totalValueUsd: number; readonly count: number; readonly top: readonly { readonly mint: string; readonly valueUsd: number }[]; readonly truncated: boolean };
  /** C1 best peer result (D2). */
  readonly peerBest?: { readonly mint: string; readonly bestPeerPnlUsd: number; readonly yourPnlUsd: number };
}

export type AssembledReport = Omit<Report, "metrics" | "punchlines" | "bestMoment">;

function isoDay(unix: number): string {
  return new Date(unix * 1000).toISOString().slice(0, 10);
}

function ref(mint: string, metrics: MetricsState): TokenRef {
  return { symbol: metrics.symbols[mint] ?? `${mint.slice(0, 4)}…${mint.slice(-4)}`, mint };
}

function buildCoverage(input: AssembleInput): ReportCoverage {
  const { fetch, summary, pricing } = input;
  return {
    from: fetch.from,
    to: fetch.to,
    truncated: fetch.truncated,
    windowEnd: fetch.windowEnd,
    transactions: fetch.kept,
    monthsFromCache: fetch.monthsFromCache,
    monthsFetched: fetch.monthsFetched,
    parsedEventsCalls: fetch.parsedEventsCalls,
    unlabeledMonths: fetch.unlabeledMonths,
    parserOutage: fetch.unlabeledMonths > 0,
    malformed: fetch.malformed,
    unpricedSwaps: summary.counts.unpricedSwaps,
    noBasis: summary.counts.noBasis,
    unpricedHoldings: summary.counts.unpricedHoldings,
    noPriceHistory: summary.counts.noPriceHistory,
    feesUnknown: summary.counts.feesUnknown,
    tokensRequested: pricing.requested,
    tokensPriced: pricing.priced,
    tokensFailed: pricing.failed,
    pricingBudgetHit: pricing.budgetHit,
    ...(pricing.poolFilled === undefined ? {} : { tokensPoolFilled: pricing.poolFilled }),
    droppedDust: fetch.droppedDust,
    droppedUntouched: fetch.droppedUntouched,
    ...(fetch.perpsTxCount === undefined ? {} : { perpsTxCount: fetch.perpsTxCount }),
  };
}

function buildSections(input: AssembleInput): Slide[] {
  const { summary, metrics, fetch } = input;
  const windowText = `Jan 1 2026 to ${isoDay(fetch.truncated ? fetch.windowEnd : fetch.to)}`;
  const sections: Slide[] = [];
  sections.push({
    kind: "totals",
    provenance: { source: "helius", endpoint: "getTransactionsForAddress", method: "moving-average cost basis", window: windowText },
    tradeCount: summary.totals.tradesCount ?? 0,
    realizedPnlUsd: summary.pnl.realizedUsd,
  });
  const dead = summary.graveyard.filter((g) => g.status === "dead" && g.diedOn !== null);
  if (dead.length > 0) {
    sections.push({
      kind: "graveyard",
      provenance: { source: "coingecko", endpoint: "onchain/networks/solana/tokens/{mint}/ohlcv/day", method: GRAVEYARD_METHOD, window: windowText },
      tokens: dead.map((g) => ({ mint: g.mint, symbol: ref(g.mint, metrics).symbol, deathDate: g.diedOn as string })),
    });
  }
  if (summary.headline !== null) {
    sections.push({
      kind: "counterfactual",
      provenance: { source: "coingecko", endpoint: "onchain/networks/solana/tokens/{mint}/ohlcv/day", method: "daily close after sale", window: windowText },
      mint: summary.headline.mint,
      soldAt: summary.headline.soldAt,
      peakMultiple: summary.headline.peakMultiple,
    });
  }
  const pct = metrics.percentile;
  if (pct !== null) {
    const hidden = pct.placeholder && input.hidePlaceholderPercentile;
    sections.push({
      kind: "percentile",
      provenance: { source: "coingecko", endpoint: "data/percentile-sample.json", method: `ranked against ${pct.n} wallets (${pct.method})`, window: windowText },
      metric: pct.metric,
      percentile: pct.pct,
      sampleSize: Math.max(1, pct.n),
      method: pct.method,
      placeholder: pct.placeholder,
      hidden,
      collectedAt: pct.collectedAt,
    });
  }
  return sections;
}

const MAX_TOKEN_FACTS = 12;

/** Wave C fields: undefined when the wallet is too thin to say them. */
function buildWaveExtras(input: AssembleInput, coverage: ReportCoverage): Record<string, unknown> {
  const { summary, metrics } = input;
  const w = summary.wave;
  const windowEndDay = isoDay(coverage.truncated ? coverage.windowEnd : coverage.to);
  const tok = (mint: string): TokenRef => ref(mint, metrics);
  const swapMark = (m: { date: string; mint: string } | undefined): unknown => (m === undefined ? undefined : { date: m.date, token: tok(m.mint) });
  const seen = new Set<string>();
  const facts: { mint: string; categories: string[]; holders?: number; graduatedAt?: string }[] = [];
  for (const t of input.tokenInfo ?? []) {
    if (t.mint === "" || seen.has(t.mint) || facts.length >= MAX_TOKEN_FACTS) continue;
    seen.add(t.mint);
    facts.push({ mint: t.mint, categories: [...(t.categories ?? [])], holders: t.holders, graduatedAt: t.graduatedAt });
  }
  const h = input.holdings;
  const peer = input.peerBest;
  return {
    firstSwap: swapMark(w?.firstSwap),
    lastSwap: swapMark(w?.lastSwap),
    rhythm: w?.rhythm,
    topTokens: w?.topTokens?.map((t) => ({ token: tok(t.mint), swaps: t.swaps, volumeUsd: t.volumeUsd })),
    holds:
      w?.holds === undefined
        ? undefined
        : {
            longest: { token: tok(w.holds.longest.mint), days: w.holds.longest.days, from: w.holds.longest.from, to: w.holds.longest.to },
            medianDays: w.holds.medianDays,
            fastest: w.holds.fastest === undefined ? undefined : { token: tok(w.holds.fastest.mint), days: w.holds.fastest.days, multiple: w.holds.fastest.multiple },
          },
    moves:
      w?.moves === undefined
        ? undefined
        : {
            biggestBuy: w.moves.biggestBuy === undefined ? undefined : { token: tok(w.moves.biggestBuy.mint), usd: w.moves.biggestBuy.usd },
            biggestSale: w.moves.biggestSale === undefined ? undefined : { token: tok(w.moves.biggestSale.mint), usd: w.moves.biggestSale.usd },
          },
    sellStats: w?.sellStats,
    pumpShare: w?.pumpShare,
    solYear: computeSolYear(w?.solDaily, windowEndDay),
    tokenFacts: facts.length === 0 ? undefined : facts,
    peerBest: peer === undefined ? undefined : { token: tok(peer.mint), bestPeerPnlUsd: peer.bestPeerPnlUsd, yourPnlUsd: peer.yourPnlUsd },
    holdings:
      h === undefined || h.count <= 0
        ? undefined
        : {
            totalValueUsd: h.totalValueUsd,
            count: h.count,
            top: [...h.top].sort((a, b) => b.valueUsd - a.valueUsd).slice(0, 5).map((t) => ({ token: tok(t.mint), valueUsd: t.valueUsd })),
            truncated: h.truncated,
          },
  };
}

/**
 * The price stage's regret series, kept only when it reproduces the counterfactual stored for the same token, sale day and
 * kind (lib/slides/regret-chart.ts). The symbol is the one the counterfactual shows. An inconsistent series is dropped.
 */
function guardedRegretSeries(summary: PricingSummary, metrics: MetricsState): RegretSeries | undefined {
  const series = summary.regretSeries;
  if (series === undefined) return undefined;
  const symbol = ref(series.mint, metrics).symbol;
  const row = summary.counterfactuals.find((c) => c.priced && c.mint === series.mint && c.soldAt === series.saleDate && c.kind === series.kind);
  if (row === undefined) return undefined;
  const stored: StoredCounterfactual = {
    kind: row.kind,
    token: { symbol, mint: row.mint },
    soldAt: row.soldAt,
    peakAt: row.peakAt ?? undefined,
    daysBetween: row.daysBetween ?? undefined,
    multiple: row.multiple ?? undefined,
    missedUsd: row.missedUsd ?? undefined,
    salePriceUsd: row.salePriceUsd,
    lowAt: row.lowAt ?? undefined,
    diedAt: row.diedAt ?? undefined,
    dropPct: row.dropPct ?? undefined,
    savedUsd: row.savedUsd,
    priced: row.priced,
  };
  return seriesMatchesCounterfactual(series, stored).ok ? { ...series, symbol } : undefined;
}

function buildExtras(input: AssembleInput, coverage: ReportCoverage): ReportExtras {
  const { summary, metrics } = input;
  const percentileHidden = metrics.percentile?.placeholder === true && input.hidePlaceholderPercentile;
  const win = summary.win;
  const loss = summary.loss;
  const busiestDay = summary.totals.busiestDay;
  const busiestHour = summary.totals.busiestHour;
  // One ranking (lib/report/consistency.ts rule 1): the top token is the swap-count leader of topTokens, none on a tie.
  // Summaries persisted before Wave C have no swap ranking and keep the old top token.
  const swapRanking = summary.wave?.topTokens?.map((t) => ({ token: ref(t.mint, metrics), swaps: t.swaps }));
  const legacyTop = summary.topToken === null ? undefined : ref(summary.topToken, metrics);
  const top = summary.wave === undefined ? legacyTop : mostTradedToken(swapRanking);
  const dayTopMint = summary.wave?.busiestDayTop;
  const graveyardDetails = summary.graveyard
    .filter((g) => g.status === "dead" && g.diedOn !== null)
    .map((g) => ({ mint: g.mint, firstTradedAt: g.firstTradedAt, livedDays: Math.max(0, diffDays(g.firstTradedAt, g.diedOn as string)) }));
  const raw: unknown = {
    totals: {
      tokenCount: summary.totals.distinctTokens ?? 0,
      volumeUsd: summary.totals.volume?.usd ?? 0,
      activeDays: summary.totals.activeDays ?? 0,
      topToken: top,
    },
    busiest:
      busiestDay === null
        ? undefined
        : {
            date: busiestDay.date,
            swaps: busiestDay.count,
            volumeUsd: summary.busiestVolumeUsd,
            busiestHourUtc: busiestHour?.hour ?? 0,
            dayTopToken: dayTopMint === undefined ? undefined : ref(dayTopMint, metrics),
          },
    win:
      win === null
        ? undefined
        : { token: ref(win.mint, metrics), boughtAt: win.boughtAt ?? undefined, soldAt: win.soldAt, holdDays: win.holdDays, profitUsd: win.usd, multiple: win.multiple, realized: true },
    loss:
      loss === null
        ? undefined
        : { token: ref(loss.mint, metrics), boughtAt: loss.boughtAt ?? undefined, soldAt: loss.soldAt, holdDays: loss.holdDays, lossUsd: loss.usd, realized: true },
    counterfactuals: summary.counterfactuals.map((c) => ({
      kind: c.kind,
      token: ref(c.mint, metrics),
      soldAt: c.soldAt,
      peakAt: c.peakAt ?? undefined,
      daysBetween: c.daysBetween ?? undefined,
      multiple: c.multiple ?? undefined,
      missedUsd: c.missedUsd ?? undefined,
      salePriceUsd: c.salePriceUsd,
      lowAt: c.lowAt ?? undefined,
      diedAt: c.diedAt ?? undefined,
      dropPct: c.dropPct ?? undefined,
      savedUsd: c.savedUsd,
      priced: c.priced,
    })),
    graveyardDetails,
    regretSeries: guardedRegretSeries(summary, metrics),
    percentileBars: percentileHidden ? [] : metrics.bars,
    percentileCollectedAt: percentileHidden ? undefined : metrics.percentile?.collectedAt.slice(0, 10),
    airdrops:
      summary.airdrops.count === 0
        ? undefined
        : {
            count: summary.airdrops.count,
            valueUsd: summary.airdrops.valueUsd,
            best: summary.airdrops.best === null ? undefined : { token: ref(summary.airdrops.best.mint, metrics), usd: summary.airdrops.best.usd },
          },
    fees: { usd: summary.fees.usd, sol: summary.fees.sol, failedCount: summary.fees.failedCount, tipsUsd: 0 },
    solStory:
      summary.sol === null
        ? undefined
        : {
            solFromUsd: summary.sol.fromUsd,
            solToUsd: summary.sol.toUsd,
            yourResultUsd: summary.pnl.totalUsd,
            holdSolResultUsd: summary.sol.holdUsd,
          },
    ...buildWaveExtras(input, coverage),
    pnlTotalUsd: summary.pnl.totalUsd,
    pnlUnrealizedShare:
      summary.pnl.totalUsd === 0 ? undefined : Math.min(1, Math.max(0, summary.pnl.unrealizedUsd / summary.pnl.totalUsd)),
    coverage: {
      pricedTopTokens: coverage.pricingBudgetHit && coverage.tokensPriced > 0 ? coverage.tokensPriced : undefined,
      truncatedAt: coverage.truncated ? isoDay(coverage.windowEnd) : undefined,
      sharingOff: false,
      windowStart: isoDay(coverage.from),
    },
  };
  return reportExtrasSchema.parse(raw);
}

export function assembleReport(input: AssembleInput): AssembledReport {
  const coverage = buildCoverage(input);
  return {
    address: input.address,
    year: 2026,
    generatedAt: input.generatedAt,
    sections: buildSections(input),
    extras: buildExtras(input, coverage),
    coverage,
  };
}

export interface LedgerWriteInput {
  readonly cache: Cache;
  readonly env: Readonly<Record<string, string | undefined>>;
  /** The price stage's per-token rows; present only when the flag was on while pricing ran. */
  readonly seed?: LedgerSeed;
  readonly symbols?: Readonly<Record<string, string>>;
}

/**
 * Ledger v1, behind LEDGER_V1=1: once the report is assembled (and rendered), keep its ledger under
 * wallet:<address>:ledger for 90 days. Flag off: returns before doing anything. A failure is logged and never fails the
 * report. Zero provider calls: the ledger is arithmetic over the report and the seed.
 */
export async function writeLedgerAfterAssemble(report: unknown, input: LedgerWriteInput): Promise<boolean> {
  if (input.env.LEDGER_V1 !== "1") return false;
  try {
    const parsed = reportSchema.safeParse(report);
    if (!parsed.success) throw new Error("report did not validate");
    await writeLedger(buildLedger(parsed.data, { seed: input.seed, symbols: input.symbols }), input.cache);
    return true;
  } catch (err) {
    console.warn(`[ledger] write skipped: ${err instanceof Error ? err.message : "unknown error"}`);
    return false;
  }
}
