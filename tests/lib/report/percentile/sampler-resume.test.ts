import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WSOL_MINT, type Candle } from "@/lib/report/graveyard";
import type { WalletTradeRow } from "@/lib/report/percentile";
import {
  createCallLedger,
  createDiskStore,
  createLedgerFetch,
  runSampler,
  withCache,
  type CgSampleApi,
} from "@/lib/report/percentile/sampler";

function tmp(): string {
  return mkdtempSync(path.join(tmpdir(), "sampler-resume-"));
}

describe("createDiskStore", () => {
  it("persists values across instances and returns undefined for a miss", () => {
    const dir = tmp();
    const a = createDiskStore(dir);
    expect(a.get('["k",1]')).toBeUndefined();
    a.set('["k",1]', '{"v":1}');
    const b = createDiskStore(dir);
    expect(b.get('["k",1]')).toBe('{"v":1}');
  });

  it("stores each key in its own hashed file, never using the raw key as a path", () => {
    const dir = tmp();
    const store = createDiskStore(dir);
    store.set("../../etc/passwd", "x");
    const files = readdirSync(dir, { recursive: true }).map(String);
    expect(files.some((f) => f.includes("passwd"))).toBe(false);
    expect(store.get("../../etc/passwd")).toBe("x");
  });

  it("treats an unreadable (truncated) entry as a miss instead of crashing", () => {
    const dir = tmp();
    const store = createDiskStore(dir);
    store.set("key", "{}");
    const file = readdirSync(dir, { recursive: true }).map(String).find((f) => f.endsWith(".json"));
    expect(file).toBeDefined();
    writeFileSync(path.join(dir, file!), "{\"half");
    expect(createDiskStore(dir).get("key")).toBeUndefined();
  });
});

describe("createCallLedger", () => {
  const day1 = new Date("2026-12-02T10:00:00Z");
  const day2 = new Date("2026-12-03T00:00:01Z");

  it("counts per UTC day, persists, and refuses call cap + 1", () => {
    const dir = tmp();
    const ledger = createCallLedger({ dir, dailyCap: 3, now: () => day1 });
    ledger.take();
    ledger.take();
    const again = createCallLedger({ dir, dailyCap: 3, now: () => day1 });
    expect(again.usedToday()).toBe(2);
    again.take();
    expect(() => again.take()).toThrowError(/daily cap/);
    expect(again.usedToday()).toBe(3);
  });

  it("starts a new count on a new UTC day", () => {
    const dir = tmp();
    const a = createCallLedger({ dir, dailyCap: 1, now: () => day1 });
    a.take();
    expect(() => a.take()).toThrow();
    const b = createCallLedger({ dir, dailyCap: 1, now: () => day2 });
    expect(b.usedToday()).toBe(0);
    expect(() => b.take()).not.toThrow();
  });

  it("rejects a non-positive cap", () => {
    expect(() => createCallLedger({ dir: tmp(), dailyCap: 0 })).toThrow();
  });
});

describe("createLedgerFetch", () => {
  it("counts every HTTP attempt (retries included) and blocks the one over the cap before it is sent", async () => {
    const ledger = createCallLedger({ dir: tmp(), dailyCap: 2 });
    let sent = 0;
    const f = createLedgerFetch(async () => {
      sent += 1;
      return new Response("{}");
    }, ledger);
    await f("https://x.test/a");
    await f("https://x.test/b");
    await expect(f("https://x.test/c")).rejects.toThrow(/daily cap/);
    expect(sent).toBe(2);
  });
});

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

function countingApi(): { api: CgSampleApi; calls: { n: number } } {
  const calls = { n: 0 };
  const api: CgSampleApi = {
    async listPools(source, page) {
      calls.n += 1;
      return Array.from({ length: 10 }, (_, i) => `${source}-${page}-pool-${i}`);
    },
    async poolTradeAddresses(pool) {
      calls.n += 1;
      return { addresses: [`${pool}-a`, `${pool}-b`, `${pool}-c`], nextCursor: null };
    },
    async walletTrades(wallet, from) {
      calls.n += 1;
      const isNewest = from > Date.parse("2026-11-01T00:00:00Z") / 1000;
      return { rows: isNewest ? retailRows(wallet, from) : [], nextCursor: null };
    },
    async tokenOhlcvDay() {
      calls.n += 1;
      const dead: Candle[] = [[Date.parse("2026-01-10T00:00:00Z") / 1000, 1, 1, 1, 1, 500]];
      return dead;
    },
  };
  return { api, calls };
}

const base = {
  asOf: "2026-12-01",
  mix: { top: 2, mid: 0, trending: 0, new: 0 },
  pagesPerPool: 1,
  targetCandidates: 3000,
  seedCallCap: 400,
  maxCalls: 10_000,
  walletCallCap: 25,
  tokenCallCap: 8000,
  scriptGitSha: "test",
  method: "test-method",
  generatedAt: "2026-12-05",
} as const;

describe("resumable run over the disk store", () => {
  it("a restart over the same directory re-spends nothing and yields the same sample set", async () => {
    const dir = tmp();
    const first = countingApi();
    const r1 = await runSampler(withCache(first.api, createDiskStore(dir)), base);
    expect(first.calls.n).toBeGreaterThan(0);
    const second = countingApi();
    const r2 = await runSampler(withCache(second.api, createDiskStore(dir)), base);
    expect(second.calls.n).toBe(0);
    expect(r2.artifact.sampleSetSha256).toBe(r1.artifact.sampleSetSha256);
  });

  it("a run killed by the cap resumes where it stopped: no call is repeated", async () => {
    const dir = tmp();
    const first = countingApi();
    const r1 = await runSampler(withCache(first.api, createDiskStore(dir)), { ...base, maxCalls: 30 });
    expect(r1.log.stoppedByCap).toBe(true);
    const spent = first.calls.n;
    const second = countingApi();
    const r2 = await runSampler(withCache(second.api, createDiskStore(dir)), base);
    const cold = countingApi();
    await runSampler(cold.api, base);
    expect(second.calls.n).toBe(cold.calls.n - spent);
    expect(r2.log.stoppedByCap).toBe(false);
  });
});

describe("kept target and the per-wallet log", () => {
  it("stops as soon as keptTarget wallets are kept", async () => {
    const { api } = countingApi();
    const r = await runSampler(api, { ...base, keptTarget: 2 });
    expect(r.artifact.sampleSize).toBe(2);
    expect(r.log.stopReason).toBe("kept-target");
  });

  it("calls onWallet once per probed wallet with verdict, calls and metrics", async () => {
    const { api } = countingApi();
    const lines: { wallet: string; kept: boolean; droppedBy: string | null; calls: number }[] = [];
    const r = await runSampler(api, { ...base, keptTarget: 3, onWallet: (l) => lines.push(l) });
    expect(lines).toHaveLength(r.artifact.counts.probed as number);
    expect(lines.every((l) => l.wallet.length > 0 && typeof l.calls === "number")).toBe(true);
    expect(lines.filter((l) => l.kept)).toHaveLength(3);
  });

  it("records why it stopped when the cap is hit", async () => {
    const { api } = countingApi();
    const r = await runSampler(api, { ...base, maxCalls: 12 });
    expect(r.log.stopReason).toBe("max-calls");
  });
});
