import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { FetchImpl } from "@/lib/clients/fetch-with-budget";
import { createLiveApi } from "@/lib/report/percentile/sampler/api-live";

// Audit items 1 and 2 (docs/research/test-audit.md section 5, R1). The fake fetch records every request;
// the assertions are on what createLiveApi SENT, not on what the fake returned.
// Shapes: docs/research/coingecko-probe-2026-12-01.md (wallets/{addr}/trades) and fixtures/README.md.

const KEY = "test-key-never-real-1234";
const WALLET = "FkaLnX17cXZGyeu3kZGdHCNdFMJJzBrPPYVvd18B3MZp";
const FROM = 1_795_996_800; // 2026-11-30T00:00:00Z
const TO = FROM + 29 * 86_400;
const BASE = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";

function fixture(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(`fixtures/coingecko/${name}`, "utf8")) as Record<string, unknown>;
}

interface Seen {
  readonly url: URL;
  readonly headers: Record<string, string>;
}

function fakeFetch(respond: (seen: Seen, n: number) => { body: unknown; status?: number }): { impl: FetchImpl; seen: Seen[] } {
  const seen: Seen[] = [];
  const impl: FetchImpl = async (input, init) => {
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => {
      headers[k] = v;
    });
    const entry = { url: new URL(String(input)), headers };
    seen.push(entry);
    const out = respond(entry, seen.length - 1);
    return new Response(JSON.stringify(out.body), { status: out.status ?? 200, headers: { "content-type": "application/json" } });
  };
  return { impl, seen };
}

function api(impl: FetchImpl): ReturnType<typeof createLiveApi> {
  return createLiveApi(KEY, 50, impl, 1000);
}

describe("createLiveApi walletTrades request contract (audit-1)", () => {
  it("audit-1: requests wallets/{wallet}/trades with from, to, per_page=300 and the x-cg-pro-api-key header, no cursor on page 1", async () => {
    const { impl, seen } = fakeFetch(() => ({ body: fixture("wallet-trades-empty.json") }));
    await api(impl).walletTrades(WALLET, FROM, TO, null);
    expect(seen).toHaveLength(1);
    const { url, headers } = seen[0] as Seen;
    expect(`${url.origin}${url.pathname}`).toBe(`${BASE}/wallets/${WALLET}/trades`);
    expect(url.searchParams.get("from")).toBe(String(FROM));
    expect(url.searchParams.get("to")).toBe(String(TO));
    expect(url.searchParams.get("per_page")).toBe("300");
    expect(url.searchParams.has("cursor")).toBe(false);
    expect(headers["x-cg-pro-api-key"]).toBe(KEY);
    expect(url.toString()).not.toContain(KEY);
  });

  it("audit-1: the 30-day window the probes documented stays inside the limit (to - from <= 30 days)", async () => {
    // Guards the fixture constants of this file: a window over 30 days is the documented HTTP 400.
    expect(TO - FROM).toBeLessThanOrEqual(30 * 86_400);
  });

  it("audit-1: sends the cursor URL-encoded when non-null and returns meta.next_cursor from the response", async () => {
    // The cursor parameter name is still unverified against the live API until the calibration slice: a rename shows up as this one RED.
    const page = { ...fixture("wallet-trades-bot-page1-trimmed.json"), meta: { next_cursor: "next/page+2==" } };
    const { impl, seen } = fakeFetch(() => ({ body: page }));
    const result = await api(impl).walletTrades(WALLET, FROM, TO, "cur/sor+1==");
    const { url } = seen[0] as Seen;
    expect(url.searchParams.get("cursor")).toBe("cur/sor+1==");
    expect(url.search).toContain(`cursor=${encodeURIComponent("cur/sor+1==")}`);
    expect(result.rows).toHaveLength(12);
    expect(result.nextCursor).toBe("next/page+2==");
    const first = result.rows[0];
    expect(first?.kind).toBe("sell");
    expect(first?.txHash).toBe("2189QzaUoA423aHbyJd8kVCYp4rGu7V4gtCYx1tcZznxGqUt95skUcbWfHtUo7LjFYDL5Li1kXZfYpcTB9eHPmUb");
  });

  it("audit-1: a response with meta.next_cursor null gives a null cursor, so paging stops", async () => {
    const page = { ...fixture("wallet-trades-bot-page1-trimmed.json"), meta: { next_cursor: null } };
    const { impl } = fakeFetch(() => ({ body: page }));
    const result = await api(impl).walletTrades(WALLET, FROM, TO, null);
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.nextCursor).toBeNull();
  });

  it("audit-1: the captured page's own meta.next_cursor is passed through untouched", async () => {
    const captured = fixture("wallet-trades-bot-page1-trimmed.json");
    const expected = (captured.meta as { next_cursor: string }).next_cursor;
    const { impl } = fakeFetch(() => ({ body: captured }));
    const result = await api(impl).walletTrades(WALLET, FROM, TO, null);
    expect(result.nextCursor).toBe(expected);
  });
});

describe("createLiveApi walletTrades empty and over-window responses (audit-2)", () => {
  it("audit-2: an empty window (HTTP 200, data: []) yields zero rows and a null cursor, no error", async () => {
    const { impl, seen } = fakeFetch(() => ({ body: fixture("wallet-trades-empty.json") }));
    const result = await api(impl).walletTrades(WALLET, FROM, TO, null);
    expect(seen).toHaveLength(1);
    expect(result.rows).toEqual([]);
    expect(result.nextCursor).toBeNull();
  });

  it("audit-2: a window over 30 days (HTTP 400) rejects naming the status and the path, never the key or the query", async () => {
    const overFrom = FROM - 40 * 86_400;
    const { impl, seen } = fakeFetch(() => ({ body: fixture("wallet-trades-error-400-window.json"), status: 400 }));
    const err = await api(impl).walletTrades(WALLET, overFrom, TO, null).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    const message = (err as Error).message;
    expect(message).toContain("400");
    expect(message).toContain(`/wallets/${WALLET}/trades`);
    expect(message).not.toContain(KEY);
    expect(message).not.toContain("from=");
    expect(message).not.toContain("per_page");
    // The over-window request itself carried the 41-day span, so the 400 is what the fake was answering.
    const { url } = seen[0] as Seen;
    expect(Number(url.searchParams.get("to")) - Number(url.searchParams.get("from"))).toBeGreaterThan(30 * 86_400);
  });

  // BUG(audit-2): createLiveApi throws a plain Error("CoinGecko HTTP 400 ..."), so callers cannot tell a window error from a 5xx by type (ProviderHttpError carries .status).
  it.fails("audit-2: the 400 is a typed error carrying the HTTP status", async () => {
    const { impl } = fakeFetch(() => ({ body: fixture("wallet-trades-error-400-window.json"), status: 400 }));
    const err = await api(impl).walletTrades(WALLET, FROM - 40 * 86_400, TO, null).catch((e: unknown) => e);
    expect(err).toHaveProperty("status", 400);
  });
});
