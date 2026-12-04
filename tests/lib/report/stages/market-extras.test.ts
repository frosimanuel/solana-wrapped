// Wave C (D2): which extra CoinGecko calls a wallet earns, and what each turns into. Mocked fetch only.
import { describe, expect, it } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import { createCoinGeckoClient, type CoinGeckoClient } from "@/lib/clients/coingecko";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { fetchMarketExtras, planMarketExtras, tokenInfoFacts, type MarketExtrasFacts } from "@/lib/report/stages/market-extras";

const ME = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const WIN_MINT = "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump";

const PLAIN: MarketExtrasFacts = { address: ME, tradeCount: 120, unrealizedShare: 0.1, win: null };
const WIN = { mint: WIN_MINT, usd: 5666 };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function client(route: (url: URL) => Response): { cg: CoinGeckoClient; urls: string[] } {
  const urls: string[] = [];
  const fetchImpl: FetchImpl = async (input) => {
    urls.push(String(input));
    return route(new URL(String(input)));
  };
  const cg = createCoinGeckoClient({
    fetchImpl,
    env: { COINGECKO_API_KEY: "test-key-not-real" },
    sleep: async () => {},
    requestsPerSecond: 1000,
    now: () => Date.UTC(2026, 11, 4, 12),
    cache: createMemoryCache(),
  });
  return { cg, urls };
}

function route(url: URL): Response {
  if (url.pathname.endsWith("/top_traders")) {
    return json({ data: { attributes: { traders: [{ address: "PeerA", realized_pnl_usd: "336363.2" }, { address: "PeerB", realized_pnl_usd: "10" }] } } });
  }
  if (url.pathname.endsWith("/balances")) {
    return json({ data: { attributes: { total_value_usd: "900", total_holdings: 8, balances: [{ address: "A", value_usd: "100" }, { address: "B", value_usd: "800" }] } } });
  }
  return json({}, 404);
}

describe("planMarketExtras: which calls a wallet earns", () => {
  it("a wallet with no win and no holder or thin signal earns nothing", () => {
    expect(planMarketExtras(PLAIN)).toEqual({ topTraders: false, balances: false });
  });

  it("a realized win earns C1 only", () => {
    expect(planMarketExtras({ ...PLAIN, win: WIN })).toEqual({ topTraders: true, balances: false });
  });

  it("a win of zero or less is not a win", () => {
    expect(planMarketExtras({ ...PLAIN, win: { mint: WIN_MINT, usd: 0 } }).topTraders).toBe(false);
  });

  it("a holder candidate (unrealized share 0.5 or more, no win) earns C2", () => {
    expect(planMarketExtras({ ...PLAIN, unrealizedShare: 0.5 })).toEqual({ topTraders: false, balances: true });
    expect(planMarketExtras({ ...PLAIN, unrealizedShare: 0.49 }).balances).toBe(false);
  });

  it("unrealized share does not make a holder when there is a realized win", () => {
    expect(planMarketExtras({ ...PLAIN, unrealizedShare: 0.9, win: WIN })).toEqual({ topTraders: true, balances: false });
  });

  it("a thin wallet (under 10 trades) earns C2, whatever its share", () => {
    expect(planMarketExtras({ ...PLAIN, tradeCount: 9 }).balances).toBe(true);
    expect(planMarketExtras({ ...PLAIN, tradeCount: 10 }).balances).toBe(false);
  });

  it("a thin wallet with a win earns both", () => {
    expect(planMarketExtras({ ...PLAIN, tradeCount: 1, win: WIN })).toEqual({ topTraders: true, balances: true });
  });

  it("an unknown unrealized share is never a holder", () => {
    expect(planMarketExtras({ ...PLAIN, unrealizedShare: null }).balances).toBe(false);
  });
});

describe("fetchMarketExtras: call counts", () => {
  it("0 calls for a wallet with no win and no holder or thin signal", async () => {
    const { cg, urls } = client(route);
    expect(await fetchMarketExtras(cg, PLAIN)).toEqual({});
    expect(urls).toHaveLength(0);
    expect(cg.budget.stats().calls).toBe(0);
  });

  it("1 call (top_traders) with a win; none of them is a balances call", async () => {
    const { cg, urls } = client(route);
    const out = await fetchMarketExtras(cg, { ...PLAIN, win: WIN });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("/top_traders");
    expect(out.peerBest).toEqual({ mint: WIN_MINT, bestPeerPnlUsd: 336363.2, yourPnlUsd: 5666 });
    expect(out.holdings).toBeUndefined();
  });

  it("1 call (balances) for a holder candidate, none for top traders", async () => {
    const { cg, urls } = client(route);
    const out = await fetchMarketExtras(cg, { ...PLAIN, unrealizedShare: 0.8 });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("/balances");
    expect(out.peerBest).toBeUndefined();
    expect(out.holdings).toEqual({ totalValueUsd: 900, count: 8, top: [{ mint: "B", valueUsd: 800 }, { mint: "A", valueUsd: 100 }], truncated: true });
  });

  it("2 calls at most, for a thin wallet with a win", async () => {
    const { cg, urls } = client(route);
    await fetchMarketExtras(cg, { ...PLAIN, tradeCount: 1, win: WIN });
    expect(urls).toHaveLength(2);
  });

  it("the same wallet again costs 0 (cached per token or wallet and day)", async () => {
    const { cg, urls } = client(route);
    const facts = { ...PLAIN, tradeCount: 1, win: WIN };
    await fetchMarketExtras(cg, facts);
    await fetchMarketExtras(cg, facts);
    expect(urls).toHaveLength(2);
  });
});

describe("fetchMarketExtras: what is dropped", () => {
  it("the wallet's own address is not its best peer", async () => {
    const own = client((url) =>
      url.pathname.endsWith("/top_traders")
        ? json({ data: { attributes: { traders: [{ address: ME, realized_pnl_usd: "5666" }, { address: "PeerB", realized_pnl_usd: "10" }] } } })
        : json({}, 404),
    );
    const out = await fetchMarketExtras(own.cg, { ...PLAIN, win: WIN });
    expect(out.peerBest?.bestPeerPnlUsd).toBe(10);
  });

  it("no usable peer row means no peerBest", async () => {
    const empty = client(() => json({ data: { attributes: { traders: [{ address: "PeerC", realized_pnl_usd: null }] } } }));
    expect((await fetchMarketExtras(empty.cg, { ...PLAIN, win: WIN })).peerBest).toBeUndefined();
  });

  it("404s and provider errors become absent fields, never a thrown error", async () => {
    const down = client(() => json({}, 500));
    expect(await fetchMarketExtras(down.cg, { ...PLAIN, tradeCount: 1, win: WIN })).toEqual({});
    const gone = client(() => json({}, 404));
    expect(await fetchMarketExtras(gone.cg, { ...PLAIN, tradeCount: 1, win: WIN })).toEqual({});
  });

  it("an empty snapshot (no holdings) is absent", async () => {
    const none = client(() => json({ data: { attributes: { total_value_usd: "0", total_holdings: 0, balances: [] } } }));
    expect((await fetchMarketExtras(none.cg, { ...PLAIN, tradeCount: 1 })).holdings).toBeUndefined();
  });
});

describe("tokenInfoFacts: zero extra calls, from the lookups the metrics stage already made", () => {
  const base = { name: "n", symbol: "S", imageUrl: null, coingeckoCoinId: null };
  it("maps categories, holders and the graduation date, in order, capped at 12", () => {
    const infos = Array.from({ length: 14 }, (_, i) => ({
      mint: `M${i}`,
      ...base,
      categories: i === 0 ? ["Pump Fun", "Animal"] : ["Meme"],
      holders: i === 0 ? 49378 : null,
      launchpad: i === 0 ? { graduationPercentage: 100, completed: true, completedAt: "2026-10-25T16:43:14.000Z", migratedPoolAddress: null } : null,
    }));
    const facts = tokenInfoFacts(infos);
    expect(facts).toHaveLength(12);
    expect(facts[0]).toEqual({ mint: "M0", categories: ["Pump Fun", "Animal"], holders: 49378, graduatedAt: "2026-10-25T16:43:14.000Z" });
  });

  it("a token with no fact at all is left out; a null graduation stays undefined", () => {
    const facts = tokenInfoFacts([
      { mint: "Empty", ...base, categories: [], holders: null, launchpad: null },
      { mint: "Cat", ...base, categories: ["Meme"], holders: null, launchpad: { graduationPercentage: 40, completed: false, completedAt: null, migratedPoolAddress: null } },
    ]);
    expect(facts).toEqual([{ mint: "Cat", categories: ["Meme"], holders: undefined, graduatedAt: undefined }]);
  });
});
