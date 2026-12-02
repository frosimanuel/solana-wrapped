import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createHeliusClient } from "@/lib/clients/helius";
import { DEFAULT_LIMITS, reportKey } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import type { JobState } from "@/lib/report/types";

// Audit item 6 (docs/research/test-audit.md R3). D-016: pricing errors fail the stage, except a per-mint 404.
// A 429 on coins/solana/market_chart/range (SOL/USD for the whole year) must fail the pricing stage and write no report.
// Fixtures: the same FKEY pump.fun wallet the job e2e uses.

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

function fakeHelius(): FetchImpl {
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
    const params = (body.params?.[1] ?? {}) as { filters?: { blockTime?: { gte?: number; lte?: number } } };
    const range = params.filters?.blockTime ?? {};
    const data = full.result.data.filter((t) => t.blockTime >= (range.gte ?? 0) && t.blockTime <= (range.lte ?? Infinity));
    return json({ jsonrpc: "2.0", id: 1, result: { data, paginationToken: null } });
  };
}

type SolUsdVerdict = 429 | 503 | "ok";

interface CgFake {
  readonly impl: FetchImpl;
  readonly paths: string[];
}

function fakeCoinGecko(solUsd: SolUsdVerdict): CgFake {
  const paths: string[] = [];
  const impl: FetchImpl = async (input) => {
    const url = new URL(String(input));
    paths.push(url.pathname);
    if (url.pathname.includes("/market_chart/range")) {
      if (solUsd !== "ok") return json({ status: { error_code: solUsd } }, solUsd);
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
  return { impl, paths };
}

function depsFor(cg: CgFake): JobDeps {
  return {
    cache: createMemoryCache({ now: () => NOW }),
    mode: "memory",
    env: { HELIUS_API_KEY: "test-key", COINGECKO_API_KEY: "test-key", NODE_ENV: "development" },
    now: () => NOW,
    stages: createStages({
      ...defaultStageDeps,
      makeHelius: (env) => createHeliusClient({ env, fetchImpl: fakeHelius(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
      makeCoinGecko: (env, cache) => createCoinGeckoClient({ env, cache, fetchImpl: cg.impl, sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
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

describe("SOL/USD outage fails the pricing stage (audit-6, D-016)", () => {
  it("audit-6: a 429 on market_chart/range fails the job at the price stage and writes no report", async () => {
    const cg = fakeCoinGecko(429);
    const deps = depsFor(cg);
    const state = await run(deps);
    expect(state.status).toBe("error");
    expect(state.error?.code).toBe("STAGE_FAILED");
    expect(state.diagnostics.stages.at(-1)).toMatchObject({ name: "price", status: "error" });
    expect(await deps.cache.get(reportKey(FKEY))).toBeNull();
    // The failing request really was the SOL/USD range call: 1 call + 3 retries, then the stage gave up.
    const rangeCalls = cg.paths.filter((p) => p.includes("/coins/solana/market_chart/range"));
    expect(rangeCalls).toHaveLength(4);
    expect(state.progress.done).toBeLessThan(deps.stages.length);
  });

  it("audit-6: a 5xx on market_chart/range fails the stage the same way and writes no report", async () => {
    const cg = fakeCoinGecko(503);
    const deps = depsFor(cg);
    const state = await run(deps);
    expect(state.status).toBe("error");
    expect(state.diagnostics.stages.at(-1)).toMatchObject({ name: "price", status: "error" });
    expect(await deps.cache.get(reportKey(FKEY))).toBeNull();
  });

  it("audit-6: the control run with a healthy market_chart/range finishes done and writes the report", async () => {
    const cg = fakeCoinGecko("ok");
    const deps = depsFor(cg);
    const state = await run(deps);
    expect(state.status).toBe("done");
    expect(await deps.cache.get(reportKey(FKEY))).not.toBeNull();
  });
});
