import { describe, expect, it } from "vitest";
import { assembleReport, type AssembleInput } from "@/lib/report/stages/assemble";
import type { FetchState, MetricsState } from "@/lib/report/stages/pipeline";
import type { PricingSummary } from "@/lib/report/stages/summarize";
import { reportSchema } from "@/lib/report/types";

const MINT = "So11111111111111111111111111111111111111112";

const fetchState: FetchState = {
  from: 1767225600, to: 1796100000, monthIndex: 12, kept: 5000, truncated: true, windowEnd: 1790000000, lastBlockTime: 1790000000,
  months: [], monthsFromCache: 3, monthsFetched: 9, parsedEventsCalls: 4, unlabeledMonths: 2, malformed: 1, droppedDust: 5, droppedUntouched: 6, complete: true,
};
const summary = {
  asOf: "2026-12-01",
  totals: { tradesCount: 12, distinctTokens: 3, volume: { usd: 900, notCounted: 0 }, busiestDay: { date: "2026-03-01", count: 4 }, busiestHour: { hour: 14, count: 2 }, activeDays: 5, streaks: null, firstTrade: null, lastTrade: null, feesSol: 0.1, tipsSol: 0, airdropsCount: 0, provenance: {} },
  pnl: { totalUsd: 100, realizedUsd: 60, unrealizedUsd: 40, boughtUsd: 500 },
  win: null, loss: null, counterfactuals: [], headline: { mint: MINT, soldAt: "2026-03-02", peakMultiple: 3 },
  graveyard: [{ mint: MINT, status: "dead", diedOn: "2026-06-01", firstTradedAt: "2026-03-01" }],
  tokens: [], topToken: MINT, busiestVolumeUsd: 300,
  airdrops: { count: 0, valueUsd: 0, best: null }, fees: { sol: 0.1, usd: 15, failedCount: 1 }, sol: { fromUsd: 100, toUsd: 150, holdUsd: 42 },
  counts: { unpricedSwaps: 2, noBasis: 1, unpricedHoldings: 0, noPriceHistory: 1, feesUnknown: false },
} as unknown as PricingSummary;
const metrics: MetricsState = {
  symbols: { [MINT]: "WSOL" }, bars: [{ key: "trades", topPct: 40 }], sampleAvailable: true, deadPercent: 33,
  percentile: { metric: "Trades", pct: 60, n: 20, method: "placeholder", placeholder: true, collectedAt: "2026-12-01T00:00:00Z" },
};

function input(over: Partial<AssembleInput> = {}): AssembleInput {
  return { address: "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", generatedAt: "2026-12-01T12:00:00Z", fetch: fetchState, summary, metrics, pricing: { requested: 80, priced: 60, failed: 3, budgetHit: true }, hidePlaceholderPercentile: false, ...over };
}

describe("assembleReport", () => {
  it("builds a schema-valid report with a full coverage block", () => {
    const report = reportSchema.parse(assembleReport(input()));
    expect(report.coverage).toMatchObject({
      truncated: true, windowEnd: 1790000000, transactions: 5000, parserOutage: true, unlabeledMonths: 2, malformed: 1,
      unpricedSwaps: 2, noBasis: 1, noPriceHistory: 1, tokensRequested: 80, tokensPriced: 60, pricingBudgetHit: true, droppedDust: 5,
    });
    expect(report.extras?.coverage.truncatedAt).toBe("2026-09-21");
    expect(report.extras?.coverage.pricedTopTokens).toBe(60);
    const graveyard = report.sections.find((s) => s.kind === "graveyard");
    expect(graveyard?.kind === "graveyard" && graveyard.tokens[0]?.symbol).toBe("WSOL");
  });

  it("a cut that kept the newest transactions starts at the cut and ends on the report day", () => {
    const recent: FetchState = { ...fetchState, keep: "recent", windowStart: 1790910840, windowEnd: fetchState.to, earliestBlockTime: 1790910840 };
    const report = reportSchema.parse(assembleReport(input({ fetch: recent })));
    expect(report.coverage).toMatchObject({ truncated: true, from: 1767225600, windowStart: 1790910840, windowEnd: fetchState.to, transactions: 5000 });
    expect(report.extras?.coverage).toMatchObject({ windowStart: "2026-10-02", truncatedAt: "2026-12-01" });
    const trades = report.sections.find((s) => s.kind === "totals");
    expect(trades?.provenance.window).toBe("2026-10-02 to 2026-12-01");
  });

  it("a cut stored the old way (no keep) has no windowStart and starts January 1", () => {
    const report = reportSchema.parse(assembleReport(input()));
    expect(report.coverage?.windowStart).toBeUndefined();
    expect(report.extras?.coverage.windowStart).toBe("2026-01-01");
  });

  it("passes the per-buy SOL hold result through instead of recomputing the aggregate (D-021)", () => {
    // boughtUsd 500 * (150/100 - 1) = 250 is the old aggregate; the summary's per-buy figure is 42.
    const report = reportSchema.parse(assembleReport(input()));
    expect(report.extras?.solStory?.holdSolResultUsd).toBe(42);
    expect(report.extras?.solStory).toMatchObject({ solFromUsd: 100, solToUsd: 150, yourResultUsd: 100 });
  });

  it("carries the count of tokens that came back unpriced into coverage", () => {
    const report = reportSchema.parse(assembleReport(input()));
    expect(report.coverage?.tokensFailed).toBe(3);
  });

  it("keeps the percentile and bars when the flag is off", () => {
    const report = assembleReport(input());
    const pct = report.sections.find((s) => s.kind === "percentile");
    expect(pct?.kind === "percentile" && pct.hidden).toBe(false);
    expect(report.extras?.percentileBars).toHaveLength(1);
  });

  it("hides a placeholder percentile and empties the bars when the production flag is on (D-014)", () => {
    const report = assembleReport(input({ hidePlaceholderPercentile: true }));
    const pct = report.sections.find((s) => s.kind === "percentile");
    expect(pct?.kind === "percentile" && pct.hidden).toBe(true);
    expect(report.extras?.percentileBars).toEqual([]);
    expect(report.extras?.percentileCollectedAt).toBeUndefined();
  });

  it("never hides a real (non-placeholder) sample", () => {
    const real: MetricsState = { ...metrics, percentile: { ...metrics.percentile!, method: "sampled-v1", placeholder: false } };
    const report = assembleReport(input({ metrics: real, hidePlaceholderPercentile: true }));
    const pct = report.sections.find((s) => s.kind === "percentile");
    expect(pct?.kind === "percentile" && pct.hidden).toBe(false);
  });

  it("the top token is the swap-count leader of topTokens, not the top by dollars (one ranking)", () => {
    const A = "AAAA1111111111111111111111111111111111111pump";
    const B = "BBBB1111111111111111111111111111111111111pump";
    const wave = { topTokens: [{ mint: A, swaps: 9 }, { mint: B, swaps: 4 }], busiestDayTop: B };
    const withWave = { ...summary, topToken: MINT, wave } as unknown as PricingSummary;
    const named: MetricsState = { ...metrics, symbols: { ...metrics.symbols, [A]: "SI", [B]: "TARD" } };
    const report = reportSchema.parse(assembleReport(input({ summary: withWave, metrics: named })));
    expect(report.extras?.totals.topToken).toEqual({ symbol: "SI", mint: A });
    expect(report.extras?.busiest?.dayTopToken).toEqual({ symbol: "TARD", mint: B });
    expect(report.extras?.busiest?.topToken).toBeUndefined();
  });

  it("a tie for most swaps names no top token", () => {
    const A = "AAAA1111111111111111111111111111111111111pump";
    const B = "BBBB1111111111111111111111111111111111111pump";
    const wave = { topTokens: [{ mint: A, swaps: 3 }, { mint: B, swaps: 3 }] };
    const report = reportSchema.parse(assembleReport(input({ summary: { ...summary, wave } as unknown as PricingSummary })));
    expect(report.extras?.totals.topToken).toBeUndefined();
  });

  it("states the death rule, own trades included, in the graveyard's Method line", () => {
    const report = reportSchema.parse(assembleReport(input()));
    const g = report.sections.find((s) => s.kind === "graveyard");
    expect(g?.provenance.method).toBe("last day with $100+ volume, or your own last trade if later");
  });
});
