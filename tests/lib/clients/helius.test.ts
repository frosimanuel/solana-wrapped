import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createHeliusClient, HeliusError, PARSED_EVENTS_BATCH_SIZE } from "@/lib/clients/helius";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(`fixtures/helius/${name}`, "utf8"));
}

interface RecordedCall {
  readonly url: string;
  readonly body: unknown;
}

function fakeFetch(bodies: readonly unknown[]): { fetchImpl: typeof fetch; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  let index = 0;
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body ?? "null")) });
    const body = bodies[Math.min(index, bodies.length - 1)];
    index += 1;
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const env = { HELIUS_API_KEY: "test-key" };
const noSleep = async (): Promise<void> => {};
const ADDRESS = "GxDC9e7SP9mzhDo4re5HbpLa2RW7gB9DtmThx4i4pXSq";

describe("getTransactionsForAddress", () => {
  it("pages signatures with the cursor from page 1 and counts 10 credits per call", async () => {
    const { fetchImpl, calls } = fakeFetch([fixture("signatures-page-1.json"), fixture("signatures-page-2.json")]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const base = { address: ADDRESS, limit: 20, transactionDetails: "signatures", maxSupportedTransactionVersion: 1 } as const;
    const first = await client.getTransactionsForAddress(base);
    expect(first.data).toHaveLength(20);
    expect(first.paginationToken).toBe("396798332:914");
    const second = await client.getTransactionsForAddress({ ...base, paginationToken: first.paginationToken ?? undefined });
    expect(second.data).toHaveLength(20);
    const firstSigs = new Set(first.data.map((row) => row.signature));
    expect(second.data.some((row) => firstSigs.has(row.signature))).toBe(false);
    const secondParams = (calls[1]?.body as { params: [string, Record<string, unknown>] }).params[1];
    expect(secondParams.paginationToken).toBe("396798332:914");
    expect(secondParams.maxSupportedTransactionVersion).toBe(1);
    expect(client.usage().credits).toBe(20);
  });

  it("maps startTime and endTime to filters.blockTime and tokenAccounts to filters", async () => {
    const { fetchImpl, calls } = fakeFetch([fixture("signatures-page-1.json")]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await client.getTransactionsForAddress({
      address: ADDRESS, startTime: 100, endTime: 200, limit: 5, transactionDetails: "signatures",
      maxSupportedTransactionVersion: 1, tokenAccounts: "balanceChanged",
    });
    const params = (calls[0]?.body as { params: [string, Record<string, unknown>] }).params[1];
    expect(params.filters).toEqual({ blockTime: { gte: 100, lte: 200 }, tokenAccounts: "balanceChanged" });
  });

  it("rejects limit above 1000 before calling", async () => {
    const { fetchImpl, calls } = fakeFetch([{}]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await expect(
      client.getTransactionsForAddress({ address: ADDRESS, limit: 1001, transactionDetails: "signatures", maxSupportedTransactionVersion: 1 }),
    ).rejects.toThrow(/limit/);
    expect(calls).toHaveLength(0);
  });

  it("throws HeliusError with the code when an HTTP 200 carries an error body", async () => {
    const { fetchImpl } = fakeFetch([fixture("rpc-error-version-1.json")]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const attempt = client.getTransactionsForAddress({ address: ADDRESS, limit: 5, transactionDetails: "signatures", maxSupportedTransactionVersion: 1 });
    await expect(attempt).rejects.toBeInstanceOf(HeliusError);
    await expect(attempt).rejects.toMatchObject({ code: -32015 });
  });

  it("counts 10 credits per 100 transactions in full mode", async () => {
    const full = fixture("hq48-pumpswap-full.json");
    const { fetchImpl } = fakeFetch([full]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const page = await client.getTransactionsForAddress({ address: ADDRESS, limit: 1000, transactionDetails: "full", maxSupportedTransactionVersion: 1 });
    expect(page.data).toHaveLength(8);
    expect(page.malformed).toBe(0);
    expect(client.usage().credits).toBe(10);
  });
});

describe("parseTransactions", () => {
  it("sends batches of at most the batch size and marks credits unknown", async () => {
    const entries = fixture("hq48-pumpswap-parsed-events.json");
    const { fetchImpl, calls } = fakeFetch([entries]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const signatures = Array.from({ length: PARSED_EVENTS_BATCH_SIZE + 1 }, (_, i) => `sig${i}`);
    const result = await client.parseTransactions(signatures);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toContain("/v1/parsed-events/transactions");
    expect((calls[0]?.body as { transactions: string[] }).transactions).toHaveLength(PARSED_EVENTS_BATCH_SIZE);
    expect((calls[1]?.body as { transactions: string[] }).transactions).toHaveLength(1);
    expect(result.calls).toBe(2);
    expect(result.credits).toBeNull();
    expect(result.entries.length).toBe(4);
  });

  it("detects an error body", async () => {
    const { fetchImpl } = fakeFetch([fixture("rpc-error-limit-1001.json")]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await expect(client.parseTransactions(["a"])).rejects.toMatchObject({ code: -32602 });
  });
});

describe("getAccountInfo", () => {
  it("returns exists false for a null value", async () => {
    const { fetchImpl } = fakeFetch([{ jsonrpc: "2.0", id: 1, result: { context: { slot: 1 }, value: null } }]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    expect(await client.getAccountInfo(ADDRESS)).toEqual({ exists: false });
  });
});

describe("getAssetBatch (D-062)", () => {
  const A = "2DNCgyXQEEgKLBqPtaAjb4cyQiYFhsMqTzhcmzhbpump";
  const B = "353bt7pHmW4mUXzaPvq3WGCpfaJMNoSHRtpKsqdbpump";
  const C = "3kRQDKAwkHTvXjL8KrvT5thQ46JzkD8XoLfVFbFFpump";
  const asset = (id: string, symbol: string, name: string): unknown => ({ id, content: { metadata: { symbol, name } }, token_info: { symbol } });

  it("names a batch in ONE call: getAssetBatch with params.ids, null entries skipped", async () => {
    const { fetchImpl, calls } = fakeFetch([{ jsonrpc: "2.0", id: "1", result: [asset(A, "CI", "Charity Inu"), null, asset(C, "tipr", "tipr")] }]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    const names = await client.getAssetBatch([A, B, C]);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.body).toMatchObject({ method: "getAssetBatch", params: { ids: [A, B, C] } });
    expect(names).toEqual({ [A]: { symbol: "CI", name: "Charity Inu" }, [C]: { symbol: "tipr", name: "tipr" } });
  });

  it("falls back to token_info.symbol when the metadata has none", async () => {
    const odd = { id: A, content: { metadata: { name: "Charity Inu" } }, token_info: { symbol: "CI" } };
    const { fetchImpl } = fakeFetch([{ jsonrpc: "2.0", id: "1", result: [odd] }]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    expect(await client.getAssetBatch([A])).toEqual({ [A]: { symbol: "CI", name: "Charity Inu" } });
  });

  it("makes no call for an empty list, and counts the call in usage", async () => {
    const { fetchImpl, calls } = fakeFetch([{ jsonrpc: "2.0", id: "1", result: [asset(A, "CI", "Charity Inu")] }]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    expect(await client.getAssetBatch([])).toEqual({});
    expect(calls).toHaveLength(0);
    await client.getAssetBatch([A]);
    expect(client.usage().calls).toBe(1);
  });

  it("splits more than 1000 ids into calls of at most 1000", async () => {
    const ids = Array.from({ length: 1001 }, (_, i) => `id${i}`);
    const { fetchImpl, calls } = fakeFetch([{ jsonrpc: "2.0", id: "1", result: [] }]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await client.getAssetBatch(ids);
    expect(calls).toHaveLength(2);
    expect((calls[0]?.body as { params: { ids: string[] } }).params.ids).toHaveLength(1000);
  });

  it("a JSON-RPC error body throws HeliusError", async () => {
    const { fetchImpl } = fakeFetch([{ jsonrpc: "2.0", id: "1", error: { code: -32602, message: "bad ids" } }]);
    const client = createHeliusClient({ env, fetchImpl, sleep: noSleep });
    await expect(client.getAssetBatch([A])).rejects.toBeInstanceOf(HeliusError);
  });
});
