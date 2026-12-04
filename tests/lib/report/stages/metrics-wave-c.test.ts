// Wave C (D2): the metrics stage wires info facts, C1 and C2 through the budget-counting client. Mocked fetch only.
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createDiagnostics } from "@/lib/report/diagnostics";
import { defaultStageDeps, createStages, type MetricsState } from "@/lib/report/stages/pipeline";
import type { PricingSummary } from "@/lib/report/stages/summarize";
import type { StageContext } from "@/lib/report/types";

const ME = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const WIN_MINT = "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump";
const NOW = Date.UTC(2026, 11, 4, 12);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function summaryFor(overrides: { tradesCount: number; realizedUsd?: number; unrealizedUsd?: number; win: boolean }): PricingSummary {
  const realized = overrides.realizedUsd ?? 100;
  const unrealized = overrides.unrealizedUsd ?? 10;
  return {
    asOf: "2026-12-04T12:00:00.000Z",
    totals: { tradesCount: overrides.tradesCount },
    pnl: { totalUsd: realized + unrealized, realizedUsd: realized, unrealizedUsd: unrealized, boughtUsd: 1000 },
    win: overrides.win ? { mint: WIN_MINT, usd: 5666, multiple: 3, boughtAt: "2026-02-01", soldAt: "2026-02-03", holdDays: 2 } : null,
    loss: null,
    counterfactuals: [],
    headline: null,
    graveyard: [],
    tokens: [],
    topToken: WIN_MINT,
    busiestVolumeUsd: 0,
    airdrops: { count: 0, valueUsd: 0, best: null },
    fees: { sol: 0, usd: 0, failedCount: 0 },
    sol: null,
    counts: { unpricedSwaps: 0, noBasis: 0, unpricedHoldings: 0, noPriceHistory: 0, feesUnknown: false },
  } as unknown as PricingSummary;
}

async function runMetrics(summary: PricingSummary): Promise<{ data: MetricsState; urls: string[]; coingeckoCalls: number }> {
  const urls: string[] = [];
  const fetchImpl: FetchImpl = async (input) => {
    const url = new URL(String(input));
    urls.push(`${url.pathname}`);
    if (url.pathname.endsWith("/info")) {
      return json({ data: { attributes: { name: "mihao", symbol: "MIHAO", categories: ["Pump Fun"], holders: { count: 49378 }, launchpad_details: { completed_at: "2026-10-25T16:43:14.000Z" } } } });
    }
    if (url.pathname.endsWith("/top_traders")) return json({ data: { attributes: { traders: [{ address: "PeerA", realized_pnl_usd: "336363.2" }] } } });
    if (url.pathname.endsWith("/balances")) return json({ data: { attributes: { total_value_usd: "50", total_holdings: 1, balances: [{ address: WIN_MINT, value_usd: "50" }] } } });
    return json({}, 404);
  };
  const stages = createStages({
    ...defaultStageDeps,
    loadSample: () => ({ available: false }) as never,
    makeCoinGecko: (env, cache) =>
      createCoinGeckoClient({ env, cache, fetchImpl, sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
  });
  const metrics = stages.find((s) => s.name === "metrics");
  if (metrics === undefined) throw new Error("no metrics stage");
  const diagnostics = createDiagnostics();
  const ctx: StageContext = {
    jobId: "j",
    address: ME,
    outputs: { price: { summary } as never },
    cache: createMemoryCache({ now: () => NOW }),
    env: { COINGECKO_API_KEY: "test-key-not-real" },
    diagnostics,
    now: () => NOW,
  };
  const out = await metrics.run(ctx);
  return { data: out.data as unknown as MetricsState, urls, coingeckoCalls: diagnostics.snapshot().calls.coingecko };
}

describe("metrics stage: Wave C wiring", () => {
  it("a plain wallet: the info lookups only, 0 extra calls, facts captured from them", async () => {
    const r = await runMetrics(summaryFor({ tradesCount: 120, win: false }));
    expect(r.urls.every((u) => u.endsWith("/info"))).toBe(true);
    expect(r.data.tokenInfo).toEqual([{ mint: WIN_MINT, categories: ["Pump Fun"], holders: 49378, graduatedAt: "2026-10-25T16:43:14.000Z" }]);
    expect(r.data.peerBest).toBeUndefined();
    expect(r.data.holdings).toBeUndefined();
  });

  it("a win adds exactly one top_traders call, counted in the stage calls", async () => {
    const r = await runMetrics(summaryFor({ tradesCount: 120, win: true }));
    expect(r.urls.filter((u) => u.endsWith("/top_traders"))).toHaveLength(1);
    expect(r.urls.filter((u) => u.endsWith("/balances"))).toHaveLength(0);
    expect(r.data.peerBest).toEqual({ mint: WIN_MINT, bestPeerPnlUsd: 336363.2, yourPnlUsd: 5666 });
    expect(r.coingeckoCalls).toBe(r.urls.length);
  });

  it("a thin wallet adds one balances call", async () => {
    const r = await runMetrics(summaryFor({ tradesCount: 1, win: false }));
    expect(r.urls.filter((u) => u.endsWith("/balances"))).toHaveLength(1);
    expect(r.data.holdings?.count).toBe(1);
    expect(r.data.peerBest).toBeUndefined();
  });

  it("a holder candidate (unrealized 80 percent, no win) adds one balances call", async () => {
    const r = await runMetrics(summaryFor({ tradesCount: 40, win: false, realizedUsd: 20, unrealizedUsd: 80 }));
    expect(r.urls.filter((u) => u.endsWith("/balances"))).toHaveLength(1);
  });
});
