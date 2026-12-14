import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createHeliusClient } from "@/lib/clients/helius";
import { reportSchema } from "@/lib/report/types";
import { DEFAULT_LIMITS, reportKey } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import type { JobState } from "@/lib/report/types";

// NFT slide data: the render stage makes one DAS getAssetsByOwner call inside its counted block, best effort.
// Same FKEY harness as sol-usd-429.test.ts; the DAS reply is the synthetic fixture.

const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const NOW = Date.UTC(2026, 11, 1, 12);
const DAY = 86_400;

interface RpcFull {
  result: { data: { blockTime: number }[]; paginationToken: string | null };
}
const full = JSON.parse(readFileSync("fixtures/helius/fkey-pumpfun-full.json", "utf8")) as RpcFull;
const parsedEvents = JSON.parse(readFileSync("fixtures/helius/fkey-pumpfun-parsed-events.json", "utf8")) as { signature: string }[];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

type DasMode = "ok" | "throw" | "absent";

function fakeHelius(das: DasMode): FetchImpl {
  return async (input, init) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body ?? "null")) as { method?: string; params?: unknown[]; transactions?: string[] };
    if (url.includes("parsed-events")) {
      const wanted = new Set(body.transactions ?? []);
      return json(parsedEvents.filter((e) => wanted.has(e.signature)));
    }
    if (body.method === "getAccountInfo") {
      return json({ jsonrpc: "2.0", id: 1, result: { value: { owner: "11111111111111111111111111111111", executable: false, lamports: 1_000_000_000 } } });
    }
    if (body.method === "getAssetsByOwner") {
      if (das === "throw") return json({ jsonrpc: "2.0", id: 1, error: { code: -32000, message: "das down" } });
      return json(JSON.parse(readFileSync("fixtures/helius/das-assets-by-owner-synthetic.json", "utf8")));
    }
    const params = (body.params?.[1] ?? {}) as { filters?: { blockTime?: { gte?: number; lte?: number } } };
    const range = params.filters?.blockTime ?? {};
    const data = full.result.data.filter((t) => t.blockTime >= (range.gte ?? 0) && t.blockTime <= (range.lte ?? Infinity));
    return json({ jsonrpc: "2.0", id: 1, result: { data, paginationToken: null } });
  };
}


function fakeCoinGecko(): FetchImpl {
  return async (input) => {
    const url = new URL(String(input));
    if (url.pathname.includes("/market_chart/range")) {
      const from = Number(url.searchParams.get("from"));
      const prices: [number, number][] = [];
      for (let t = from; t < NOW / 1000; t += DAY) prices.push([t * 1000, 150]);
      return json({ prices });
    }
    if (url.pathname.includes("/ohlcv/day")) {
      const start = Date.UTC(2026, 0, 1) / 1000;
      const list: number[][] = [];
      for (let d = 0; d < 330; d += 1) {
        const p = 0.001 * (1 + d / 100);
        list.push([start + d * DAY, p, p * 1.1, p * 0.9, p, 5000]);
      }
      return json({ data: { attributes: { ohlcv_list: list.reverse() } }, meta: { base: { coingecko_coin_id: null } } });
    }
    if (url.pathname.includes("/token_price/")) {
      const mints = decodeURIComponent(url.pathname.split("/token_price/")[1] as string).split(",");
      return json({ data: { attributes: { token_prices: Object.fromEntries(mints.map((m) => [m, "0.0042"])) } } });
    }
    if (url.pathname.endsWith("/info")) return json({ data: { attributes: { name: "Test Token", symbol: "TEST" } } });
    return json({}, 404);
  };
}

function depsFor(das: DasMode): JobDeps {
  return {
    cache: createMemoryCache({ now: () => NOW }),
    mode: "memory",
    env: { HELIUS_API_KEY: "test-key", COINGECKO_API_KEY: "test-key", NODE_ENV: "development" },
    now: () => NOW,
    stages: createStages({
      ...defaultStageDeps,
      makeHelius: (env) => createHeliusClient({ env, fetchImpl: fakeHelius(das), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
      makeCoinGecko: (env, cache) => createCoinGeckoClient({ env, cache, fetchImpl: fakeCoinGecko(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
    }),
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
  };
}

async function run(deps: JobDeps): Promise<JobState> {
  const { jobId } = await startJob(FKEY, deps);
  let state = (await getJob(jobId, deps)) as JobState;
  for (let i = 0; i < 200 && state.status === "running"; i += 1) state = await stepJob(jobId, deps);
  return state;
}

describe("render stage NFT summary", () => {
  it("sets extras.nfts from the DAS page and counts the call in the render stage's Helius diagnostics", async () => {
    const deps = depsFor("ok");
    const state = await run(deps);
    expect(state.status).toBe("done");
    const report = reportSchema.parse(await deps.cache.get(reportKey(FKEY)));
    expect(report.extras?.nfts).toMatchObject({ count: 7, compressed: 1, collections: 2, largestCollection: 3, asOf: new Date(NOW).toISOString() });
    expect(report.extras?.nfts?.topCollection?.name).toBe("Synthetic Apes");
    expect(state.diagnostics.byStage.render?.["helius:getAssetsByOwner"]).toBe(1);
  });

  it("a DAS error body leaves the report done with no extras.nfts", async () => {
    const deps = depsFor("throw");
    const state = await run(deps);
    expect(state.status).toBe("done");
    const report = reportSchema.parse(await deps.cache.get(reportKey(FKEY)));
    expect(report.extras?.nfts).toBeUndefined();
    expect(state.diagnostics.byStage.render?.["helius:getAssetsByOwner"]).toBe(1);
  });
});
