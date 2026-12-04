import { diffDays } from "@/lib/report/pricing/dates";
import { reportExtrasSchema, type ReportExtras, type TokenRef } from "@/lib/report/extras-schema";
import type { Report, ReportCoverage, Slide } from "@/lib/report/types";
import type { FetchState, MetricsState } from "./pipeline";
import type { PricingSummary } from "./summarize";

export interface AssembleInput {
  readonly address: string;
  readonly generatedAt: string;
  readonly fetch: FetchState;
  readonly summary: PricingSummary;
  readonly metrics: MetricsState;
  readonly pricing: { readonly requested: number; readonly priced: number; readonly failed: number; readonly budgetHit: boolean };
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
    droppedDust: fetch.droppedDust,
    droppedUntouched: fetch.droppedUntouched,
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
      provenance: { source: "coingecko", endpoint: "onchain/networks/solana/tokens/{mint}/ohlcv/day", method: "last day with volume", window: windowText },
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

function buildExtras(input: AssembleInput, coverage: ReportCoverage): ReportExtras {
  const { summary, metrics } = input;
  const percentileHidden = metrics.percentile?.placeholder === true && input.hidePlaceholderPercentile;
  const win = summary.win;
  const loss = summary.loss;
  const busiestDay = summary.totals.busiestDay;
  const busiestHour = summary.totals.busiestHour;
  const top = summary.topToken === null ? undefined : ref(summary.topToken, metrics);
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
            topToken: top,
          },
    win:
      win === null
        ? undefined
        : { token: ref(win.mint, metrics), boughtAt: win.boughtAt, soldAt: win.soldAt, holdDays: win.holdDays, profitUsd: win.usd, multiple: win.multiple, realized: true },
    loss:
      loss === null
        ? undefined
        : { token: ref(loss.mint, metrics), boughtAt: loss.boughtAt, soldAt: loss.soldAt, holdDays: loss.holdDays, lossUsd: loss.usd, realized: true },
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
    pnlTotalUsd: summary.pnl.totalUsd,
    pnlUnrealizedShare:
      summary.pnl.totalUsd === 0 ? undefined : Math.min(1, Math.max(0, summary.pnl.unrealizedUsd / summary.pnl.totalUsd)),
    coverage: {
      pricedTopTokens: coverage.pricingBudgetHit && coverage.tokensPriced > 0 ? coverage.tokensPriced : undefined,
      truncatedAt: coverage.truncated ? isoDay(coverage.windowEnd) : undefined,
      sharingOff: false,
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
