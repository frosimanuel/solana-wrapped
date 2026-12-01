import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";

const KEY = "test-key-not-real";
const WIF = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(new URL(`../../../fixtures/coingecko/${name}`, import.meta.url), "utf8"));
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

interface Fake {
  readonly fetchImpl: FetchImpl;
  readonly urls: string[];
}

function fake(route: (url: URL) => Response): Fake {
  const urls: string[] = [];
  const fetchImpl: FetchImpl = async (input) => {
    urls.push(String(input));
    return route(new URL(String(input)));
  };
  return { fetchImpl, urls };
}

function makeClient(f: Fake, withCache = true): ReturnType<typeof createCoinGeckoClient> {
  return createCoinGeckoClient({
    fetchImpl: f.fetchImpl,
    env: { COINGECKO_API_KEY: KEY },
    sleep: async () => {},
    requestsPerSecond: 1000,
    now: () => Date.UTC(2026, 11, 1, 12),
    cache: withCache ? createMemoryCache({ now: () => Date.UTC(2026, 11, 1, 12) }) : undefined,
  });
}

function wifRoute(url: URL): Response {
  const before = url.searchParams.get("before_timestamp");
  if (before === null) return json(fixture("ohlcv-day-WIF-page1.json"));
  return json(fixture("ohlcv-day-WIF-page2.json"));
}

describe("getSolDailyUsd", () => {
  it("returns the market_chart/range points from the trimmed fixture", async () => {
    const f = fake(() => json(JSON.parse(readFileSync(new URL("./coingecko-market-chart-solana.fixture.json", import.meta.url), "utf8"))));
    const points = await makeClient(f).getSolDailyUsd(1767225600, 1796162214);
    expect(points).toHaveLength(4);
    expect(points[0]).toEqual({ timestampMs: 1767225600000, priceUsd: 124.5210717 });
    expect(f.urls[0]).toContain("/coins/solana/market_chart/range");
  });

  it("a repeated call is served from the cache with zero fetches", async () => {
    const f = fake(() => json({ prices: [[1767225600000, 124.5]] }));
    const client = makeClient(f);
    await client.getSolDailyUsd(1767225600, 1796162214);
    await client.getSolDailyUsd(1767225600, 1796162214);
    expect(f.urls).toHaveLength(1);
  });
});

describe("getTokenDayCandles", () => {
  it("requests the ohlcv/day endpoint with include_inactive_source and no include_empty_intervals", async () => {
    const f = fake(wifRoute);
    const page = await makeClient(f).getTokenDayCandles(WIF, { includeInactive: true });
    const url = new URL(f.urls[0] ?? "");
    expect(url.pathname).toBe(`/api/v3/onchain/networks/solana/tokens/${WIF}/ohlcv/day`);
    expect(url.searchParams.get("include_inactive_source")).toBe("true");
    expect(url.searchParams.has("include_empty_intervals")).toBe(false);
    expect(url.searchParams.has("before_timestamp")).toBe(false);
    expect(page.candles).toHaveLength(183);
    expect(page.coingeckoCoinId).toBe("dogwifcoin");
    const first = page.candles[0];
    expect(first?.timestamp).toBe(1796083200);
    expect(first?.close).toBe(0.13895286648720775);
    expect(first?.volumeUsd).toBe(128953.06041423234);
  });

  it("passes before_timestamp", async () => {
    const f = fake(wifRoute);
    await makeClient(f).getTokenDayCandles(WIF, { includeInactive: true, beforeTimestamp: 1780272000 });
    expect(new URL(f.urls[0] ?? "").searchParams.get("before_timestamp")).toBe("1780272000");
  });

  it("a cache hit means zero fetches", async () => {
    const f = fake(wifRoute);
    const client = makeClient(f);
    await client.getTokenDayCandles(WIF, { includeInactive: true });
    await client.getTokenDayCandles(WIF, { includeInactive: true });
    expect(f.urls).toHaveLength(1);
  });

  it("treats a 404 as an empty page", async () => {
    const f = fake(() => json({ status: { error_code: 404 } }, 404));
    const page = await makeClient(f).getTokenDayCandles(WIF, { includeInactive: true });
    expect(page.candles).toHaveLength(0);
  });
});

describe("getTokenDayCandleHistory", () => {
  it("pages across the two WIF fixture pages until the window start is covered", async () => {
    const f = fake(wifRoute);
    const history = await makeClient(f).getTokenDayCandleHistory(WIF, { windowStartUnix: Date.UTC(2026, 0, 1) / 1000 });
    expect(f.urls).toHaveLength(2);
    expect(new URL(f.urls[1] ?? "").searchParams.get("before_timestamp")).toBe("1780272000");
    expect(history.candles).toHaveLength(365);
    expect(history.candles[0]?.timestamp).toBe(1764633600);
    expect(history.candles[364]?.timestamp).toBe(1796083200);
  });

  it("a second history call costs zero fetches", async () => {
    const f = fake(wifRoute);
    const client = makeClient(f);
    const start = Date.UTC(2026, 0, 1) / 1000;
    await client.getTokenDayCandleHistory(WIF, { windowStartUnix: start });
    await client.getTokenDayCandleHistory(WIF, { windowStartUnix: start });
    expect(f.urls).toHaveLength(2);
  });

  it("stops on an empty page", async () => {
    let n = 0;
    const f = fake((url) => {
      n += 1;
      if (n === 1) return json(fixture("ohlcv-day-WIF-page1.json"));
      expect(url.searchParams.has("before_timestamp")).toBe(true);
      return json({ data: { id: "x", type: "t", attributes: { ohlcv_list: [] } } });
    });
    const history = await makeClient(f).getTokenDayCandleHistory(WIF, { windowStartUnix: Date.UTC(2025, 0, 1) / 1000 });
    expect(f.urls).toHaveLength(2);
    expect(history.candles).toHaveLength(183);
  });
});

describe("getTokenInfo", () => {
  it("parses name, symbol, image, coin id and launchpad details", async () => {
    const f = fake(() => json(fixture("token-info-graduated.json")));
    const info = await makeClient(f).getTokenInfo("569Mcff7sfW4C1JryZN67YUYjNfE6zMhX1Sx4co8pump");
    expect(new URL(f.urls[0] ?? "").pathname).toMatch(/\/tokens\/569Mcff7sfW4C1JryZN67YUYjNfE6zMhX1Sx4co8pump\/info$/);
    expect(info?.symbol).toBe("GROKTIMUS");
    expect(info?.name).toBe("Groktimus");
    expect(info?.coingeckoCoinId).toBeNull();
    expect(info?.imageUrl).toContain("geckoterminal");
    expect(info?.launchpad?.completedAt).toBe("2026-11-29T22:22:07.000Z");
    expect(info?.launchpad?.migratedPoolAddress).toBe("2ubbtHUHAP2oQd9619SKz3nQCFXWSfLQYn4MoPNYQZJf");
  });

  it("returns null on 404 and caches by mint", async () => {
    const f = fake(() => json({}, 404));
    const client = makeClient(f);
    expect(await client.getTokenInfo("abc")).toBeNull();
    expect(await client.getTokenInfo("abc")).toBeNull();
    expect(f.urls).toHaveLength(1);
  });
});

describe("getTokenPrices", () => {
  it("separates priced, dead (null) and dropped (invalid) mints", async () => {
    const f = fake(() =>
      json({ data: { id: "x", type: "simple_token_price", attributes: { token_prices: { A: "1.5", DEAD: null } } } }),
    );
    const result = await makeClient(f).getTokenPrices(["A", "DEAD", "bogus"]);
    expect(result.prices).toEqual({ A: 1.5 });
    expect(result.dead).toEqual(["DEAD"]);
    expect(result.dropped).toEqual(["bogus"]);
    expect(f.urls[0]).toContain("/onchain/simple/networks/solana/token_price/A,DEAD,bogus");
  });

  it("parses the GROKTIMUS price from the fixture", async () => {
    const f = fake(() => json(fixture("token-price-multi.json")));
    const mint = "569Mcff7sfW4C1JryZN67YUYjNfE6zMhX1Sx4co8pump";
    const result = await makeClient(f).getTokenPrices([mint]);
    expect(result.prices[mint]).toBeCloseTo(0.0006357007768, 12);
  });

  it("chunks 100 addresses per call and serves repeats from cache", async () => {
    const mints = Array.from({ length: 150 }, (_, i) => `M${i}`);
    const f = fake((url) => {
      const asked = (url.pathname.split("/").pop() ?? "").split(",");
      const prices: Record<string, string> = {};
      for (const m of asked) prices[m] = "2";
      return json({ data: { attributes: { token_prices: prices } } });
    });
    const client = makeClient(f);
    const first = await client.getTokenPrices(mints);
    expect(f.urls).toHaveLength(2);
    expect(Object.keys(first.prices)).toHaveLength(150);
    await client.getTokenPrices(mints);
    expect(f.urls).toHaveLength(2);
  });
});
