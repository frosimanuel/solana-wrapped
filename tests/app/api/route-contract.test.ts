import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Stage } from "@/lib/report/types";

const state = vi.hoisted(() => ({
  fetchCalls: 0,
  names: ["classify", "fetch-events", "normalize", "price", "metrics", "render"] as const,
}));

vi.mock("@/lib/report/stages/pipeline", () => ({
  createStages: (): readonly Stage[] =>
    state.names.map((name) => ({
      name,
      async run() {
        if (name === "fetch-events") {
          state.fetchCalls += 1;
          if (state.fetchCalls === 1) return { data: { kept: 120, monthIndex: 2 }, repeat: true };
          return { data: { kept: 300, monthIndex: 5 } };
        }
        if (name === "normalize") return { data: { events: 280, swaps: 90 } };
        if (name === "price") return { data: { mints: ["a", "b", "c"], fetched: ["a", "b"], nextMint: 2 }, repeat: false };
        return { data: { ok: true } };
      },
    })),
}));

import { POST as start } from "@/app/api/report/start/route";
import { GET as getReport } from "@/app/api/report/[id]/route";
import { POST as step } from "@/app/api/report/[id]/step/route";
import { POST as share } from "@/app/api/share/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { lockKey, reportKey } from "@/lib/report/constants";

const ADDRESS = "11111111111111111111111111111111";
const REPORT = {
  address: ADDRESS,
  year: 2026,
  generatedAt: "2026-12-01T12:00:00Z",
  sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 3, realizedPnlUsd: 10 }],
};

function post(url: string, body: unknown): Request {
  return new Request(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}
function ctx(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

interface StepBody {
  status: string;
  retryAfterMs?: number;
  progress: { stage: string | null; current: string | null; counts?: Record<string, number> };
}

let cache: Cache;
beforeEach(() => {
  state.fetchCalls = 0;
  // D-035: a live job needs both provider keys, so a test that starts one declares them (dummy values, never sent).
  process.env.HELIUS_API_KEY = "test-helius-key";
  process.env.COINGECKO_API_KEY = "test-coingecko-key";
  cache = createMemoryCache();
  setCacheForTesting(cache, "memory");
});
afterEach(() => {
  delete process.env.HELIUS_API_KEY;
  delete process.env.COINGECKO_API_KEY;
  resetCacheForTesting();
});

describe("route contract for the UI lane", () => {
  it("adds retryAfterMs when a stage repeats and when the lease is held", async () => {
    const { jobId } = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId)); // classify
    const repeated = (await (await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId))).json()) as StepBody;
    expect(repeated.status).toBe("running");
    expect(typeof repeated.retryAfterMs).toBe("number");

    await cache.setIfAbsent(lockKey(jobId), 1, 30);
    const leased = (await (await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId))).json()) as StepBody;
    expect(leased.retryAfterMs).toBe(1500);
  });

  it("reports numbers from partial stage state in progress.counts", async () => {
    const { jobId } = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId));
    const afterFetch = (await (await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId))).json()) as StepBody;
    expect(afterFetch.progress.counts).toMatchObject({ transactions: 120, months: 2 });
    expect(afterFetch.progress.stage).toBe("fetch-events");
    await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId));
    const afterNormalize = (await (await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId))).json()) as StepBody;
    expect(afterNormalize.progress.counts).toMatchObject({ transactions: 300, swaps: 90 });
    const afterPrice = (await (await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId))).json()) as StepBody;
    expect(afterPrice.progress.counts).toMatchObject({ tokens: 2 });
  });

  it("gives a cached address read a jobId that POST /api/share accepts", async () => {
    await cache.set(reportKey(ADDRESS), REPORT);
    const res = await getReport(new Request("http://localhost"), ctx(ADDRESS));
    const body = (await res.json()) as { jobId: string; report: unknown };
    expect(body.jobId).toMatch(/^[0-9a-f-]{36}$/);
    const again = (await (await getReport(new Request("http://localhost"), ctx(ADDRESS))).json()) as { jobId: string };
    expect(again.jobId).toBe(body.jobId);
    const shared = await share(post("/api/share", { jobId: body.jobId }));
    expect(shared.status).toBe(200);
    expect(((await shared.json()) as { shareId: string }).shareId).toBeTruthy();
  });
});
