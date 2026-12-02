import { beforeEach, describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { DEFAULT_LIMITS } from "@/lib/report/constants";
import { defaultStages, getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import { BudgetExceededError } from "@/lib/clients/fetch-with-budget";
import type { Stage, StageName } from "@/lib/report/types";

const ADDRESS = "11111111111111111111111111111111";
const names: readonly StageName[] = ["classify", "fetch-events", "normalize", "price", "metrics", "render"];

function makeStages(log: string[], overrides: Partial<Record<StageName, Stage["run"]>> = {}): readonly Stage[] {
  return names.map((name) => ({
    name,
    run: overrides[name] ?? (async () => {
      log.push(name);
      return { data: { [name]: true } };
    }),
  }));
}

function deps(cache: Cache, over: Partial<JobDeps> = {}): JobDeps {
  return {
    cache,
    mode: "memory",
    env: {},
    now: () => 1_700_000_000_000,
    stages: makeStages([]),
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
    ...over,
  };
}

async function code(p: Promise<unknown>): Promise<string> {
  const err = await p.catch((e: unknown) => e);
  return err instanceof ApiError ? err.code : `not-an-api-error:${String(err)}`;
}

describe("job model", () => {
  let cache: Cache;
  let currentJobId = "";
  beforeEach(() => {
    cache = createMemoryCache();
  });

  it("registers the six plan stages as stubs in order", () => {
    expect(defaultStages.map((s) => s.name)).toEqual(names);
  });

  it("startJob returns a random uuid not derived from the address", async () => {
    const a = await startJob(ADDRESS, deps(cache));
    const b = await startJob(ADDRESS, deps(cache));
    expect(a.jobId).toMatch(/^[0-9a-f-]{36}$/);
    expect(a.jobId).not.toBe(b.jobId);
    expect(a.jobId).not.toContain(ADDRESS.slice(0, 6));
    expect(a.state.status).toBe("running");
    expect(await cache.get(`job:${a.jobId}`)).not.toBeNull();
  });

  it("steps one stage at a time through to done", async () => {
    const log: string[] = [];
    const d = deps(cache, { stages: makeStages(log) });
    const { jobId } = await startJob(ADDRESS, d);
    for (let i = 0; i < names.length - 1; i += 1) {
      const s = await stepJob(jobId, d);
      expect(s.status).toBe("running");
      expect(s.progress.done).toBe(i + 1);
    }
    const last = await stepJob(jobId, d);
    expect(last.status).toBe("done");
    expect(log).toEqual([...names]);
    expect(last.diagnostics.stages.map((s) => s.name)).toEqual([...names]);
    expect(await cache.get(`lock:job:${jobId}`)).toBeNull();
  });

  it("a finished job is returned unchanged by further steps", async () => {
    const log: string[] = [];
    const d = deps(cache, { stages: makeStages(log) });
    const { jobId } = await startJob(ADDRESS, d);
    for (let i = 0; i < names.length; i += 1) await stepJob(jobId, d);
    const again = await stepJob(jobId, d);
    expect(again.status).toBe("done");
    expect(log).toHaveLength(names.length);
  });

  it("two concurrent steps run the stage once; the duplicate returns the current state", async () => {
    let runs = 0;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const stages = makeStages([], {
      classify: async () => {
        runs += 1;
        await gate;
        return {};
      },
    });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    const first = stepJob(jobId, d);
    const second = stepJob(jobId, d);
    const dup = await second;
    expect(dup.progress.done).toBe(0);
    release();
    const done = await first;
    expect(runs).toBe(1);
    expect(done.progress.done).toBe(1);
  });

  it("releases the lock and records a typed error when a stage fails", async () => {
    const stages = makeStages([], {
      price: async () => {
        throw new ApiError("BUDGET_EXHAUSTED");
      },
    });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    let s = await stepJob(jobId, d);
    s = await stepJob(jobId, d);
    s = await stepJob(jobId, d);
    s = await stepJob(jobId, d);
    expect(s.status).toBe("error");
    expect(s.error?.code).toBe("BUDGET_EXHAUSTED");
    expect(s.diagnostics.stages.at(-1)).toMatchObject({ name: "price", status: "error", error: { code: "BUDGET_EXHAUSTED" } });
    expect(await cache.get(`lock:job:${jobId}`)).toBeNull();
  });

  it("maps a per-job call-budget overflow to WALLET_TOO_LARGE, not STAGE_FAILED or BUDGET_EXHAUSTED (D-016)", async () => {
    const stages = makeStages([], {
      "fetch-events": async () => {
        throw new BudgetExceededError("helius", 300);
      },
    });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    let s = await stepJob(jobId, d);
    s = await stepJob(jobId, d);
    expect(s.status).toBe("error");
    expect(s.error?.code).toBe("WALLET_TOO_LARGE");
    expect(s.error?.message).toBe("This wallet has more activity than we can process right now.");
    expect(s.error?.message).not.toContain("helius");
  });

  it("a step whose lease was taken over does not delete the other holder's lock", async () => {
    const stages = makeStages([], {
      classify: async () => {
        // The lease expired mid-step and another poll claimed the stage with its own token.
        await cache.set(`lock:job:${currentJobId}`, "other-holder-token");
        return {};
      },
    });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    currentJobId = jobId;
    await stepJob(jobId, d);
    expect(await cache.get(`lock:job:${jobId}`)).toBe("other-holder-token");
  });

  it("an unexpected error is recorded with a generic message, not the raw text", async () => {
    const stages = makeStages([], {
      classify: async () => {
        throw new Error("secret=abc123 leaked");
      },
    });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    const s = await stepJob(jobId, d);
    expect(s.status).toBe("error");
    expect(JSON.stringify(s)).not.toContain("abc123");
  });

  it("a stage may skip, and the skip is recorded", async () => {
    const stages = makeStages([], { price: async () => ({ status: "skipped" }) });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    let s = await stepJob(jobId, d);
    for (let i = 0; i < 3; i += 1) s = await stepJob(jobId, d);
    expect(s.diagnostics.stages.find((x) => x.name === "price")?.status).toBe("skipped");
  });

  it("an unknown job id is JOB_NOT_FOUND", async () => {
    expect(await code(stepJob("nope", deps(cache)))).toBe("JOB_NOT_FOUND");
    expect(await getJob("nope", deps(cache))).toBeNull();
  });

  it("stores a validated report from the render stage under report:{address}:2026", async () => {
    const report = { address: ADDRESS, year: 2026, generatedAt: "2026-12-01T00:00:00.000Z", sections: [] };
    const stages = makeStages([], { render: async () => ({ report }) });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    for (let i = 0; i < names.length; i += 1) await stepJob(jobId, d);
    expect(await cache.get(`report:${ADDRESS}:2026`)).toEqual(report);
  });

  it("fails the job when render produces an invalid report", async () => {
    const stages = makeStages([], { render: async () => ({ report: { nope: true } }) });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    let s = await stepJob(jobId, d);
    for (let i = 0; i < 5; i += 1) s = await stepJob(jobId, d);
    expect(s.status).toBe("error");
  });

  it("a cached report short-circuits to a finished job and spends nothing", async () => {
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS });
    const log: string[] = [];
    const d = deps(cache, { stages: makeStages(log) });
    const { state } = await startJob(ADDRESS, d);
    expect(state.status).toBe("done");
    expect(state.cached).toBe(true);
    expect(log).toEqual([]);
  });

  it("counts CoinGecko calls reported by a stage into the daily breaker", async () => {
    const stages = makeStages([], { price: async () => ({ calls: { coingecko: 7 }, credits: { coingecko: 7 } }) });
    const d = deps(cache, { stages });
    const { jobId } = await startJob(ADDRESS, d);
    let s = await stepJob(jobId, d);
    for (let i = 0; i < 3; i += 1) s = await stepJob(jobId, d);
    expect(s.diagnostics.calls.coingecko).toBe(7);
    expect(s.diagnostics.credits.coingecko).toBe(7);
    const day = new Date(1_700_000_000_000).toISOString().slice(0, 10);
    expect(await cache.get(`breaker:cg:${day}`)).toBe(7);
  });
});

describe("job guards", () => {
  it("JOBS_UNAVAILABLE on Vercel in memory mode", async () => {
    const d = deps(createMemoryCache(), { env: { VERCEL: "1" }, mode: "memory" });
    expect(await code(startJob(ADDRESS, d))).toBe("JOBS_UNAVAILABLE");
  });

  it("jobs run on Vercel with Redis", async () => {
    const d = deps(createMemoryCache(), { env: { VERCEL: "1" }, mode: "redis" });
    expect((await startJob(ADDRESS, d)).state.status).toBe("running");
  });

  it("jobs run locally in memory mode (tests, no VERCEL)", async () => {
    expect((await startJob(ADDRESS, deps(createMemoryCache()))).state.status).toBe("running");
  });

  it("CACHE_UNAVAILABLE propagates from the readiness ping", async () => {
    const { CacheUnavailableError } = await import("@/lib/cache/errors");
    const d = deps(createMemoryCache(), {
      mode: "redis",
      ensureReady: async () => {
        throw new CacheUnavailableError();
      },
    });
    const err = await startJob(ADDRESS, d).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CacheUnavailableError);
  });

  it("BUDGET_EXHAUSTED for new wallets when the breaker has tripped, but cached reports still serve", async () => {
    const cache = createMemoryCache();
    const limits = { ...DEFAULT_LIMITS, dailyCoingeckoCallBudget: 10, judgingWeekReserve: 0 };
    const now = 1_700_000_000_000;
    const day = new Date(now).toISOString().slice(0, 10);
    await cache.set(`breaker:cg:${day}`, 10);
    const d = deps(cache, { limits });
    expect(await code(startJob(ADDRESS, d))).toBe("BUDGET_EXHAUSTED");
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS });
    expect((await startJob(ADDRESS, d)).state.status).toBe("done");
  });

  it("demo wallets are exempt from the breaker", async () => {
    const cache = createMemoryCache();
    const limits = { ...DEFAULT_LIMITS, dailyCoingeckoCallBudget: 10, judgingWeekReserve: 0, demoWallets: [ADDRESS] };
    const day = new Date(1_700_000_000_000).toISOString().slice(0, 10);
    await cache.set(`breaker:cg:${day}`, 999);
    expect((await startJob(ADDRESS, deps(cache, { limits }))).state.status).toBe("running");
  });
});
