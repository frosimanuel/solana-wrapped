import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { ProviderHttpError } from "@/lib/clients/errors";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { HeliusError, createHeliusClient } from "@/lib/clients/helius";
import { DEFAULT_LIMITS } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { fetchWalletTransactions, monthCacheKey } from "@/lib/report/stages/helius-fetch";
import { createStages, defaultStageDeps } from "@/lib/report/stages/pipeline";
import type { JobState } from "@/lib/report/types";

// Audit item 5 (docs/research/test-audit.md R3): a failure of getTransactionsForAddress must fail the
// fetch-events stage with a typed error and must not leave a finished month in the cache.
// Error shapes: fixtures/helius/rpc-error-limit-1001.json (HTTP 200 with `error`), HTTP 5xx and HTTP 429
// (the budgeted fetch retries 3 times, then the client throws ProviderHttpError).

const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const NOW = Date.UTC(2026, 3, 10, 12); // 2026-04-10: months 2026-01..2026-04
const MONTHS = ["2026-01", "2026-02", "2026-03", "2026-04"] as const;
const rpcError = JSON.parse(readFileSync("fixtures/helius/rpc-error-limit-1001.json", "utf8")) as unknown;

type Mode = "rpc-error" | "http-503" | "http-429";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

interface Fake {
  readonly impl: FetchImpl;
  readonly calls: { method: string; gte: number | null }[];
}

/** Succeeds with an empty page for months before `failFrom`, fails with `mode` from that month on. */
function fakeHelius(mode: Mode, failFromSeconds: number): Fake {
  const calls: { method: string; gte: number | null }[] = [];
  const impl: FetchImpl = async (input, init) => {
    const body = JSON.parse(String(init?.body ?? "null")) as { method?: string; params?: unknown[] };
    const url = String(input);
    if (url.includes("parsed-events")) return json([]);
    if (body.method === "getAccountInfo") {
      return json({ jsonrpc: "2.0", id: 1, result: { value: { owner: "11111111111111111111111111111111", executable: false, lamports: 1 } } });
    }
    const config = (body.params?.[1] ?? {}) as { filters?: { blockTime?: { gte?: number } } };
    const gte = config.filters?.blockTime?.gte ?? null;
    calls.push({ method: body.method ?? "?", gte });
    const shouldFail = gte !== null && gte >= failFromSeconds;
    if (!shouldFail) return json({ jsonrpc: "2.0", id: 1, result: { data: [], paginationToken: null } });
    if (mode === "rpc-error") return json(rpcError, 200);
    if (mode === "http-503") return json({ error: "unavailable" }, 503);
    return json({ error: "rate limited" }, 429);
  };
  return { impl, calls };
}

function client(fake: Fake): ReturnType<typeof createHeliusClient> {
  return createHeliusClient({ env: { HELIUS_API_KEY: "test-key" }, fetchImpl: fake.impl, sleep: async () => {}, requestsPerSecond: 1000, now: () => NOW });
}

function monthKey(month: string): string {
  return monthCacheKey(WALLET, month);
}

async function cachedMonths(cache: ReturnType<typeof createMemoryCache>): Promise<string[]> {
  const present: string[] = [];
  for (const m of MONTHS) {
    if ((await cache.get(monthKey(m))) !== null) present.push(m);
  }
  return present;
}

const FEB = Date.UTC(2026, 1, 1) / 1000;
const JAN = Date.UTC(2026, 0, 1) / 1000;

const cases: readonly { readonly mode: Mode; readonly check: (err: unknown) => void }[] = [
  {
    mode: "rpc-error",
    check: (err) => {
      expect(err).toBeInstanceOf(HeliusError);
      expect((err as HeliusError).code).toBe(-32602);
      expect((err as HeliusError).method).toBe("getTransactionsForAddress");
    },
  },
  {
    mode: "http-503",
    check: (err) => {
      expect(err).toBeInstanceOf(ProviderHttpError);
      expect((err as ProviderHttpError).status).toBe(503);
    },
  },
  {
    mode: "http-429",
    check: (err) => {
      expect(err).toBeInstanceOf(ProviderHttpError);
      expect((err as ProviderHttpError).status).toBe(429);
    },
  },
];

// These walk oldest first on purpose: "a failure from February keeps January cached" needs January read before February.
describe("fetchWalletTransactions provider failures (audit-5)", () => {
  for (const { mode, check } of cases) {
    it(`audit-5: ${mode} on the first month rejects with a typed error and caches no month`, async () => {
      const fake = fakeHelius(mode, JAN);
      const cache = createMemoryCache({ now: () => NOW });
      const err = await fetchWalletTransactions(WALLET, { client: client(fake), cache, now: () => NOW }, { keep: "oldest" }).catch((e: unknown) => e);
      check(err);
      expect(await cachedMonths(cache)).toEqual([]);
      expect(JSON.stringify((err as Error).message)).not.toContain("test-key");
    });

    it(`audit-5: ${mode} mid-history (from February) keeps January cached and never caches February or later`, async () => {
      const fake = fakeHelius(mode, FEB);
      const cache = createMemoryCache({ now: () => NOW });
      const err = await fetchWalletTransactions(WALLET, { client: client(fake), cache, now: () => NOW }, { keep: "oldest" }).catch((e: unknown) => e);
      check(err);
      // January was fully fetched before the failure, so it is the only month allowed in the cache.
      expect(await cachedMonths(cache)).toEqual(["2026-01"]);
    });
  }

  it("audit-5: a 429 spends exactly 1 call plus 3 retries on the failing month before giving up", async () => {
    const fake = fakeHelius("http-429", JAN);
    const cache = createMemoryCache({ now: () => NOW });
    await fetchWalletTransactions(WALLET, { client: client(fake), cache, now: () => NOW }, { keep: "oldest" }).catch(() => undefined);
    expect(fake.calls).toHaveLength(4);
    expect(new Set(fake.calls.map((c) => c.gte))).toEqual(new Set([JAN]));
  });
});

describe("fetch-events stage provider failures (audit-5)", () => {
  async function runJob(mode: Mode): Promise<{ state: JobState; cache: ReturnType<typeof createMemoryCache>; fake: Fake }> {
    const fake = fakeHelius(mode, JAN);
    const cache = createMemoryCache({ now: () => NOW });
    const deps: JobDeps = {
      cache,
      mode: "memory",
      env: { HELIUS_API_KEY: "test-key", COINGECKO_API_KEY: "test-key", NODE_ENV: "development" },
      now: () => NOW,
      stages: createStages({ ...defaultStageDeps, makeHelius: () => client(fake) }),
      limits: DEFAULT_LIMITS,
      ensureReady: async () => undefined,
    };
    const { jobId } = await startJob(WALLET, deps);
    let state = (await getJob(jobId, deps)) as JobState;
    for (let i = 0; i < 20 && state.status === "running"; i += 1) state = await stepJob(jobId, deps);
    return { state, cache, fake };
  }

  for (const mode of ["rpc-error", "http-503", "http-429"] as const) {
    it(`audit-5: ${mode} ends the job in error with STAGE_FAILED at fetch-events, and no month is cached`, async () => {
      const { state, cache } = await runJob(mode);
      expect(state.status).toBe("error");
      expect(state.error?.code).toBe("STAGE_FAILED");
      expect(state.diagnostics.stages.at(-1)).toMatchObject({ name: "fetch-events", status: "error" });
      expect(state.progress.done).toBe(1);
      expect(await cachedMonths(cache)).toEqual([]);
      expect(JSON.stringify(state)).not.toContain("test-key");
    });
  }
});
