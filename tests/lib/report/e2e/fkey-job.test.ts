import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createHeliusClient } from "@/lib/clients/helius";
import { DEFAULT_LIMITS, reportKey } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import { loadSample, type LoadSampleResult } from "@/lib/report/percentile/sample";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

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

function fakeHelius(options: { parserDown?: boolean } = {}): FetchImpl {
  return async (input, init) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body ?? "null")) as { method?: string; params?: unknown[]; transactions?: string[] };
    if (url.includes("parsed-events")) {
      if (options.parserDown) return json({ error: { code: -32000, message: "down" } });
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

/** A placeholder-method sample fed through the pipeline's own injection point (StageDeps.loadSample). */
function placeholderSample(): LoadSampleResult {
  const values = Array.from({ length: 20 }, (_, i) => i + 1);
  return {
    available: true,
    sample: {
      collectedAt: "2026-12-01T00:00:00Z",
      method: "placeholder",
      sampleSize: 20,
      metrics: { trades: values, distinctTokens: values, volumeUsd: values, deadTokenPct: null },
      sampleSetSha256: "0".repeat(64),
    },
  };
}

/** A non-placeholder sample of `size` wallets, built in memory and fed through StageDeps.loadSample. */
function realSample(size: number): () => LoadSampleResult {
  return () => {
    const values = Array.from({ length: size }, (_, i) => i + 1);
    return {
      available: true,
      sample: {
        collectedAt: "2026-12-01T00:00:00Z",
        method: "coingecko-wallet-trades-v1",
        sampleSize: size,
        metrics: { trades: values, distinctTokens: values, volumeUsd: values, deadTokenPct: null },
        sampleSetSha256: "1".repeat(64),
      },
    };
  };
}

function stagesFor(parserDown = false, sample?: () => LoadSampleResult): ReturnType<typeof createStages> {
  return createStages({
    ...defaultStageDeps,
    ...(sample === undefined ? {} : { loadSample: sample }),
    makeHelius: (env) => createHeliusClient({ env, fetchImpl: fakeHelius({ parserDown }), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
    makeCoinGecko: (env, cache) =>
      createCoinGeckoClient({ env, cache, fetchImpl: fakeCoinGecko(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }),
  });
}

function depsFor(env: Record<string, string>, parserDown = false, sample?: () => LoadSampleResult): JobDeps {
  return {
    cache: createMemoryCache({ now: () => NOW }),
    mode: "memory",
    env: { HELIUS_API_KEY: "test-key", COINGECKO_API_KEY: "test-key", ...env },
    now: () => NOW,
    stages: stagesFor(parserDown, sample),
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
  };
}

async function runToEnd(deps: JobDeps): Promise<{ jobId: string; report: Report; diagnostics: Awaited<ReturnType<typeof stepJob>>["diagnostics"] }> {
  const { jobId } = await startJob(FKEY, deps);
  let state = await getJob(jobId, deps);
  for (let i = 0; i < 60 && state?.status === "running"; i += 1) state = await stepJob(jobId, deps);
  expect(state?.status).toBe("done");
  const stored = await deps.cache.get(reportKey(FKEY));
  const report = reportSchema.parse(stored);
  return { jobId, report, diagnostics: (state as NonNullable<typeof state>).diagnostics };
}

describe("end to end on fixtures: the FKey wallet", () => {
  it("runs every stage and builds a valid report", async () => {
    const { report, diagnostics } = await runToEnd(depsFor({}));
    expect(report.address).toBe(FKEY);
    const totals = report.sections.find((s) => s.kind === "totals");
    expect(totals?.kind === "totals" && totals.tradeCount).toBeGreaterThanOrEqual(1);
    expect(report.coverage).toBeDefined();
    expect(report.coverage?.transactions).toBe(3);
    // Protects (D-036): the committed sample has fewer than MIN_SAMPLE_SIZE wallets, so the report carries no rank.
    const artifact = loadSample();
    if (!artifact.available) throw new Error("committed sample missing");
    expect(artifact.sample.sampleSize).toBe(59);
    expect(artifact.sample.sampleSize).toBeLessThan(100);
    expect(report.sections.some((s) => s.kind === "percentile")).toBe(false);
    expect(report.extras?.percentileBars ?? []).toEqual([]);
    expect(Object.keys(report.metrics ?? {}).some((k) => k.startsWith("percentile."))).toBe(false);
    const lines = Object.values(report.punchlines ?? {}).flat();
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((l) => l.text.trim().length > 0)).toBe(true);
    expect(diagnostics.calls.helius).toBeGreaterThan(0);
    expect(diagnostics.calls.coingecko).toBeGreaterThan(0);
    expect(diagnostics.stages.map((s) => s.name)).toEqual(
      expect.arrayContaining(["classify", "fetch-events", "normalize", "price", "metrics", "render"]),
    );
  });

  it("shows the placeholder percentile outside production and hides it in production (D-014)", async () => {
    // Protects: a placeholder sample never reaches a production user.
    const dev = (await runToEnd(depsFor({ NODE_ENV: "development" }, false, placeholderSample))).report;
    const prod = (await runToEnd(depsFor({ NODE_ENV: "production" }, false, placeholderSample))).report;
    const devPct = dev.sections.find((s) => s.kind === "percentile");
    const prodPct = prod.sections.find((s) => s.kind === "percentile");
    expect(devPct?.kind === "percentile" && devPct.hidden).toBeFalsy();
    expect(prodPct?.kind === "percentile" && prodPct.hidden).toBe(true);
    expect(prod.extras?.percentileBars).toEqual([]);
    const slide = toSlideViewModel(prod).slides.find((s) => s.key === "percentile");
    expect(slide?.emptyText).not.toBeNull();
  });

  it("shows no rank in production from the committed 59-wallet sample (D-036)", async () => {
    const report = (await runToEnd(depsFor({ NODE_ENV: "production" }))).report;
    expect(report.sections.some((s) => s.kind === "percentile")).toBe(false);
    expect(report.extras?.percentileBars ?? []).toEqual([]);
    expect(Object.keys(report.metrics ?? {}).some((k) => k.startsWith("percentile."))).toBe(false);
    expect(toSlideViewModel(report).slides.some((x) => x.key === "percentile")).toBe(false);
  });

  it("shows a rank in production from a real sample of 100 wallets", async () => {
    const report = (await runToEnd(depsFor({ NODE_ENV: "production" }, false, realSample(100)))).report;
    const pct = report.sections.find((s) => s.kind === "percentile");
    expect(pct?.kind === "percentile" && pct.hidden).toBeFalsy();
    expect(pct?.kind === "percentile" && pct.placeholder).toBe(false);
    expect(pct?.kind === "percentile" && pct.sampleSize).toBe(100);
    expect((report.extras?.percentileBars ?? []).length).toBeGreaterThan(0);
  });

  it("hides the rank in production from a real sample of 99 wallets", async () => {
    const report = (await runToEnd(depsFor({ NODE_ENV: "production" }, false, realSample(99)))).report;
    expect(report.sections.some((s) => s.kind === "percentile")).toBe(false);
    expect(report.extras?.percentileBars ?? []).toEqual([]);
  });

  it("keeps the placeholder visible in production with the dev flag", async () => {
    const report = (await runToEnd(depsFor({ NODE_ENV: "production", ALLOW_PLACEHOLDER_PERCENTILE: "1" }, false, placeholderSample))).report;
    const pct = report.sections.find((s) => s.kind === "percentile");
    expect(pct?.kind === "percentile" && pct.hidden).toBeFalsy();
  });

  it("marks a parser outage in coverage and still prices the swaps", async () => {
    const { report } = await runToEnd(depsFor({}, true));
    expect(report.coverage?.parserOutage).toBe(true);
    expect(report.coverage?.unlabeledMonths).toBeGreaterThan(0);
    expect(report.coverage?.transactions).toBe(3);
  });

  it("resumes the fetch stage: a tiny step budget returns repeat until every month is done", async () => {
    const deps = depsFor({});
    let tick = 0;
    const slowDeps: JobDeps = {
      ...deps,
      now: () => NOW + (tick += 10),
      stages: createStages({ ...defaultStageDeps, stepBudgetMs: 1, makeHelius: () => createHeliusClient({ env: deps.env, fetchImpl: fakeHelius(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }), makeCoinGecko: (env, cache) => createCoinGeckoClient({ env, cache, fetchImpl: fakeCoinGecko(), sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW }) }),
    };
    const { jobId } = await startJob(FKEY, slowDeps);
    const seen: number[] = [];
    let state = await getJob(jobId, slowDeps);
    for (let i = 0; i < 80 && state?.status === "running"; i += 1) {
      state = await stepJob(jobId, slowDeps);
      const idx = (state.outputs["fetch-events"] as { monthIndex?: number } | undefined)?.monthIndex;
      if (idx !== undefined) seen.push(idx);
    }
    expect(state?.status).toBe("done");
    const distinct = new Set(seen);
    expect(distinct.size).toBeGreaterThan(2);
    const report = reportSchema.parse(await slowDeps.cache.get(reportKey(FKEY)));
    expect(report.coverage?.transactions).toBe(3);
  });
});
