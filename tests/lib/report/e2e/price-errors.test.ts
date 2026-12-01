import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createHeliusClient } from "@/lib/clients/helius";
import { DEFAULT_LIMITS, reportKey } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import { createDiagnostics } from "@/lib/report/diagnostics";
import { reportSchema, type JobState, type StageContext, type StageOutput } from "@/lib/report/types";
import type { WalletEvent } from "@/lib/events/types";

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

type OhlcvVerdict = "ok" | 404 | 429;

/** `verdict(mint, firstMint)` decides each ohlcv call; `firstMint` is the first mint the stage asked about. */
function fakeCoinGecko(verdict: (mint: string, firstMint: string) => OhlcvVerdict): FetchImpl {
  let firstMint: string | null = null;
  return async (input) => {
    const url = new URL(String(input));
    if (url.pathname.includes("/market_chart/range")) {
      const from = Number(url.searchParams.get("from"));
      const prices: [number, number][] = [];
      for (let t = from; t < NOW / 1000; t += DAY) prices.push([t * 1000, 150]);
      return json({ prices });
    }
    if (url.pathname.includes("/ohlcv/day")) {
      const mint = url.pathname.split("/tokens/")[1]?.split("/")[0] ?? "";
      if (firstMint === null) firstMint = mint;
      const v = verdict(mint, firstMint);
      if (v === 404) return json({}, 404);
      if (v === 429) return json({}, 429);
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

function depsFor(verdict: (mint: string, firstMint: string) => OhlcvVerdict, stepBudgetMs = defaultStageDeps.stepBudgetMs): JobDeps {
  const cgFetch = fakeCoinGecko(verdict);
  return {
    cache: createMemoryCache({ now: () => NOW }),
    mode: "memory",
    env: { HELIUS_API_KEY: "test-key", COINGECKO_API_KEY: "test-key", NODE_ENV: "development" },
    now: () => NOW,
    stages: createStages({
      ...defaultStageDeps,
      stepBudgetMs,
      makeHelius: (env) => createHeliusClient({ env, fetchImpl: fakeHelius(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
      makeCoinGecko: (env, cache) => createCoinGeckoClient({ env, cache, fetchImpl: cgFetch, sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
    }),
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
  };
}

async function runUntilSettled(deps: JobDeps): Promise<JobState> {
  const { jobId } = await startJob(FKEY, deps);
  let state = (await getJob(jobId, deps)) as JobState;
  for (let i = 0; i < 200 && state.status === "running"; i += 1) state = await stepJob(jobId, deps);
  return state;
}

/** Four distinct non-cash mints, so the price stage has several mints to walk. */
function transferEvents(): WalletEvent[] {
  return ["MintAaaa1", "MintBbbb2", "MintCccc3", "MintDddd4"].map((mint, i) => ({
    kind: "transfer_in" as const,
    signature: `sig${i}`,
    blockTime: Math.floor(NOW / 1000) - (i + 10) * DAY,
    slot: i,
    failed: false,
    feeLamports: 0,
    source: "helius" as const,
    asset: { mint, raw: "1000000", decimals: 6, amount: "1" },
  }));
}

interface DirectRun {
  readonly steps: readonly StageOutput[];
  readonly spentCalls: number;
}

async function runPriceDirect(verdict: (mint: string, firstMint: string) => OhlcvVerdict, stepBudgetMs: number): Promise<DirectRun> {
  const deps = depsFor(verdict, stepBudgetMs);
  const stage = deps.stages.find((s) => s.name === "price");
  if (stage === undefined) throw new Error("no price stage");
  const cache = deps.cache;
  const jobId = "00000000-0000-4000-8000-000000000001";
  await cache.set(`job:${jobId}:events`, transferEvents());
  const diagnostics = createDiagnostics();
  const outputs: Record<string, Record<string, unknown>> = {};
  const steps: StageOutput[] = [];
  for (let i = 0; i < 50; i += 1) {
    const ctx: StageContext = { jobId, address: FKEY, outputs: outputs as StageContext["outputs"], cache, env: deps.env, diagnostics, now: () => NOW };
    const out = await stage.run(ctx);
    steps.push(out);
    outputs.price = (out.data ?? {}) as Record<string, unknown>;
    if (out.repeat !== true) break;
  }
  return { steps, spentCalls: diagnostics.snapshot().calls.coingecko };
}

describe("price stage error handling (review item 1)", () => {
  it("a 429 from CoinGecko fails the job honestly and caches no report", async () => {
    const deps = depsFor(() => 429);
    const state = await runUntilSettled(deps);
    expect(state.status).toBe("error");
    expect(state.diagnostics.stages.at(-1)).toMatchObject({ name: "price", status: "error" });
    expect(await deps.cache.get(reportKey(FKEY))).toBeNull();
  });

  it("a 429 on the first mint makes the price stage throw instead of marking every mint failed", async () => {
    await expect(runPriceDirect(() => 429, 40_000)).rejects.toThrow();
  });

  it("a 404 on one mint leaves it unpriced and still prices the others", async () => {
    const run = await runPriceDirect((mint, first) => (mint === first ? 404 : "ok"), 40_000);
    const state = run.steps.at(-1)?.data as { fetched: string[]; failed: string[]; mints: string[] };
    expect(state.mints).toHaveLength(4);
    expect(state.failed).toHaveLength(1);
    expect(state.fetched).toHaveLength(3);
  });

  it("an all-404 wallet is a legitimate unpriced report and counts the failures in coverage", async () => {
    const deps = depsFor(() => 404);
    const state = await runUntilSettled(deps);
    expect(state.status).toBe("done");
    const report = reportSchema.parse(await deps.cache.get(reportKey(FKEY)));
    expect(report.coverage?.tokensPriced).toBe(0);
    expect(report.coverage?.tokensFailed).toBe(report.coverage?.tokensRequested);
    expect(report.coverage?.tokensFailed).toBeGreaterThan(0);
  });
});

describe("price stage credits (review item 5)", () => {
  it("every step of a 3-step price run returns its own CoinGecko calls as credits", async () => {
    const run = await runPriceDirect(() => "ok", 0);
    expect(run.steps.length).toBeGreaterThanOrEqual(3);
    const perStep = run.steps.map((s) => s.credits?.coingecko ?? 0);
    expect(perStep.every((n) => n > 0)).toBe(true);
    expect(perStep.reduce((a, b) => a + b, 0)).toBe(run.spentCalls);
  });
});
