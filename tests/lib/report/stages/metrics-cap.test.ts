// Lane SY: the bake's per-wallet cap must abort the wallet, never degrade it. On 2026-12-04 FKey hit its cap inside the
// symbol lookups, the metrics stage swallowed the error, and the fixture shipped with truncated mints for names.
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createDiagnostics } from "@/lib/report/diagnostics";
import { cappedFetch, type CallLimit } from "@/lib/report/demo-bake";
import { defaultStageDeps, createStages, type MetricsState } from "@/lib/report/stages/pipeline";
import type { PricingSummary } from "@/lib/report/stages/summarize";
import type { StageContext } from "@/lib/report/types";

const ME = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const MINT = "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM";
const NOW = Date.UTC(2026, 11, 4, 12);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const SUMMARY = {
  asOf: "2026-12-04T12:00:00.000Z",
  totals: { tradesCount: 120 },
  pnl: { totalUsd: 110, realizedUsd: 100, unrealizedUsd: 10, boughtUsd: 1000 },
  win: null,
  loss: null,
  counterfactuals: [],
  headline: null,
  graveyard: [],
  tokens: [],
  topToken: MINT,
  busiestVolumeUsd: 0,
  airdrops: { count: 0, valueUsd: 0, best: null },
  fees: { sol: 0, usd: 0, failedCount: 0 },
  sol: null,
  counts: { unpricedSwaps: 0, noBasis: 0, unpricedHoldings: 0, noPriceHistory: 0, feesUnknown: false },
} as unknown as PricingSummary;

async function runMetrics(inner: FetchImpl, summary: PricingSummary = SUMMARY): Promise<MetricsState> {
  const stages = createStages({
    ...defaultStageDeps,
    loadSample: () => ({ available: false }) as never,
    makeCoinGecko: (env, cache) => createCoinGeckoClient({ env, cache, fetchImpl: inner, sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
  });
  const metrics = stages.find((s) => s.name === "metrics");
  if (metrics === undefined) throw new Error("no metrics stage");
  const ctx: StageContext = {
    jobId: "j",
    address: ME,
    outputs: { price: { summary } as never },
    cache: createMemoryCache({ now: () => NOW }),
    env: { COINGECKO_API_KEY: "test-key-not-real" },
    diagnostics: createDiagnostics(),
    now: () => NOW,
  };
  const out = await metrics.run(ctx);
  return out.data as unknown as MetricsState;
}

const realInfo: FetchImpl = async () => json({ data: { attributes: { name: "Art", symbol: "Art" } } });

describe("metrics stage: symbol lookups and the bake cap", () => {
  it("a spent cap aborts the stage instead of baking truncated mints as names", async () => {
    const limit: CallLimit = { max: 0, spent: 0 };
    await expect(runMetrics(cappedFetch(realInfo, limit))).rejects.toThrow(/cap of 0/);
  });

  it("a cap with room resolves the real symbol", async () => {
    const limit: CallLimit = { max: 5, spent: 0 };
    const data = await runMetrics(cappedFetch(realInfo, limit));
    expect(data.symbols[MINT]).toBe("Art");
  });

  it("an ordinary lookup failure still falls back to the short mint and never fails the report", async () => {
    const data = await runMetrics(async () => json({}, 500));
    expect(data.symbols[MINT]).toBe("J1cn…zvMM");
  });

  it("a cap spent on the C1 top-traders call also aborts, instead of dropping the extra silently", async () => {
    const withWin = { ...SUMMARY, win: { mint: MINT, usd: 5666, multiple: 3, boughtAt: "2026-02-01", soldAt: "2026-02-03", holdDays: 2 } } as unknown as PricingSummary;
    const limit: CallLimit = { max: 1, spent: 0 }; // the one info lookup fits, the top_traders call does not
    await expect(runMetrics(cappedFetch(realInfo, limit), withWin)).rejects.toThrow(/cap of 1/);
  });
});
