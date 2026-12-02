import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { DEFAULT_LIMITS, LOCK_TTL_SECONDS, jobKey, lockKey } from "@/lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "@/lib/report/job";
import type { Stage, StageName } from "@/lib/report/types";

// Audit items 3 and 4 (docs/research/test-audit.md R4): lease expiry and the error-state short circuit.
// The clock is injected into both the cache and the job deps; no real timers.

const ADDRESS = "11111111111111111111111111111111";
const T0 = 1_700_000_000_000;
const names: readonly StageName[] = ["classify", "fetch-events", "normalize", "price", "metrics", "render"];

interface Harness {
  readonly deps: JobDeps;
  readonly cache: ReturnType<typeof createMemoryCache>;
  readonly advance: (seconds: number) => void;
  readonly runs: string[];
  readonly providerCalls: () => number;
}

function harness(overrides: Partial<Record<StageName, Stage["run"]>> = {}): Harness {
  let clock = T0;
  const now = (): number => clock;
  const cache = createMemoryCache({ now });
  const runs: string[] = [];
  let providerCalls = 0;
  // A stand-in provider: every stage that "calls out" goes through this counter.
  const fakeFetch = async (): Promise<Response> => {
    providerCalls += 1;
    return new Response("{}", { status: 200 });
  };
  const stages: readonly Stage[] = names.map((name) => ({
    name,
    run:
      overrides[name] ??
      (async () => {
        runs.push(name);
        await fakeFetch();
        return { data: { [name]: true } };
      }),
  }));
  const deps: JobDeps = {
    cache,
    mode: "memory",
    env: {},
    now,
    stages,
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
  };
  return {
    deps,
    cache,
    advance: (seconds) => {
      clock += seconds * 1000;
    },
    runs,
    providerCalls: () => providerCalls,
  };
}

describe("job lease expiry (audit-3)", () => {
  it("audit-3: a lease still inside LOCK_TTL_SECONDS blocks the next step; one second past it is reclaimed and the stage advances once", async () => {
    const h = harness();
    const { jobId } = await startJob(ADDRESS, h.deps);

    // A crashed holder: the lock is set and never released.
    const claimed = await h.cache.setIfAbsent(lockKey(jobId), "crashed-holder-token", LOCK_TTL_SECONDS);
    expect(claimed).toBe(true);

    h.advance(LOCK_TTL_SECONDS - 1);
    const blocked = await stepJob(jobId, h.deps);
    expect(blocked.progress.done).toBe(0);
    expect(h.runs).toEqual([]);
    expect(h.providerCalls()).toBe(0);
    expect(await h.cache.get(lockKey(jobId))).toBe("crashed-holder-token");

    h.advance(2);
    const reclaimed = await stepJob(jobId, h.deps);
    expect(reclaimed.status).toBe("running");
    expect(reclaimed.progress.done).toBe(1);
    expect(h.runs).toEqual(["classify"]);
    expect(h.providerCalls()).toBe(1);
    // The new holder released its own lease at the end of the step.
    expect(await h.cache.get(lockKey(jobId))).toBeNull();
  });

  it("audit-3: the holder whose lease expired mid-step loses it; the next step reclaims, and the stale holder does not delete the new lock", async () => {
    const holder: { release: () => void; started: () => void } = { release: () => undefined, started: () => undefined };
    const gate = new Promise<void>((resolve) => {
      holder.release = resolve;
    });
    const started = new Promise<void>((resolve) => {
      holder.started = resolve;
    });
    let slowRuns = 0;
    const h = harness({
      classify: async () => {
        slowRuns += 1;
        holder.started();
        await gate;
        return { data: { classify: true } };
      },
    });
    const { jobId } = await startJob(ADDRESS, h.deps);

    const slow = stepJob(jobId, h.deps);
    await started;
    expect(slowRuns).toBe(1);
    expect(await h.cache.get(lockKey(jobId))).not.toBeNull();

    // The first holder is stuck past its lease.
    h.advance(LOCK_TTL_SECONDS + 1);
    expect(await h.cache.get(lockKey(jobId))).toBeNull();

    // A second poll claims the stage and takes the lock. Its own stage is gated by the same promise, so plant its token directly
    // to observe that the first holder's release does not remove it.
    const claimed = await h.cache.setIfAbsent(lockKey(jobId), "second-holder-token", LOCK_TTL_SECONDS);
    expect(claimed).toBe(true);

    holder.release();
    await slow;
    expect(await h.cache.get(lockKey(jobId))).toBe("second-holder-token");
  });

  it("audit-3: after the lease expires a crashed step is retried until the job is done, each stage run exactly once", async () => {
    const h = harness();
    const { jobId } = await startJob(ADDRESS, h.deps);
    await h.cache.setIfAbsent(lockKey(jobId), "crashed-holder-token", LOCK_TTL_SECONDS);
    h.advance(LOCK_TTL_SECONDS + 1);
    let state = await stepJob(jobId, h.deps);
    for (let i = 0; i < names.length && state.status === "running"; i += 1) state = await stepJob(jobId, h.deps);
    expect(state.status).toBe("done");
    expect(h.runs).toEqual([...names]);
    expect(h.providerCalls()).toBe(names.length);
  });
});

describe("job in error state (audit-4)", () => {
  it("audit-4: a failed job is returned unchanged by further steps and spends nothing", async () => {
    const h = harness({
      price: async () => {
        throw new Error("provider exploded with https://example.test/?key=SECRET");
      },
    });
    const { jobId } = await startJob(ADDRESS, h.deps);
    let state = await stepJob(jobId, h.deps);
    for (let i = 0; i < names.length && state.status === "running"; i += 1) state = await stepJob(jobId, h.deps);
    expect(state.status).toBe("error");
    expect(state.error?.code).toBe("STAGE_FAILED");
    expect(JSON.stringify(state)).not.toContain("SECRET");

    const callsBefore = h.providerCalls();
    const runsBefore = [...h.runs];
    const stored = await getJob(jobId, h.deps);
    h.advance(LOCK_TTL_SECONDS * 10);

    const again = await stepJob(jobId, h.deps);
    const thrice = await stepJob(jobId, h.deps);

    expect(again).toEqual(state);
    expect(thrice).toEqual(state);
    expect(await h.cache.get(jobKey(jobId))).toEqual(stored);
    expect(h.providerCalls()).toBe(callsBefore);
    expect(h.runs).toEqual(runsBefore);
    // It never even claimed a lease.
    expect(await h.cache.get(lockKey(jobId))).toBeNull();
  });
});
