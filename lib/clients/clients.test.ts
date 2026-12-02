import { describe, expect, it } from "vitest";
import { coingeckoFamilyOf, createCoinGeckoClient } from "./coingecko";
import { MissingApiKeyError, ProviderHttpError, ProviderShapeError } from "./errors";
import type { FetchImpl } from "./fetch-with-budget";
import { createHeliusClient, HeliusError, heliusFamilyOf } from "./helius";

const SECRET = "sk-test-SECRET-123";
const ADDR = "11111111111111111111111111111111";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

interface Seen {
  url: string;
  init?: RequestInit;
}

function fake(respond: () => Response): { fetchImpl: FetchImpl; seen: Seen[] } {
  const seen: Seen[] = [];
  const fetchImpl: FetchImpl = async (input, init) => {
    seen.push({ url: String(input), init });
    return respond();
  };
  return { fetchImpl, seen };
}

const noWait = { sleep: async () => {}, requestsPerSecond: 1000 };

const heliusRequest = {
  address: ADDR,
  limit: 10,
  transactionDetails: "signatures",
  maxSupportedTransactionVersion: 1,
} as const;

describe("coingecko client", () => {
  it("fetches SOL range with the key header and parses points", async () => {
    const f = fake(() => json({ prices: [[1700000000000, 150.5], [1700086400000, 151]] }));
    const client = createCoinGeckoClient({ ...noWait, fetchImpl: f.fetchImpl, env: { COINGECKO_API_KEY: SECRET } });
    const rows = await client.getSolDailyUsd(1700000000, 1700086400);
    expect(rows).toEqual([
      { timestampMs: 1700000000000, priceUsd: 150.5 },
      { timestampMs: 1700086400000, priceUsd: 151 },
    ]);
    const call = f.seen[0];
    expect(call?.url).toContain("https://pro-api.coingecko.com/api/v3/coins/solana/market_chart/range");
    expect(call?.url).toContain("vs_currency=usd");
    expect(call?.url).toContain("from=1700000000");
    expect(call?.url).toContain("to=1700086400");
    expect((call?.init?.headers as Record<string, string>)["x-cg-pro-api-key"]).toBe(SECRET);
    expect(call?.url).not.toContain(SECRET);
  });

  it("reads the key at call time, not construction", async () => {
    const env: Record<string, string | undefined> = {};
    const f = fake(() => json({ prices: [] }));
    const client = createCoinGeckoClient({ ...noWait, fetchImpl: f.fetchImpl, env });
    env.COINGECKO_API_KEY = SECRET;
    await expect(client.getSolDailyUsd(1, 2)).resolves.toEqual([]);
  });

  it("throws MissingApiKeyError naming the variable", async () => {
    const client = createCoinGeckoClient({ ...noWait, fetchImpl: fake(() => json({})).fetchImpl, env: {} });
    const err = await client.getSolDailyUsd(1, 2).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MissingApiKeyError);
    expect((err as Error).message).toContain("COINGECKO_API_KEY");
  });

  it("maps HTTP errors and shape drift to typed errors without leaking the key", async () => {
    const bad = createCoinGeckoClient({ ...noWait, fetchImpl: fake(() => json({}, 400)).fetchImpl, env: { COINGECKO_API_KEY: SECRET } });
    const e1 = await bad.getSolDailyUsd(1, 2).catch((e: unknown) => e);
    expect(e1).toBeInstanceOf(ProviderHttpError);
    expect((e1 as Error).message).not.toContain(SECRET);

    const drift = createCoinGeckoClient({ ...noWait, fetchImpl: fake(() => json({ prices: "nope" })).fetchImpl, env: { COINGECKO_API_KEY: SECRET } });
    const e2 = await drift.getSolDailyUsd(1, 2).catch((e: unknown) => e);
    expect(e2).toBeInstanceOf(ProviderShapeError);
    expect((e2 as Error).message).not.toContain(SECRET);
  });
});

describe("helius client", () => {
  it("POSTs a JSON-RPC request and returns the result", async () => {
    const f = fake(() => json({ jsonrpc: "2.0", id: "1", result: { data: [] } }));
    const client = createHeliusClient({ ...noWait, fetchImpl: f.fetchImpl, env: { HELIUS_API_KEY: SECRET } });
    const out = await client.getTransactionsForAddress(heliusRequest);
    expect(out).toEqual({ data: [], paginationToken: null, credits: 10 });
    const call = f.seen[0];
    expect(call?.url.startsWith("https://mainnet.helius-rpc.com/?api-key=")).toBe(true);
    expect(call?.init?.method).toBe("POST");
    const body = JSON.parse(String(call?.init?.body)) as { method: string; params: unknown[] };
    expect(body.method).toBe("getTransactionsForAddress");
    expect(body.params[0]).toBe(ADDR);
    expect(body.params[1]).toMatchObject({ limit: 10, transactionDetails: "signatures", maxSupportedTransactionVersion: 1 });
  });

  it("throws MissingApiKeyError naming HELIUS_API_KEY", async () => {
    const client = createHeliusClient({ ...noWait, fetchImpl: fake(() => json({})).fetchImpl, env: {} });
    const err = await client.getTransactionsForAddress(heliusRequest).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MissingApiKeyError);
    expect((err as Error).message).toContain("HELIUS_API_KEY");
  });

  it("maps JSON-RPC errors and HTTP errors without leaking the key", async () => {
    const rpcErr = createHeliusClient({
      ...noWait,
      fetchImpl: fake(() => json({ jsonrpc: "2.0", id: "1", error: { code: -32000, message: "boom" } })).fetchImpl,
      env: { HELIUS_API_KEY: SECRET },
    });
    const e1 = await rpcErr.getTransactionsForAddress(heliusRequest).catch((e: unknown) => e);
    expect(e1).toBeInstanceOf(HeliusError);
    expect(e1).toMatchObject({ code: -32000 });
    expect((e1 as Error).message).not.toContain(SECRET);

    const http = createHeliusClient({ ...noWait, fetchImpl: fake(() => json({}, 401)).fetchImpl, env: { HELIUS_API_KEY: SECRET } });
    const e2 = await http.getTransactionsForAddress(heliusRequest).catch((e: unknown) => e);
    expect(e2).toBeInstanceOf(ProviderHttpError);
    expect((e2 as Error).message).not.toContain(SECRET);
  });
});

describe("endpoint families", () => {
  const mint = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
  it("collapses CoinGecko mints, drops the query string", () => {
    expect(coingeckoFamilyOf(`https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${mint}/ohlcv/day?limit=1&x=y`)).toBe(
      "onchain/networks/solana/tokens/{mint}/ohlcv/day",
    );
    expect(coingeckoFamilyOf("https://pro-api.coingecko.com/api/v3/coins/solana/market_chart/range?vs_currency=usd")).toBe(
      "coins/solana/market_chart/range",
    );
    expect(coingeckoFamilyOf(`https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/${mint},${mint}`)).toBe(
      "onchain/simple/networks/solana/token_price/{mints}",
    );
  });
  it("names Helius calls by JSON-RPC method or parsed-events path, never the key", () => {
    const rpc = "https://mainnet.helius-rpc.com/?api-key=SECRET";
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTransactionsForAddress", params: [] });
    expect(heliusFamilyOf(rpc, { method: "POST", body })).toBe("getTransactionsForAddress");
    expect(heliusFamilyOf("https://mainnet.helius-rpc.com/v1/parsed-events/transactions?api-key=SECRET", { method: "POST", body: "{}" })).toBe(
      "parsed-events/transactions",
    );
    expect(heliusFamilyOf(rpc, { method: "POST", body: "not json" })).toBe("rpc-unknown");
  });
});
