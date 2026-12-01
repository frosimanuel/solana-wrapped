import { afterEach, describe, expect, it, vi } from "vitest";
import { createDiagnostics, logJobFinished, shortAddress } from "@/lib/report/diagnostics";
import { createMemoryCache } from "@/lib/cache/memory";

describe("diagnostics recorder", () => {
  it("starts empty", () => {
    expect(createDiagnostics().snapshot()).toEqual({
      calls: { coingecko: 0, helius: 0 },
      credits: { coingecko: 0, helius: 0 },
      cacheHits: 0,
      cacheMisses: 0,
      stages: [],
    });
  });

  it("adds calls and credits per provider", () => {
    const d = createDiagnostics();
    d.addCalls("coingecko", 3);
    d.addCalls("helius", 1);
    d.addCredits("helius", 100);
    const s = d.snapshot();
    expect(s.calls).toEqual({ coingecko: 3, helius: 1 });
    expect(s.credits).toEqual({ coingecko: 0, helius: 100 });
  });

  it("derives call deltas from fetch-with-budget stats", () => {
    const d = createDiagnostics();
    const before = { provider: "coingecko", calls: 4, retries: 0, maxCalls: 150 };
    const after = { provider: "coingecko", calls: 9, retries: 1, maxCalls: 150 };
    d.addCallsFromStats(before, after);
    expect(d.snapshot().calls.coingecko).toBe(5);
  });

  it("ignores stats for unknown providers", () => {
    const d = createDiagnostics();
    d.addCallsFromStats(
      { provider: "other", calls: 0, retries: 0, maxCalls: 1 },
      { provider: "other", calls: 5, retries: 0, maxCalls: 1 },
    );
    expect(d.snapshot().calls).toEqual({ coingecko: 0, helius: 0 });
  });

  it("wraps a cache and counts hits and misses", async () => {
    const d = createDiagnostics();
    const cache = d.instrumentCache(createMemoryCache());
    await cache.set("a", 1);
    await cache.get("a");
    await cache.get("a");
    await cache.get("missing");
    const s = d.snapshot();
    expect(s.cacheHits).toBe(2);
    expect(s.cacheMisses).toBe(1);
  });

  it("records stage entries, with the typed error on failure", () => {
    const d = createDiagnostics();
    d.recordStage({ name: "classify", ms: 5, status: "ok" });
    d.recordStage({ name: "price", ms: 9, status: "error", error: { code: "X", message: "bad" } });
    expect(d.snapshot().stages).toEqual([
      { name: "classify", ms: 5, status: "ok" },
      { name: "price", ms: 9, status: "error", error: { code: "X", message: "bad" } },
    ]);
  });

  it("resumes from a stored snapshot", () => {
    const first = createDiagnostics();
    first.addCalls("helius", 2);
    const second = createDiagnostics(first.snapshot());
    second.addCalls("helius", 1);
    expect(second.snapshot().calls.helius).toBe(3);
  });
});

describe("logging", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shortAddress keeps first 4 and last 4", () => {
    expect(shortAddress("DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKK")).toBe("DYw8...NSKK");
  });

  it("writes exactly one JSON line with the short address and no full address", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const address = "DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKK";
    logJobFinished({ jobId: "j1", address, status: "done", diagnostics: createDiagnostics().snapshot() });
    expect(spy).toHaveBeenCalledTimes(1);
    const line = String(spy.mock.calls[0]?.[0]);
    expect(line).not.toContain(address);
    const parsed = JSON.parse(line) as Record<string, unknown>;
    expect(parsed.address).toBe("DYw8...NSKK");
    expect(parsed.event).toBe("report_job_finished");
    expect(parsed.jobId).toBe("j1");
  });
});
