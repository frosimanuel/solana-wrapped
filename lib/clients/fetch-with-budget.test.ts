import { describe, expect, it } from "vitest";
import { BudgetExceededError, createBudgetedFetch } from "./fetch-with-budget";

// Spec: a per-provider fetch wrapper that (1) counts every HTTP attempt and refuses past maxCalls,
// (2) paces calls with a token bucket, (3) retries 429 and 5xx up to 3 times with exponential
// backoff, (4) never retries other 4xx, (5) never logs headers or URLs.

function res(status: number): Response {
  return new Response("{}", { status });
}

function harness(statuses: readonly number[], opts: { maxCalls?: number; rps?: number } = {}) {
  let clock = 0;
  const sleeps: number[] = [];
  const urls: string[] = [];
  let i = 0;
  const fetchImpl = async (input: string | URL | Request): Promise<Response> => {
    urls.push(String(input));
    const status = statuses[Math.min(i, statuses.length - 1)] ?? 200;
    i += 1;
    return res(status);
  };
  const budget = createBudgetedFetch({
    provider: "test",
    maxCalls: opts.maxCalls ?? 100,
    requestsPerSecond: opts.rps ?? 1000,
    fetchImpl,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
  });
  return { budget, sleeps, urls, advance: (ms: number) => (clock += ms) };
}

describe("createBudgetedFetch", () => {
  it("passes through a 200 and counts one call", async () => {
    const h = harness([200]);
    const r = await h.budget.fetch("https://x.test/a");
    expect(r.status).toBe(200);
    expect(h.budget.stats()).toMatchObject({ provider: "test", calls: 1, retries: 0 });
  });

  it("throws BudgetExceededError past maxCalls without calling fetch", async () => {
    const h = harness([200], { maxCalls: 2 });
    await h.budget.fetch("https://x.test/1");
    await h.budget.fetch("https://x.test/2");
    await expect(h.budget.fetch("https://x.test/3")).rejects.toBeInstanceOf(BudgetExceededError);
    expect(h.urls).toHaveLength(2);
  });

  it("budget error message does not contain the URL", async () => {
    const h = harness([200], { maxCalls: 0 });
    await expect(h.budget.fetch("https://x.test/?api-key=SECRET")).rejects.toThrow(/test/);
    await h.budget.fetch("https://x.test/?api-key=SECRET").catch((e: Error) => {
      expect(e.message).not.toContain("SECRET");
    });
  });

  it("retries 429 then succeeds, with exponential backoff", async () => {
    const h = harness([429, 429, 200]);
    const r = await h.budget.fetch("https://x.test/a");
    expect(r.status).toBe(200);
    expect(h.urls).toHaveLength(3);
    expect(h.sleeps.filter((s) => s >= 500)).toEqual([500, 1000]);
    expect(h.budget.stats()).toMatchObject({ calls: 3, retries: 2 });
  });

  it("retries 5xx up to 3 times then returns the last response", async () => {
    const h = harness([503]);
    const r = await h.budget.fetch("https://x.test/a");
    expect(r.status).toBe(503);
    expect(h.urls).toHaveLength(4);
    expect(h.budget.stats().retries).toBe(3);
  });

  it("does not retry 400, 401, 404", async () => {
    for (const status of [400, 401, 404]) {
      const h = harness([status]);
      const r = await h.budget.fetch("https://x.test/a");
      expect(r.status).toBe(status);
      expect(h.urls).toHaveLength(1);
    }
  });

  it("counts retries against the budget", async () => {
    const h = harness([500], { maxCalls: 2 });
    await expect(h.budget.fetch("https://x.test/a")).rejects.toBeInstanceOf(BudgetExceededError);
    expect(h.urls).toHaveLength(2);
  });

  it("rate limits: with 2 rps the third immediate call waits", async () => {
    const h = harness([200], { rps: 2 });
    await h.budget.fetch("https://x.test/1");
    await h.budget.fetch("https://x.test/2");
    expect(h.sleeps).toEqual([]);
    await h.budget.fetch("https://x.test/3");
    expect(h.sleeps).toEqual([500]);
  });

  it("refills tokens as time passes", async () => {
    const h = harness([200], { rps: 1 });
    await h.budget.fetch("https://x.test/1");
    h.advance(1000);
    await h.budget.fetch("https://x.test/2");
    expect(h.sleeps).toEqual([]);
  });

  it("stats never expose URLs or headers", async () => {
    const h = harness([200]);
    await h.budget.fetch("https://x.test/?api-key=SECRET", { headers: { "x-key": "SECRET" } });
    expect(JSON.stringify(h.budget.stats())).not.toContain("SECRET");
  });
});

describe("createBudgetedFetch per stage and family", () => {
  function staged(statuses: readonly number[] = [200]) {
    let i = 0;
    const budget = createBudgetedFetch({
      provider: "test",
      maxCalls: 100,
      requestsPerSecond: 1000,
      fetchImpl: async () => res(statuses[Math.min(i++, statuses.length - 1)] ?? 200),
      familyOf: (url) => (url.includes("/ohlcv") ? "ohlcv" : "other"),
      sleep: async () => undefined,
    });
    return budget;
  }

  it("counts exact calls per stage and per family", async () => {
    const b = staged();
    b.setStage("price");
    await b.fetch("https://x.test/a/ohlcv");
    await b.fetch("https://x.test/a/ohlcv");
    await b.fetch("https://x.test/b");
    b.setStage("metrics");
    await b.fetch("https://x.test/b");
    expect(b.stats().byStage).toEqual({ price: { ohlcv: 2, other: 1 }, metrics: { other: 1 } });
    expect(b.stats().calls).toBe(4);
  });

  it("counts retry attempts under the stage and family of the request", async () => {
    const b = staged([500, 200]);
    b.setStage("price");
    await b.fetch("https://x.test/a/ohlcv");
    expect(b.stats().byStage).toEqual({ price: { ohlcv: 2 } });
    expect(b.stats().calls).toBe(2);
  });

  it("uses the stage 'unstaged' and family 'other' when none is set", async () => {
    const b = createBudgetedFetch({ provider: "test", maxCalls: 5, requestsPerSecond: 1000, fetchImpl: async () => res(200) });
    await b.fetch("https://x.test/a");
    expect(b.stats().byStage).toEqual({ unstaged: { other: 1 } });
  });
});
