// Wave C (D2): info categories and holders, top traders (C1), wallet balances (C2). Mocked fetch only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { coingeckoFamilyOf, createCoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";

const MINT = "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump";
const WALLET = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function setup(route: (url: URL) => Response, clock: { now: number } = { now: Date.UTC(2026, 11, 4, 12) }) {
  const urls: string[] = [];
  const fetchImpl: FetchImpl = async (input) => {
    urls.push(String(input));
    return route(new URL(String(input)));
  };
  const client = createCoinGeckoClient({
    fetchImpl,
    env: { COINGECKO_API_KEY: "test-key-not-real" },
    sleep: async () => {},
    requestsPerSecond: 1000,
    now: () => clock.now,
    cache: createMemoryCache({ now: () => clock.now }),
  });
  return { client, urls, clock };
}

const TRADERS = {
  data: {
    attributes: {
      traders: [
        { address: "PeerA", realized_pnl_usd: "336363.22567198064427418798884", total_buy_count: 1, total_sell_count: 2 },
        { address: "PeerB", realized_pnl_usd: "-12.5", total_buy_count: 1, total_sell_count: 2 },
        { address: "PeerC", realized_pnl_usd: null },
      ],
    },
  },
};

function balances(total: number, rows: number): unknown {
  return {
    data: {
      attributes: {
        total_value_usd: "1437.5",
        total_holdings: total,
        balances: Array.from({ length: rows }, (_, i) => ({ address: `Mint${i}`, symbol: `S${i}`, value_usd: String(100 - i), balance: "1" })),
      },
    },
  };
}

describe("getTokenInfo keeps categories and holders", () => {
  it("reads categories and holders.count from the same response", async () => {
    const f = setup(() => json({ data: { attributes: { name: "mihao", symbol: "MIHAO", categories: ["Pump Fun", "Animal"], holders: { count: 49378 } } } }));
    const info = await f.client.getTokenInfo(MINT);
    expect(info?.categories).toEqual(["Pump Fun", "Animal"]);
    expect(info?.holders).toBe(49378);
    expect(f.urls).toHaveLength(1);
  });

  it("missing fields become an empty list and null, not a parse failure", async () => {
    const f = setup(() => json({ data: { attributes: { name: "x", symbol: "X", holders: null } } }));
    const info = await f.client.getTokenInfo(MINT);
    expect(info?.categories).toEqual([]);
    expect(info?.holders).toBeNull();
  });
});

describe("getTopTraders (C1)", () => {
  it("calls top_traders sorted by realized pnl and parses numbers", async () => {
    const f = setup(() => json(TRADERS));
    const result = await f.client.getTopTraders(MINT, { limit: 50 });
    expect(f.urls[0]).toContain(`/onchain/networks/solana/tokens/${MINT}/top_traders?`);
    expect(f.urls[0]).toContain("traders=50");
    expect(f.urls[0]).toContain("sort=realized_pnl_usd_desc");
    expect(result.traders.map((t) => t.address)).toEqual(["PeerA", "PeerB", "PeerC"]);
    expect(result.traders[0]?.realizedPnlUsd).toBeCloseTo(336363.2257, 3);
    expect(result.traders[2]?.realizedPnlUsd).toBeNull();
    expect(result.endpoint).toBe(`onchain/networks/solana/tokens/${MINT}/top_traders`);
  });

  it("a 404 is an empty list, not an error", async () => {
    const f = setup(() => json({}, 404));
    expect((await f.client.getTopTraders(MINT, { limit: 50 })).traders).toEqual([]);
  });

  it("cache key is token and UTC day: same day 0 extra calls, next day 1", async () => {
    const f = setup(() => json(TRADERS));
    await f.client.getTopTraders(MINT, { limit: 50 });
    await f.client.getTopTraders(MINT, { limit: 50 });
    expect(f.urls).toHaveLength(1);
    f.clock.now = Date.UTC(2026, 11, 5, 1);
    await f.client.getTopTraders(MINT, { limit: 50 });
    expect(f.urls).toHaveLength(2);
    await f.client.getTopTraders("OtherMint1111111111111111111111111111111111", { limit: 50 });
    expect(f.urls).toHaveLength(3);
  });

  it("the call is counted under its own endpoint family", async () => {
    const f = setup(() => json(TRADERS));
    await f.client.getTopTraders(MINT, { limit: 50 });
    expect(f.client.budget.stats().calls).toBe(1);
    expect(coingeckoFamilyOf(f.urls[0] as string)).toBe("onchain/networks/solana/tokens/{mint}/top_traders");
  });
});

describe("getWalletBalances (C2)", () => {
  it("parses totals and per-holding value, flags the truncated snapshot", async () => {
    const f = setup(() => json(balances(79, 50)));
    const b = await f.client.getWalletBalances(WALLET);
    expect(f.urls[0]).toContain(`/onchain/wallets/${WALLET}/balances?networks=solana`);
    expect(b?.totalValueUsd).toBeCloseTo(1437.5);
    expect(b?.count).toBe(79);
    expect(b?.holdings).toHaveLength(50);
    expect(b?.holdings[0]).toEqual({ mint: "Mint0", valueUsd: 100 });
    expect(b?.truncated).toBe(true);
  });

  it("not truncated when every holding is listed", async () => {
    const f = setup(() => json(balances(3, 3)));
    expect((await f.client.getWalletBalances(WALLET))?.truncated).toBe(false);
  });

  it("a 404 is null; the cache key is wallet and UTC day", async () => {
    const f = setup(() => json({}, 404));
    expect(await f.client.getWalletBalances(WALLET)).toBeNull();
    await f.client.getWalletBalances(WALLET);
    expect(f.urls).toHaveLength(1);
    f.clock.now = Date.UTC(2026, 11, 5, 1);
    await f.client.getWalletBalances(WALLET);
    expect(f.urls).toHaveLength(2);
  });
});

describe("getWalletPnl (C3, scout probe only)", () => {
  it("returns the all-time totals as numbers", async () => {
    const body = JSON.parse(readFileSync(new URL("../../../fixtures/coingecko/wallet-pnl.json", import.meta.url), "utf8"));
    const f = setup(() => json(body));
    const p = await f.client.getWalletPnl(WALLET);
    expect(f.urls[0]).toContain(`/onchain/wallets/${WALLET}/pnl?networks=solana`);
    expect(p?.realizedUsd).toBeCloseTo(1589696.849, 2);
    expect(p?.unrealizedUsd).toBeCloseTo(-296099.2996, 3);
  });
});
