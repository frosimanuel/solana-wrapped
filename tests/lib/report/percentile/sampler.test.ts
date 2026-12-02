import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WSOL_MINT, type Candle } from "@/lib/report/graveyard";
import { parseSample, parseWalletTradeRows, type WalletTradeRow } from "@/lib/report/percentile";
import {
  buildWindows,
  collectCandidates,
  caveats,
  fetchWalletRows,
  runSampler,
  sampleSetSha256,
  withCache,
  type CgSampleApi,
  type WalletTradesPage,
} from "@/lib/report/percentile/sampler";

const AS_OF = "2026-12-01";
const YEAR_START = Date.parse("2026-01-01T00:00:00Z") / 1000;

function rowAt(id: string, ts: number, mint = "MintA"): WalletTradeRow {
  return { id, txHash: `h-${id}`, timestamp: ts, kind: "buy", fromToken: WSOL_MINT, toToken: mint, volumeUsd: 10 };
}

interface Call {
  readonly kind: string;
  readonly args: readonly unknown[];
}

function mockApi(overrides: Partial<CgSampleApi> = {}): { api: CgSampleApi; calls: Call[] } {
  const calls: Call[] = [];
  const api: CgSampleApi = {
    async listPools(source, page) {
      calls.push({ kind: "listPools", args: [source, page] });
      return Array.from({ length: 10 }, (_, i) => `${source}-pool-${i}`);
    },
    async poolTradeAddresses(pool, cursor) {
      calls.push({ kind: "poolTrades", args: [pool, cursor] });
      return { addresses: [`${pool}-w1`, `${pool}-w2`, "SharedWallet"], nextCursor: cursor === null ? "c1" : cursor === "c1" ? "c2" : null };
    },
    async walletTrades(wallet, from, to, cursor) {
      calls.push({ kind: "walletTrades", args: [wallet, from, to, cursor] });
      return { rows: [], nextCursor: null };
    },
    async tokenOhlcvDay(mint) {
      calls.push({ kind: "ohlcv", args: [mint] });
      return [];
    },
    ...overrides,
  };
  return { api, calls };
}

describe("sampler windows", () => {
  it("builds 12 windows of 30 days minus 1 s back from asOf, W12 clipped to 2026-01-01", () => {
    const w = buildWindows(AS_OF);
    expect(w).toHaveLength(12);
    expect(w[0]!.to).toBe(Date.parse("2026-12-01T23:59:59Z") / 1000);
    for (const win of w.slice(0, 11)) expect(win.to - win.from).toBe(30 * 86400 - 1);
    expect(w[11]!.from).toBe(YEAR_START);
    expect(w[1]!.to).toBe(w[0]!.from - 1);
    expect(w.map((x) => x.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe("fetchWalletRows call ordering", () => {
  function cursorApi(cursorsPerWindow: number): { api: CgSampleApi; log: { window: number; cursor: string | null }[] } {
    const windows = buildWindows(AS_OF);
    const log: { window: number; cursor: string | null }[] = [];
    const base = mockApi().api;
    const api: CgSampleApi = {
      ...base,
      async walletTrades(_w, from, _to, cursor): Promise<WalletTradesPage> {
        const win = windows.find((x) => x.from === from)!.index;
        log.push({ window: win, cursor });
        const page = cursor === null ? 0 : Number(cursor.split("-")[2]);
        const next = page < cursorsPerWindow ? `c-${win}-${page + 1}` : null;
        return { rows: [rowAt(`${win}-${page}`, from + 10)], nextCursor: next };
      },
    };
    return { api, log };
  }

  const windows = buildWindows(AS_OF);
  const firstPage: WalletTradesPage = { rows: [rowAt("probe", windows[0]!.from + 5)], nextCursor: null };

  it("a retail wallet without cursors uses exactly 12 calls (probe + W2..W12 page 1)", async () => {
    const { api, log } = cursorApi(0);
    const r = await fetchWalletRows(api, "w", windows, firstPage, 25);
    expect(r.callsUsed).toBe(12);
    expect(log.map((l) => l.window)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(r.truncated).toBe(false);
  });

  it("calls 13-25 follow cursors round-robin from the oldest window and never exceed the cap", async () => {
    const { api, log } = cursorApi(5);
    const withCursor: WalletTradesPage = { rows: firstPage.rows, nextCursor: "c-1-1" };
    const r = await fetchWalletRows(api, "w", windows, withCursor, 25);
    expect(r.callsUsed).toBe(25);
    expect(log).toHaveLength(24);
    const cursorCalls = log.slice(11);
    expect(cursorCalls).toHaveLength(13);
    expect(cursorCalls.slice(0, 12).map((l) => l.window)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(cursorCalls.every((l) => l.cursor !== null)).toBe(true);
    expect(r.truncated).toBe(true);
  });

  it("a window with an unconsumed cursor at the cap sets truncated; none left means not truncated", async () => {
    const { api } = cursorApi(1);
    const r = await fetchWalletRows(api, "w", windows, { rows: firstPage.rows, nextCursor: null }, 25);
    expect(r.callsUsed).toBe(12 + 11);
    expect(r.truncated).toBe(false);
  });

  it("dedupes rows by id across pages and window edges", async () => {
    const base = mockApi().api;
    const api: CgSampleApi = {
      ...base,
      async walletTrades() {
        return { rows: [rowAt("same", 1_790_000_000)], nextCursor: null };
      },
    };
    const r = await fetchWalletRows(api, "w", windows, { rows: [rowAt("same", 1_790_000_000)], nextCursor: null }, 25);
    expect(r.rows).toHaveLength(1);
  });
});

describe("collectCandidates", () => {
  it("dedupes addresses across pools, exact case", async () => {
    const poolPage = JSON.parse(readFileSync("fixtures/coingecko/pool-trades-page.json", "utf8"));
    const fromFixture = (poolPage.data as { attributes: { tx_from_address: string } }[]).map((r) => r.attributes.tx_from_address);
    const { api } = mockApi({
      async poolTradeAddresses() {
        return { addresses: [...fromFixture, fromFixture[0]!.toLowerCase()], nextCursor: null };
      },
    });
    const r = await collectCandidates(api, { mix: { top: 2, mid: 0, trending: 0, new: 0 }, pagesPerPool: 1, targetCandidates: 3000, seedCallCap: 400 });
    const unique = new Set(fromFixture);
    const lowerOnlyExtra = fromFixture[0]!.toLowerCase() === fromFixture[0]! ? 0 : 1;
    expect(r.candidates.length).toBe(unique.size + lowerOnlyExtra);
    expect(new Set(r.candidates).size).toBe(r.candidates.length);
  });

  it("stops at the candidate target and at the seed-call cap", async () => {
    const a = mockApi();
    const r1 = await collectCandidates(a.api, { mix: { top: 10, mid: 10, trending: 10, new: 10 }, pagesPerPool: 3, targetCandidates: 5, seedCallCap: 400 });
    expect(r1.candidates).toHaveLength(5);
    const b = mockApi();
    const r2 = await collectCandidates(b.api, { mix: { top: 10, mid: 10, trending: 10, new: 10 }, pagesPerPool: 3, targetCandidates: 3000, seedCallCap: 7 });
    expect(r2.seedCalls).toBeLessThanOrEqual(7);
    expect(b.calls.length).toBeLessThanOrEqual(7);
  });
});

describe("sampleSetSha256", () => {
  it("is order-independent and differs for a different set", () => {
    expect(sampleSetSha256(["b", "a", "c"])).toBe(sampleSetSha256(["c", "b", "a"]));
    expect(sampleSetSha256(["a", "b"])).not.toBe(sampleSetSha256(["a", "c"]));
    expect(sampleSetSha256(["a"])).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("runSampler", () => {
  function retailRows(wallet: string, windowFrom: number): readonly WalletTradeRow[] {
    return Array.from({ length: 12 }, (_, i) => ({
      id: `${wallet}-${windowFrom}-${i}`,
      txHash: `${wallet}-${windowFrom}-${i}`,
      timestamp: windowFrom + i * 3600,
      kind: "buy",
      fromToken: WSOL_MINT,
      toToken: `Mint${i % 5}`,
      volumeUsd: 20 + i,
    }));
  }

  function runnable(overrides: Partial<CgSampleApi> = {}): { api: CgSampleApi; calls: Call[] } {
    const m = mockApi({
      async walletTrades(wallet, from) {
        m.calls.push({ kind: "walletTrades", args: [wallet, from] });
        const isNewest = from > Date.parse("2026-11-01T00:00:00Z") / 1000;
        return { rows: isNewest ? retailRows(wallet, from) : [], nextCursor: null };
      },
      async tokenOhlcvDay(mint) {
        m.calls.push({ kind: "ohlcv", args: [mint] });
        const dead: Candle[] = [[Date.parse("2026-01-10T00:00:00Z") / 1000, 1, 1, 1, 1, 500]];
        return dead;
      },
      ...overrides,
    });
    return { api: m.api, calls: m.calls };
  }

  const smallOptions = {
    asOf: AS_OF,
    mix: { top: 2, mid: 0, trending: 0, new: 0 },
    pagesPerPool: 1,
    targetCandidates: 3000,
    seedCallCap: 400,
    maxCalls: 10_000,
    walletCallCap: 25,
    tokenCallCap: 8000,
    scriptGitSha: "test",
    method: "test-method",
    generatedAt: "2026-12-05T00:00:00Z",
  } as const;

  it("builds a schema-valid artifact: sorted arrays, n = length, no wallet addresses in it", async () => {
    const { api } = runnable();
    const result = await runSampler(api, smallOptions);
    const parsed = parseSample(result.artifact);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const s = parsed.sample;
    expect(s.sampleSize).toBe(s.metrics.trades.length);
    expect(s.sampleSize).toBeGreaterThan(0);
    const text = JSON.stringify({ ...result.artifact, pools: undefined, scriptGitSha: undefined, sampleSetSha256: undefined });
    const addresses = new Set(result.keptAddresses);
    for (const a of addresses) expect(text.includes(a)).toBe(false);
    expect(text.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/)).toBeNull();
  });

  it("counts each bot rule and inactive wallets under their own counter", async () => {
    const day = Date.parse("2026-11-20T12:00:00Z") / 1000;
    const { api } = runnable({
      async walletTrades(wallet, from) {
        if (from < Date.parse("2026-11-01T00:00:00Z") / 1000) return { rows: [], nextCursor: null };
        if (wallet.endsWith("-w1")) {
          const many = Array.from({ length: 40 }, (_, i): WalletTradeRow => ({ id: `${wallet}${i}`, txHash: `${wallet}${i}`, timestamp: day + i, kind: "buy", fromToken: WSOL_MINT, toToken: `X${i}`, volumeUsd: 1 }));
          return { rows: many, nextCursor: null };
        }
        return { rows: [rowAt(`${wallet}-only`, day)], nextCursor: null };
      },
    });
    const { artifact } = await runSampler(api, smallOptions);
    const counts = artifact.counts as { droppedBot: { B1: number; B2: number; B3: number }; droppedInactive: number; sampleSize: number };
    expect(counts.droppedBot.B2).toBeGreaterThan(0);
    expect(counts.droppedBot.B1).toBe(0);
    expect(counts.droppedInactive).toBeGreaterThan(0);
    expect(counts.sampleSize).toBe(0);
  });

  it("D-036: a wallet whose average trade is under $1 is counted under B4 and never enters the sample", async () => {
    const { api } = runnable({
      async walletTrades(wallet, from) {
        const isNewest = from > Date.parse("2026-11-01T00:00:00Z") / 1000;
        if (!isNewest) return { rows: [], nextCursor: null };
        const rows = Array.from({ length: 12 }, (_, i): WalletTradeRow => ({ id: `${wallet}${i}`, txHash: `${wallet}${i}`, timestamp: from + i * 3600, kind: "buy", fromToken: WSOL_MINT, toToken: `M${i % 4}`, volumeUsd: 0.1 }));
        return { rows, nextCursor: null };
      },
    });
    const { artifact } = await runSampler(api, smallOptions);
    const counts = artifact.counts as { droppedBot: Record<string, number>; sampleSize: number; constants: Record<string, number> };
    expect(counts.droppedBot.B4).toBeGreaterThan(0);
    expect(counts.sampleSize).toBe(0);
    expect(counts.constants.BOT_DUST_AVG_TRADE_USD).toBe(1);
    expect(artifact.caveats.join(" ")).toContain("under $1");
  });

  it("token calls over the cap drop deadTokenPct to null", async () => {
    const { api } = runnable();
    const result = await runSampler(api, { ...smallOptions, tokenCallCap: 1 });
    expect(result.artifact.metrics.deadTokenPct).toBeNull();
    const ok = await runSampler(runnable().api, smallOptions);
    expect(ok.artifact.metrics.deadTokenPct).not.toBeNull();
  });

  it("--max-calls is a hard cap: stops cleanly and records it", async () => {
    const { api, calls } = runnable();
    const result = await runSampler(api, { ...smallOptions, maxCalls: 15 });
    expect(calls.length).toBeLessThanOrEqual(15);
    expect(result.log.stoppedByCap).toBe(true);
  });

  it("a second run over a warm cache makes zero network calls", async () => {
    const store = new Map<string, string>();
    const first = runnable();
    await runSampler(withCache(first.api, store), smallOptions);
    expect(first.calls.length).toBeGreaterThan(0);
    const second = runnable();
    const r = await runSampler(withCache(second.api, store), smallOptions);
    expect(second.calls).toHaveLength(0);
    expect(r.artifact.sampleSize).toBeGreaterThan(0);
  });
});

describe("trade rows from fixtures feed the pipeline types", () => {
  it("parses the retail fixture", () => {
    const rows = parseWalletTradeRows(JSON.parse(readFileSync("fixtures/coingecko/wallet-trades-Hq48-30d.json", "utf8")));
    expect(rows.length).toBe(16);
  });

  it("caveats() pluralises the partially read wallets", () => {
    expect(caveats(1)[3]).toBe("1 wallet with very heavy activity was read only partially, so its numbers are a lower bound and your rank may be overstated.");
    expect(caveats(5)[3]).toContain("5 wallets with very heavy activity were read only partially, so their numbers are lower bounds");
  });
});
