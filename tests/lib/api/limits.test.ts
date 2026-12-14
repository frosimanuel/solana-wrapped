import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { clientIp, checkRateLimit, refundStart } from "@/lib/api/rate-limit";
import { getBreakerState, isDemoWallet, recordCoingeckoCalls } from "@/lib/api/breaker";
import { BAKED_DEMO_WALLETS, readLimits, DEFAULT_LIMITS, JUDGING_WEEK_START_MS } from "@/lib/report/constants";

describe("readLimits", () => {
  it("uses safe defaults", () => {
    const l = readLimits({});
    expect(l.startsPerHour).toBe(10);
    expect(l.stepsPerHour).toBe(120);
    expect(l.dailyCoingeckoCallBudget).toBe(5000);
    expect(l.judgingWeekReserve).toBe(DEFAULT_LIMITS.judgingWeekReserve);
    expect(l.demoWallets).toEqual([...BAKED_DEMO_WALLETS]); // D-085: the pool is always served
  });
  it("reads env and ignores junk", () => {
    const l = readLimits({
      START_LIMIT_PER_HOUR: "3",
      STEP_LIMIT_PER_HOUR: "abc",
      DAILY_COINGECKO_CALL_BUDGET: "100",
      JUDGING_WEEK_RESERVE: "20",
      DEMO_WALLETS: " A1 , B2,,",
    });
    expect(l.startsPerHour).toBe(3);
    expect(l.stepsPerHour).toBe(120);
    expect(l.dailyCoingeckoCallBudget).toBe(100);
    expect(l.judgingWeekReserve).toBe(20);
    expect(l.demoWallets).toEqual([...BAKED_DEMO_WALLETS, "A1", "B2"]); // additive (D-085)
  });
});

describe("clientIp", () => {
  it("takes the first x-forwarded-for hop", () => {
    const r = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 9.9.9.9" } });
    expect(clientIp(r)).toBe("1.2.3.4");
  });
  it("falls back to a fixed bucket", () => {
    expect(clientIp(new Request("http://x"))).toBe("unknown");
  });
});

describe("checkRateLimit", () => {
  const hour = 3_600_000;
  it("allows up to the limit then blocks, with a retry hint", async () => {
    const cache = createMemoryCache({ now: () => 10 * hour + 5_000 });
    const opts = { cache, kind: "start", ip: "1.1.1.1", limit: 3, now: 10 * hour + 5_000 } as const;
    for (let i = 0; i < 3; i += 1) expect((await checkRateLimit(opts)).allowed).toBe(true);
    const blocked = await checkRateLimit(opts);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(3595);
  });
  it("keeps separate buckets per IP and per kind", async () => {
    const cache = createMemoryCache();
    const now = 10 * hour;
    await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now });
    expect((await checkRateLimit({ cache, kind: "start", ip: "b", limit: 1, now })).allowed).toBe(true);
    expect((await checkRateLimit({ cache, kind: "step", ip: "a", limit: 1, now })).allowed).toBe(true);
    expect((await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now })).allowed).toBe(false);
  });
  it("resets in the next hour", async () => {
    const cache = createMemoryCache();
    await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now: 10 * hour });
    expect((await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now: 11 * hour })).allowed).toBe(true);
  });
  it("names the counter it charged, with a hashed IP only", async () => {
    const result = await checkRateLimit({ cache: createMemoryCache(), kind: "start", ip: "9.9.9.9", limit: 1, now: 10 * hour });
    expect(result.key).toMatch(/^rl:start:[0-9a-f]{16}:10$/);
    expect(result.key).not.toContain("9.9.9.9");
  });
  it("refundStart gives one start back to an open start window", async () => {
    const cache = createMemoryCache();
    const charged = await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now: 10 * hour });
    await refundStart(cache, charged.key);
    expect((await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now: 10 * hour })).allowed).toBe(true);
  });
  it("refundStart never touches another kind, an empty window or a counter at zero", async () => {
    const cache = createMemoryCache();
    const step = await checkRateLimit({ cache, kind: "step", ip: "a", limit: 1, now: 10 * hour });
    await refundStart(cache, step.key);
    expect(await cache.get(step.key)).toBe(1);
    await refundStart(cache, "rl:start:0000000000000000:10");
    expect(await cache.get("rl:start:0000000000000000:10")).toBeNull();
    const start = await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now: 10 * hour });
    await refundStart(cache, start.key);
    await refundStart(cache, start.key);
    expect(await cache.get(start.key)).toBe(0);
  });
});

describe("daily CoinGecko breaker", () => {
  const limits = { ...DEFAULT_LIMITS, dailyCoingeckoCallBudget: 100, judgingWeekReserve: 30, demoWallets: ["DEMO1"] };
  const beforeJudging = JUDGING_WEEK_START_MS - 86_400_000;
  const duringJudging = JUDGING_WEEK_START_MS + 3_600_000;

  it("trips at budget minus reserve before judging week", async () => {
    const cache = createMemoryCache();
    await recordCoingeckoCalls(cache, 69, beforeJudging);
    expect((await getBreakerState({ cache, limits, now: beforeJudging })).tripped).toBe(false);
    await recordCoingeckoCalls(cache, 1, beforeJudging);
    const s = await getBreakerState({ cache, limits, now: beforeJudging });
    expect(s.tripped).toBe(true);
    expect(s.limit).toBe(70);
  });

  it("releases the reserve during judging week", async () => {
    const cache = createMemoryCache();
    await recordCoingeckoCalls(cache, 80, duringJudging);
    const s = await getBreakerState({ cache, limits, now: duringJudging });
    expect(s.limit).toBe(100);
    expect(s.tripped).toBe(false);
    await recordCoingeckoCalls(cache, 20, duringJudging);
    expect((await getBreakerState({ cache, limits, now: duringJudging })).tripped).toBe(true);
  });

  it("counts per UTC day", async () => {
    const cache = createMemoryCache();
    await recordCoingeckoCalls(cache, 100, beforeJudging);
    expect((await getBreakerState({ cache, limits, now: beforeJudging + 86_400_000 })).tripped).toBe(false);
  });

  it("recognises demo wallets", () => {
    expect(isDemoWallet("DEMO1", limits)).toBe(true);
    expect(isDemoWallet("OTHER", limits)).toBe(false);
  });
});
