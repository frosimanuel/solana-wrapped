import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createHeliusClient } from "@/lib/clients/helius";
import { DEFAULT_LIMITS } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { MAX_CACHE_REQUEST_BYTES } from "@/lib/cache/errors";
import { LABEL_CONCURRENCY, MAX_FETCH_CALLS_PER_STEP, MAX_HISTORY_TX_CAP } from "@/lib/report/stages/helius-fetch";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import type { JobState } from "@/lib/report/types";

// Busy-wallet lane (review R3): wallets with ~1,000 transactions a month failed in fetch-events with CACHE_UNAVAILABLE or
// STAGE_FAILED. These tests build a realistic busy month from the committed Helius fixtures (real jsonParsed full
// transactions and real Parsed Events entries, cloned under fresh signatures) and measure what the stage writes to the
// cache and how long one step runs on a clock that advances like the live providers do.

const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const NOW = Date.UTC(2026, 1, 10, 12); // 2026-02-10: January is finalized and cacheable, February is current.
const JAN = Date.UTC(2026, 0, 1) / 1000;
/** Upstash's documented max request size (docs/research/hosting-limits-2026-12-01.md). */
const UPSTASH_MAX_REQUEST_BYTES = 10 * 1024 * 1024;
/** Measured live (helius probe 2026-12-01): a 1,000-row full page takes about 1 s; a 60-signature parse about 1 s. */
const PAGE_MS = 1_500;
const PARSE_MS = 1_100;
/** No step may run past this, so the 60 s platform limit is never reached. */
const STEP_CEILING_MS = 45_000;

function load(name: string): unknown {
  return JSON.parse(readFileSync(`fixtures/helius/${name}`, "utf8"));
}

/** The wallet's own pump.fun swaps: signed, so each one needs a Parsed Events label. */
const SIGNED_TEMPLATES = (load("hq48-pumpswap-full.json") as { result: { data: Record<string, unknown>[] } }).result.data;
/** Those plus airdrops and third-party transfers into the wallet (unsigned: no label call). */
const MIXED_TEMPLATES = [
  ...SIGNED_TEMPLATES,
  ...(load("hq48-balancechanged-airdrops-full.json") as { result: { data: Record<string, unknown>[] } }).result.data,
];
const PARSED_TEMPLATES = load("hq48-pumpswap-parsed-events.json") as Record<string, unknown>[];

function signatureFor(i: number): string {
  // 88 base58 characters, like a real signature.
  return `${String(i).padStart(8, "1")}${"5".repeat(80)}`.replace(/0/g, "z");
}

/** `count` transactions spread over January, cloned from real fixtures under fresh signatures and times. */
function busyMonth(count: number, templates: readonly Record<string, unknown>[]): Record<string, unknown>[] {
  const span = 31 * 86400 - 1;
  return Array.from({ length: count }, (_, i) => {
    const tx = structuredClone(templates[i % templates.length]) as {
      slot: number;
      blockTime: number;
      transaction: { signatures: string[] };
    };
    tx.transaction.signatures = [signatureFor(i)];
    tx.blockTime = JAN + Math.floor((i * span) / count);
    tx.slot = 400_000_000 + i;
    return tx as unknown as Record<string, unknown>;
  });
}

interface Clock {
  ms: number;
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}

/** Helius over HTTP: getTransactionsForAddress pages `all` ascending; Parsed Events labels every signature asked. */
function fakeHelius(all: readonly Record<string, unknown>[], clock: Clock): { impl: FetchImpl; pages: number; parses: number } {
  const counters = { pages: 0, parses: 0 };
  const impl: FetchImpl = async (input, init) => {
    const url = String(input);
    if (url.includes("parsed-events")) {
      counters.parses += 1;
      clock.ms += PARSE_MS;
      const body = JSON.parse(String(init?.body ?? "{}")) as { transactions: string[] };
      return json(
        body.transactions.map((signature, i) => ({ ...(structuredClone(PARSED_TEMPLATES[i % PARSED_TEMPLATES.length]) as object), signature })),
      );
    }
    const body = JSON.parse(String(init?.body ?? "null")) as { method?: string; params?: unknown[] };
    if (body.method === "getAccountInfo") {
      return json({ jsonrpc: "2.0", id: 1, result: { value: { owner: "11111111111111111111111111111111", executable: false, lamports: 1 } } });
    }
    if (body.method === "getAssetBatch") return json({ jsonrpc: "2.0", id: 1, result: [] });
    counters.pages += 1;
    clock.ms += PAGE_MS;
    const config = (body.params?.[1] ?? {}) as { limit: number; paginationToken?: string; filters?: { blockTime?: { gte?: number; lte?: number } } };
    const gte = config.filters?.blockTime?.gte ?? 0;
    const lte = config.filters?.blockTime?.lte ?? Number.MAX_SAFE_INTEGER;
    const inRange = all.filter((tx) => (tx.blockTime as number) >= gte && (tx.blockTime as number) <= lte);
    const offset = config.paginationToken === undefined ? 0 : Number(config.paginationToken);
    const data = inRange.slice(offset, offset + config.limit);
    return json({ jsonrpc: "2.0", id: 1, result: { data, paginationToken: String(offset + data.length) } });
  };
  return Object.assign(counters, { impl });
}

/** A memory cache that records the serialized size of every value written, like the Redis adapter would send it. */
function sizingCache(clock: Clock): { cache: Cache; sizes: Map<string, number> } {
  const inner = createMemoryCache({ now: () => clock.ms });
  const sizes = new Map<string, number>();
  const cache: Cache = {
    get: (key) => inner.get(key),
    async set(key, value, ttl) {
      sizes.set(key, Math.max(sizes.get(key) ?? 0, Buffer.byteLength(JSON.stringify(value))));
      await inner.set(key, value, ttl);
    },
    delete: (key) => inner.delete(key),
    setIfAbsent: (key, value, ttl) => inner.setIfAbsent(key, value, ttl),
    increment: (key, ttl, amount) => inner.increment(key, ttl, amount),
  };
  return { cache, sizes };
}

interface Run {
  readonly state: JobState;
  readonly sizes: Map<string, number>;
  readonly stepMs: readonly { readonly stage: string; readonly ms: number }[];
  readonly calls: { readonly pages: number; readonly parses: number };
  /** The normalized January events the stage stored for the next stage. */
  readonly januaryEvents: unknown;
  /** Month page and label blobs still in the cache after the stage (they must be cleaned up). */
  readonly fetchBlobsLeft: number;
  /** Helius calls (pages plus parses) made by each fetch-events step. */
  readonly callsPerStep: readonly number[];
}

async function runFetchEvents(
  txCount: number,
  templates: readonly Record<string, unknown>[],
  stepBudgetMs: number = defaultStageDeps.stepBudgetMs,
  extraEnv: Readonly<Record<string, string>> = {},
): Promise<Run> {
  const clock: Clock = { ms: NOW };
  const helius = fakeHelius(busyMonth(txCount, templates), clock);
  const { cache, sizes } = sizingCache(clock);
  const deps: JobDeps = {
    cache,
    mode: "memory",
    env: { HELIUS_API_KEY: "test-key", COINGECKO_API_KEY: "test-key", NODE_ENV: "development", ...extraEnv },
    now: () => clock.ms,
    stages: createStages({
      ...defaultStageDeps,
      stepBudgetMs,
      makeHelius: () =>
        createHeliusClient({ env: { HELIUS_API_KEY: "test-key" }, fetchImpl: helius.impl, sleep: async () => {}, requestsPerSecond: 1000, now: () => clock.ms }),
    }),
    limits: { ...DEFAULT_LIMITS, dailyHeliusCallBudget: 100_000 },
    ensureReady: async () => undefined,
  };
  const { jobId } = await startJob(WALLET, deps);
  let state = (await getJob(jobId, deps)) as JobState;
  const stepMs: { stage: string; ms: number }[] = [];
  const callsPerStep: number[] = [];
  for (let i = 0; i < 80 && state.status === "running" && state.nextStage <= 1; i += 1) {
    const before = clock.ms;
    const callsBefore = helius.pages + helius.parses;
    const stage = state.progress.current ?? "?";
    state = await stepJob(jobId, deps);
    stepMs.push({ stage, ms: clock.ms - before });
    if (stage === "fetch-events") callsPerStep.push(helius.pages + helius.parses - callsBefore);
  }
  const januaryEvents = await cache.get(`job:${jobId}:events:2026-01`);
  let fetchBlobsLeft = 0;
  for (const key of sizes.keys()) if (key.includes(":fetch:") && (await cache.get(key)) !== null) fetchBlobsLeft += 1;
  return { state, sizes, stepMs, calls: { pages: helius.pages, parses: helius.parses }, januaryEvents, fetchBlobsLeft, callsPerStep };
}

function largest(sizes: Map<string, number>): { key: string; bytes: number } {
  let best = { key: "", bytes: 0 };
  for (const [key, bytes] of sizes) if (bytes > best.bytes) best = { key, bytes };
  return best;
}

describe("busy wallet: what fetch-events stores per step", () => {
  it("a 1,000-transaction month finishes fetch-events and never writes a cache value near Upstash's 10 MB request limit", async () => {
    const run = await runFetchEvents(1_000, MIXED_TEMPLATES);
    const top = largest(run.sizes);
    console.info(`[busy-wallet] 1,000 tx month: largest cache value ${top.bytes} bytes (${top.key.replace(WALLET, "<wallet>")})`);
    expect(run.state.error).toBeUndefined();
    expect(run.state.nextStage).toBeGreaterThan(1);
    // Slim entries: a busy month is well under a quarter of the limit (measured: under 1 MB).
    expect(top.bytes).toBeLessThan(UPSTASH_MAX_REQUEST_BYTES / 4);
  }, 30_000);

  it("a 5,000-transaction month (the per-wallet cap) keeps every step under 45 s and every value under the limit", async () => {
    const run = await runFetchEvents(5_000, SIGNED_TEMPLATES);
    const top = largest(run.sizes);
    const slowest = Math.max(...run.stepMs.map((s) => s.ms));
    console.info(
      `[busy-wallet] 5,000 tx month: largest cache value ${top.bytes} bytes (${top.key.replace(WALLET, "<wallet>")}); ` +
        `steps ${run.stepMs.map((s) => `${s.stage}:${s.ms}ms`).join(", ")}; calls ${run.calls.pages} pages + ${run.calls.parses} parses`,
    );
    expect(run.state.error).toBeUndefined();
    expect(run.state.nextStage).toBeGreaterThan(1);
    expect(slowest).toBeLessThanOrEqual(STEP_CEILING_MS);
    expect(top.bytes).toBeLessThan(UPSTASH_MAX_REQUEST_BYTES * 0.8);
    // Same paid volume as one uninterrupted pass.
    expect(run.calls.pages).toBe(7); // January: 5 full pages + the empty probe; February: 1.
  }, 60_000);

  it("a month split across many steps (pages and labels) gives the same events and the same calls as one pass", async () => {
    // A 3 s budget yields after every one to three calls, in the paging phase and in the labeling phase.
    const split = await runFetchEvents(2_500, MIXED_TEMPLATES, 3_000);
    const whole = await runFetchEvents(2_500, MIXED_TEMPLATES, 10 * 60_000);
    expect(split.stepMs.filter((s) => s.stage === "fetch-events").length).toBeGreaterThan(5);
    expect(whole.stepMs.filter((s) => s.stage === "fetch-events")).toHaveLength(1);
    expect(split.calls).toEqual(whole.calls);
    expect((split.januaryEvents as unknown[]).length).toBeGreaterThan(0);
    expect(split.januaryEvents).toEqual(whole.januaryEvents);
    const counters = (state: JobState): unknown => {
      const out = state.outputs["fetch-events"] as Record<string, unknown>;
      return [out.kept, out.parsedEventsCalls, out.monthsFetched, out.unlabeledMonths, out.droppedDust, out.droppedUntouched, out.truncated];
    };
    expect(counters(split.state)).toEqual(counters(whole.state));
    expect(split.state.diagnostics.calls.helius).toBe(whole.state.diagnostics.calls.helius);
    expect(split.state.diagnostics.credits.helius).toBe(whole.state.diagnostics.credits.helius);
    expect(split.fetchBlobsLeft).toBe(0);
  }, 60_000);
});

describe("busy wallet: the raised cap (D-091)", () => {
  function fetched(state: JobState): Record<string, unknown> {
    return state.outputs["fetch-events"] as Record<string, unknown>;
  }

  it("without BUSY_WALLET_TX_CAP a 6,000-transaction month still stops at 5,000, oldest first", async () => {
    const run = await runFetchEvents(6_000, MIXED_TEMPLATES);
    expect(run.state.error).toBeUndefined();
    expect(fetched(run.state).kept).toBe(5_000);
    expect(fetched(run.state).truncated).toBe(true);
    expect(fetched(run.state).cap).toBe(5_000);
  }, 60_000);

  it("BUSY_WALLET_TX_CAP=10000 reads a 10,000-transaction month whole: steps under 45 s and 150 calls, values under the limit", async () => {
    const run = await runFetchEvents(10_000, SIGNED_TEMPLATES, defaultStageDeps.stepBudgetMs, { BUSY_WALLET_TX_CAP: "10000" });
    const top = largest(run.sizes);
    const slowest = Math.max(...run.stepMs.map((s) => s.ms));
    console.info(
      `[busy-wallet] 10,000 tx month, cap 10,000: largest cache value ${top.bytes} bytes (${top.key.replace(WALLET, "<wallet>")}); ` +
        `steps ${run.stepMs.map((s) => `${s.stage}:${s.ms}ms`).join(", ")}; calls ${run.calls.pages} pages + ${run.calls.parses} parses; per step ${run.callsPerStep.join(",")}`,
    );
    expect(run.state.error).toBeUndefined();
    expect(run.state.nextStage).toBeGreaterThan(1);
    expect(fetched(run.state).cap).toBe(10_000);
    expect(fetched(run.state).kept).toBe(10_000);
    expect(fetched(run.state).truncated).toBe(false);
    expect(slowest).toBeLessThanOrEqual(STEP_CEILING_MS);
    expect(Math.max(...run.callsPerStep)).toBeLessThanOrEqual(MAX_FETCH_CALLS_PER_STEP + LABEL_CONCURRENCY);
    // The shared month cache may be refused for size (cacheMonth skips it, the month is fetched again next time). The
    // job's own blobs may not: a refused write there fails the stage.
    const jobBlobs = new Map([...run.sizes].filter(([key]) => key.startsWith("job:")));
    const topJob = largest(jobBlobs);
    console.info(`[busy-wallet] 10,000 tx month: largest job blob ${topJob.bytes} bytes (${topJob.key.replace(/job:[^:]+:/, "job:<id>:")})`);
    expect(topJob.bytes).toBeLessThan(MAX_CACHE_REQUEST_BYTES * 0.8);
    expect(run.fetchBlobsLeft).toBe(0);
  }, 120_000);

  it("at the highest cap (15,000) with no time limit, the call ceiling splits the month and every job blob stays small", async () => {
    const run = await runFetchEvents(15_000, SIGNED_TEMPLATES, 10 * 60_000, { BUSY_WALLET_TX_CAP: "99999" });
    const jobBlobs = new Map([...run.sizes].filter(([key]) => key.startsWith("job:")));
    const topJob = largest(jobBlobs);
    console.info(
      `[busy-wallet] 15,000 tx month, cap 15,000: largest job blob ${topJob.bytes} bytes (${topJob.key.replace(/job:[^:]+:/, "job:<id>:")}); ` +
        `calls ${run.calls.pages} pages + ${run.calls.parses} parses; per step ${run.callsPerStep.join(",")}`,
    );
    expect(run.state.error).toBeUndefined();
    expect(fetched(run.state).cap).toBe(MAX_HISTORY_TX_CAP);
    expect(fetched(run.state).kept).toBe(15_000);
    expect(run.callsPerStep.length).toBeGreaterThan(1);
    expect(Math.max(...run.callsPerStep)).toBeLessThanOrEqual(MAX_FETCH_CALLS_PER_STEP + LABEL_CONCURRENCY);
    expect(topJob.bytes).toBeLessThan(MAX_CACHE_REQUEST_BYTES * 0.8);
    expect(run.fetchBlobsLeft).toBe(0);
  }, 180_000);

  it("a raised cap keeps the old cap's events: the first 5,000 transactions read the same either way", async () => {
    const old = await runFetchEvents(6_000, MIXED_TEMPLATES);
    const raised = await runFetchEvents(6_000, MIXED_TEMPLATES, defaultStageDeps.stepBudgetMs, { BUSY_WALLET_TX_CAP: "20000" });
    expect(fetched(raised.state).kept).toBe(6_000);
    expect(fetched(raised.state).truncated).toBe(false);
    const oldEvents = old.januaryEvents as readonly { readonly signature: string }[];
    const raisedEvents = raised.januaryEvents as readonly { readonly signature: string }[];
    const oldSignatures = new Set(oldEvents.map((e) => e.signature));
    expect(oldEvents.length).toBeGreaterThan(0);
    expect(raisedEvents.filter((e) => oldSignatures.has(e.signature))).toEqual(oldEvents);
  }, 120_000);
});

