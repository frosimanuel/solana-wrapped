import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Stage, StageName } from "@/lib/report/types";

// The real pipeline needs provider keys; this file tests the route contract with stub stages.
vi.mock("@/lib/report/stages/pipeline", () => ({
  createStages: (): readonly Stage[] =>
    (["classify", "fetch-events", "normalize", "price", "metrics", "render"] as readonly StageName[]).map((name) => ({
      name,
      async run() {
        return { data: { stub: true } };
      },
    })),
}));
import { POST as start } from "@/app/api/report/start/route";
import { GET as getReport } from "@/app/api/report/[id]/route";
import { POST as step, maxDuration } from "@/app/api/report/[id]/step/route";
import { POST as share } from "@/app/api/share/route";
import { GET as getShare } from "@/app/api/share/[shareId]/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";

const ADDRESS = "11111111111111111111111111111111";

function post(url: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}
function ctx(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

let cache: Cache;
beforeEach(() => {
  cache = createMemoryCache();
  setCacheForTesting(cache, "memory");
  delete process.env.DEMO_WALLETS;
  // D-035: a live job needs both provider keys, so a test that starts one declares them (dummy values, never sent).
  process.env.HELIUS_API_KEY = "test-helius-key";
  process.env.COINGECKO_API_KEY = "test-coingecko-key";
  delete process.env.START_LIMIT_PER_HOUR;
  delete process.env.STEP_LIMIT_PER_HOUR;
  delete process.env.VERCEL;
});

describe("POST /api/report/start", () => {
  it("returns 202 with a jobId", async () => {
    const res = await start(post("/api/report/start", { address: ADDRESS }));
    expect(res.status).toBe(202);
    const body = (await res.json()) as { jobId: string };
    expect(body.jobId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("rejects a bad address with INVALID_ADDRESS and a plain message", async () => {
    const res = await start(post("/api/report/start", { address: "nope" }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("INVALID_ADDRESS");
    expect(body.error.message).toMatch(/Solana address/);
  });

  it("rejects a missing body with INVALID_INPUT", async () => {
    const res = await start(new Request("http://localhost/api/report/start", { method: "POST", body: "not json" }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("INVALID_INPUT");
  });

  it("rate limits per IP, honouring x-forwarded-for, with Retry-After", async () => {
    process.env.START_LIMIT_PER_HOUR = "2";
    const h = { "x-forwarded-for": "5.5.5.5, 1.1.1.1" };
    expect((await start(post("/api/report/start", { address: ADDRESS }, h))).status).toBe(202);
    expect((await start(post("/api/report/start", { address: ADDRESS }, h))).status).toBe(202);
    const blocked = await start(post("/api/report/start", { address: ADDRESS }, h));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).not.toBeNull();
    expect(((await blocked.json()) as { error: { code: string } }).error.code).toBe("RATE_LIMITED");
    const other = await start(post("/api/report/start", { address: ADDRESS }, { "x-forwarded-for": "6.6.6.6" }));
    expect(other.status).toBe(202);
  });

  it("a demo-listed wallet whose fixture is missing is limited like any other address (HIGH-1)", async () => {
    process.env.START_LIMIT_PER_HOUR = "1";
    process.env.DEMO_WALLETS = ADDRESS;
    process.env.DEMO_REPORT_DIR = "tests/does-not-exist";
    try {
      expect((await start(post("/api/report/start", { address: ADDRESS }))).status).toBe(202);
      expect((await start(post("/api/report/start", { address: ADDRESS }))).status).toBe(429);
    } finally {
      delete process.env.DEMO_REPORT_DIR;
    }
  });

  it("rejects a non-JSON content-type and an oversize body with INVALID_INPUT (LOW-3)", async () => {
    const text = await start(
      new Request("http://localhost/api/report/start", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ address: ADDRESS }),
      }),
    );
    expect(text.status).toBe(400);
    expect(((await text.json()) as { error: { code: string } }).error.code).toBe("INVALID_INPUT");
    const big = await start(post("/api/report/start", { address: ADDRESS, pad: "x".repeat(5000) }));
    expect(big.status).toBe(400);
    expect(((await big.json()) as { error: { code: string } }).error.code).toBe("INVALID_INPUT");
  });

  it("a second start for the same wallet returns the same job id (MEDIUM-1)", async () => {
    const a = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    const b = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    expect(b.jobId).toBe(a.jobId);
  });

  it("returns JOBS_UNAVAILABLE (503) on Vercel in memory mode", async () => {
    process.env.VERCEL = "1";
    const res = await start(post("/api/report/start", { address: ADDRESS }));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("JOBS_UNAVAILABLE");
  });

  it("returns BUDGET_EXHAUSTED when the daily breaker has tripped", async () => {
    const day = new Date().toISOString().slice(0, 10);
    await cache.set(`breaker:cg:${day}`, 1_000_000);
    const res = await start(post("/api/report/start", { address: ADDRESS }));
    expect(res.status).toBe(429);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("BUDGET_EXHAUSTED");
  });
});

describe("GET /api/report/[id] and POST step", () => {
  it("steps a job to done with the stub stages and exposes the state", async () => {
    const { jobId } = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    const first = await getReport(new Request("http://localhost"), ctx(jobId));
    expect(first.status).toBe(200);
    expect(((await first.json()) as { status: string }).status).toBe("running");

    let state: { status: string; progress: { done: number } } = { status: "running", progress: { done: 0 } };
    for (let i = 0; i < 6; i += 1) {
      const res = await step(post(`/api/report/${jobId}/step`, {}), ctx(jobId));
      expect(res.status).toBe(200);
      state = (await res.json()) as typeof state;
    }
    expect(state.status).toBe("done");
    expect(state).not.toHaveProperty("outputs");
  });

  it("returns JOB_NOT_FOUND (404) for unknown or malformed ids", async () => {
    const a = await getReport(new Request("http://localhost"), ctx("00000000-0000-4000-8000-000000000000"));
    expect(a.status).toBe(404);
    const b = await step(post("/api/report/x/step", {}), ctx("../etc"));
    expect(b.status).toBe(404);
    expect(((await b.json()) as { error: { code: string } }).error.code).toBe("JOB_NOT_FOUND");
  });

  it("serves a cached report by address even with no job", async () => {
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS, year: 2026, generatedAt: "x", sections: [] });
    const res = await getReport(new Request("http://localhost"), ctx(ADDRESS));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; report: { address: string } };
    expect(body.status).toBe("done");
    expect(body.report.address).toBe(ADDRESS);
  });

  it("does not serve a cached report that fails validation, and returns no jobId", async () => {
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS, year: 2025, generatedAt: "x", sections: [] });
    const res = await getReport(new Request("http://localhost"), ctx(ADDRESS));
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: { code: string }; jobId?: string };
    expect(body.error.code).toBe("JOB_NOT_FOUND");
    expect(body.jobId).toBeUndefined();
  });

  it("reading a cached report by address writes the job record and refreshes the report once, not on every read", async () => {
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS, year: 2026, generatedAt: "x", sections: [] });
    const writes: string[] = [];
    const original = cache.set.bind(cache);
    cache.set = async (key, value, ttl) => {
      writes.push(key);
      await original(key, value, ttl);
    };
    const a = (await (await getReport(new Request("http://localhost"), ctx(ADDRESS))).json()) as { jobId: string };
    await getReport(new Request("http://localhost"), ctx(ADDRESS));
    await getReport(new Request("http://localhost"), ctx(ADDRESS));
    expect(writes.filter((k) => k === `job:${a.jobId}`)).toHaveLength(1);
    expect(writes.filter((k) => k.startsWith("report:"))).toHaveLength(1);
  });

  it("serves cached reports by address on Vercel in memory mode", async () => {
    process.env.VERCEL = "1";
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS, year: 2026, generatedAt: "x", sections: [] });
    expect((await getReport(new Request("http://localhost"), ctx(ADDRESS))).status).toBe(200);
  });

  it("includes the report on a finished job", async () => {
    await cache.set(`report:${ADDRESS}:2026`, { address: ADDRESS, year: 2026, generatedAt: "x", sections: [] });
    const { jobId } = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    const body = (await (await getReport(new Request("http://localhost"), ctx(jobId))).json()) as { status: string; report?: unknown };
    expect(body.status).toBe("done");
    expect(body.report).toBeDefined();
  });

  it("rate limits steps per IP", async () => {
    process.env.STEP_LIMIT_PER_HOUR = "2";
    const { jobId } = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    expect((await step(post("/s", {}), ctx(jobId))).status).toBe(200);
    expect((await step(post("/s", {}), ctx(jobId))).status).toBe(200);
    const blocked = await step(post("/s", {}), ctx(jobId));
    expect(blocked.status).toBe(429);
  });

  it("exports maxDuration 60 on the step route", () => {
    expect(maxDuration).toBe(60);
  });
});

describe("share", () => {
  const report = {
    address: ADDRESS,
    year: 2026,
    generatedAt: "2026-12-01T00:00:00.000Z",
    sections: [
      { kind: "totals", provenance: { source: "helius", endpoint: "e" }, tradeCount: 12, realizedPnlUsd: 120.5 },
      {
        kind: "graveyard",
        provenance: { source: "coingecko", endpoint: "e" },
        tokens: [{ mint: "M1", symbol: "‮evil https://x.example", deathDate: "2026-11-24" }],
      },
    ],
  };

  async function finishedJob(): Promise<string> {
    await cache.set(`report:${ADDRESS}:2026`, report);
    const res = await start(post("/api/report/start", { address: ADDRESS }));
    return ((await res.json()) as { jobId: string }).jobId;
  }

  it("stores a server-derived, sanitized payload and serves it by share id", async () => {
    const jobId = await finishedJob();
    const res = await share(post("/api/share", { jobId }));
    expect(res.status).toBe(200);
    const { shareId } = (await res.json()) as { shareId: string };
    expect(shareId).toMatch(/^[A-Za-z0-9_-]{8,32}$/);
    const got = await getShare(new Request("http://localhost"), { params: Promise.resolve({ shareId }) });
    expect(got.status).toBe(200);
    const payload = (await got.json()) as { address: string; tradeCount: number; graveyard: { symbols: string[] } };
    expect(payload.address).toBe(ADDRESS);
    expect(payload.tradeCount).toBe(12);
    expect(payload.graveyard.symbols).toEqual(["evil"]);
  });

  it("R2-05: sharing the same report twice returns the same id, still served; another report gets its own", async () => {
    const jobId = await finishedJob();
    const first = ((await (await share(post("/api/share", { jobId }))).json()) as { shareId: string }).shareId;
    const second = ((await (await share(post("/api/share", { jobId }))).json()) as { shareId: string }).shareId;
    expect(second).toBe(first);
    expect((await getShare(new Request("http://localhost"), { params: Promise.resolve({ shareId: first }) })).status).toBe(200);
    // A newer report for the same wallet (a fresh generatedAt) is a different card and gets a different link.
    await cache.set(`report:${ADDRESS}:2026`, { ...report, generatedAt: "2026-12-02T00:00:00.000Z" });
    const third = ((await (await share(post("/api/share", { jobId }))).json()) as { shareId: string }).shareId;
    expect(third).not.toBe(first);
  });

  it("R2-05: an expired share behind the index gets a new id instead of a dead link", async () => {
    const jobId = await finishedJob();
    const first = ((await (await share(post("/api/share", { jobId }))).json()) as { shareId: string }).shareId;
    await cache.delete(`share:${first}`);
    const second = ((await (await share(post("/api/share", { jobId }))).json()) as { shareId: string }).shareId;
    expect(second).not.toBe(first);
    expect((await getShare(new Request("http://localhost"), { params: Promise.resolve({ shareId: second }) })).status).toBe(200);
  });

  it("ignores client-supplied numbers", async () => {
    const jobId = await finishedJob();
    const { shareId } = (await (await share(post("/api/share", { jobId, tradeCount: 999999 }))).json()) as { shareId: string };
    const payload = (await (await getShare(new Request("http://localhost"), { params: Promise.resolve({ shareId }) })).json()) as {
      tradeCount: number;
    };
    expect(payload.tradeCount).toBe(12);
  });

  it("rejects a missing jobId and an unknown job", async () => {
    expect((await share(post("/api/share", {}))).status).toBe(400);
    const res = await share(post("/api/share", { jobId: "00000000-0000-4000-8000-000000000000" }));
    expect(res.status).toBe(404);
  });

  it("refuses to share a job that has not finished", async () => {
    const { jobId } = (await (await start(post("/api/report/start", { address: ADDRESS }))).json()) as { jobId: string };
    const res = await share(post("/api/share", { jobId }));
    expect(res.status).toBe(409);
  });

  it("limits POST /api/share to 30 per hour per IP, in its own bucket (MEDIUM-2)", async () => {
    const jobId = await finishedJob();
    const h = { "x-forwarded-for": "7.7.7.7" };
    for (let i = 0; i < 30; i += 1) {
      expect((await share(post("/api/share", { jobId }, h))).status).toBe(200);
    }
    const blocked = await share(post("/api/share", { jobId }, h));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).not.toBeNull();
    expect(((await blocked.json()) as { error: { code: string } }).error.code).toBe("RATE_LIMITED");
    expect((await share(post("/api/share", { jobId }, { "x-forwarded-for": "8.8.8.8" }))).status).toBe(200);
  });

  it("rejects POST /api/share with a non-JSON content-type (LOW-3)", async () => {
    const res = await share(
      new Request("http://localhost/api/share", { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ jobId: "00000000-0000-4000-8000-000000000000" }) }),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("INVALID_INPUT");
  });

  it("returns 404 for an unknown share id", async () => {
    const res = await getShare(new Request("http://localhost"), { params: Promise.resolve({ shareId: "abcdefgh12" }) });
    expect(res.status).toBe(404);
  });

  it("reports sharing as off on Vercel in memory mode", async () => {
    process.env.VERCEL = "1";
    const res = await share(post("/api/share", { jobId: "00000000-0000-4000-8000-000000000000" }));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("CACHE_UNAVAILABLE");
  });
});

describe("cache outage", () => {
  it("start fails fast with CACHE_UNAVAILABLE", async () => {
    const { CacheUnavailableError } = await import("@/lib/cache/errors");
    const broken: Cache = {
      get: async () => {
        throw new CacheUnavailableError();
      },
      set: async () => {
        throw new CacheUnavailableError();
      },
      delete: async () => undefined,
      setIfAbsent: async () => {
        throw new CacheUnavailableError();
      },
      increment: async () => {
        throw new CacheUnavailableError();
      },
    };
    setCacheForTesting(broken, "redis");
    const res = await start(post("/api/report/start", { address: ADDRESS }));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("CACHE_UNAVAILABLE");
    resetCacheForTesting();
  });
});
