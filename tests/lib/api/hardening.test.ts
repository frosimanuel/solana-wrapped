import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clientIp, checkRateLimit } from "@/lib/api/rate-limit";
import { getBreakerState, recordHeliusCalls } from "@/lib/api/breaker";
import { readJsonBody, MAX_BODY_BYTES } from "@/lib/api/body";
import { createMemoryCache } from "@/lib/cache/memory";
import { DEFAULT_LIMITS, readLimits } from "@/lib/report/constants";

function req(ip: string): Request {
  return new Request("http://x", { headers: { "x-forwarded-for": ip } });
}

describe("clientIp buckets IPv6 by /64 (HIGH-2)", () => {
  it("keeps the full IPv4 address", () => {
    expect(clientIp(req("203.0.113.9"))).toBe("203.0.113.9");
  });
  it("two addresses inside one /64 share a bucket", () => {
    expect(clientIp(req("2001:db8:1:2:aaaa:bbbb:cccc:dddd"))).toBe(clientIp(req("2001:db8:1:2::1")));
  });
  it("different /64s get different buckets", () => {
    expect(clientIp(req("2001:db8:1:2::1"))).not.toBe(clientIp(req("2001:db8:1:3::1")));
  });
  it("expands :: and ignores case and leading zeros", () => {
    expect(clientIp(req("2001:DB8:0:0::5"))).toBe(clientIp(req("2001:db8:0000:0000:1:2:3:4")));
  });
  it("an IPv4-mapped IPv6 address is bucketed as the IPv4 address", () => {
    expect(clientIp(req("::ffff:198.51.100.7"))).toBe("198.51.100.7");
  });
  it("garbage falls back to unknown", () => {
    expect(clientIp(req("not-an-ip"))).toBe("unknown");
  });
  it("a rotating IPv6 suffix cannot dodge the limit", async () => {
    const cache = createMemoryCache();
    const now = 10 * 3_600_000;
    const results: boolean[] = [];
    for (let i = 0; i < 4; i += 1) {
      const ip = clientIp(req(`2001:db8:9:9:${i}::${i + 1}`));
      results.push((await checkRateLimit({ cache, kind: "start", ip, limit: 2, now })).allowed);
    }
    expect(results).toEqual([true, true, false, false]);
  });
  it("share has its own bucket", async () => {
    const cache = createMemoryCache();
    const now = 10 * 3_600_000;
    await checkRateLimit({ cache, kind: "start", ip: "a", limit: 1, now });
    expect((await checkRateLimit({ cache, kind: "share", ip: "a", limit: 1, now })).allowed).toBe(true);
  });
});

describe("Helius daily call budget (HIGH-2)", () => {
  it("defaults to 2000 and reads DAILY_HELIUS_CALL_BUDGET", () => {
    expect(DEFAULT_LIMITS.dailyHeliusCallBudget).toBe(2000);
    expect(readLimits({}).dailyHeliusCallBudget).toBe(2000);
    expect(readLimits({ DAILY_HELIUS_CALL_BUDGET: "50" }).dailyHeliusCallBudget).toBe(50);
  });
  it("trips the breaker when Helius calls reach the budget, whatever CoinGecko used", async () => {
    const cache = createMemoryCache();
    const limits = { ...DEFAULT_LIMITS, dailyHeliusCallBudget: 10, judgingWeekReserve: 0 };
    const now = 1_700_000_000_000;
    expect((await getBreakerState({ cache, limits, now })).tripped).toBe(false);
    await recordHeliusCalls(cache, 10, now);
    const state = await getBreakerState({ cache, limits, now });
    expect(state.tripped).toBe(true);
    expect(state.heliusUsed).toBe(10);
    expect(state.heliusLimit).toBe(10);
  });
  it("does not count zero calls", async () => {
    const cache = createMemoryCache();
    await recordHeliusCalls(cache, 0, 1_700_000_000_000);
    expect((await getBreakerState({ cache, limits: DEFAULT_LIMITS, now: 1_700_000_000_000 })).heliusUsed).toBe(0);
  });
  it("is named in .env.example with a comment", () => {
    const env = readFileSync(path.join(process.cwd(), ".env.example"), "utf8");
    expect(env).toMatch(/^DAILY_HELIUS_CALL_BUDGET=/m);
  });
});

function jsonReq(body: string, headers: Record<string, string> = { "content-type": "application/json" }): Request {
  return new Request("http://x", { method: "POST", headers, body });
}

describe("readJsonBody (LOW-3)", () => {
  it("parses a small application/json body, charset allowed", async () => {
    expect(await readJsonBody(jsonReq('{"a":1}', { "content-type": "application/json; charset=utf-8" }))).toEqual({ a: 1 });
  });
  it("rejects text/plain and a missing content-type", async () => {
    await expect(readJsonBody(jsonReq('{"a":1}', { "content-type": "text/plain" }))).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(readJsonBody(jsonReq('{"a":1}', {}))).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
  it("rejects a body over 4 KB, by header and by content", async () => {
    expect(MAX_BODY_BYTES).toBe(4096);
    const big = JSON.stringify({ pad: "x".repeat(5000) });
    await expect(readJsonBody(jsonReq(big, { "content-type": "application/json", "content-length": String(big.length) }))).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(readJsonBody(jsonReq(big))).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
  it("rejects invalid JSON with INVALID_INPUT", async () => {
    await expect(readJsonBody(jsonReq("nope"))).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });
});

describe("server-only markers (LOW-6)", () => {
  const files = [
    ...["index", "redis", "file", "memory", "errors"].map((n) => `lib/cache/${n}.ts`),
    ...["breaker", "rate-limit", "errors", "schemas", "share-card", "body"].map((n) => `lib/api/${n}.ts`),
    "lib/report/demo.ts",
  ];
  it.each(files)("%s starts with import \"server-only\"", (file) => {
    const first = readFileSync(path.join(process.cwd(), file), "utf8").split("\n")[0];
    expect(first).toBe('import "server-only";');
  });
  it("covers every non-test module in lib/api", () => {
    const present = readdirSync(path.join(process.cwd(), "lib/api")).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
    for (const f of present) {
      const first = readFileSync(path.join(process.cwd(), "lib/api", f), "utf8").split("\n")[0];
      expect(first, f).toBe('import "server-only";');
    }
  });
});
