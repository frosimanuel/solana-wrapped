import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WSOL_MINT } from "@/lib/report/graveyard";
import {
  classifyWallet,
  isActive,
  isBotB1,
  isBotB2,
  isBotB3,
  isBotB4,
  parseWalletTradeRows,
  type WalletTradeRow,
} from "@/lib/report/percentile";

function fixtureRows(name: string): readonly WalletTradeRow[] {
  return parseWalletTradeRows(JSON.parse(readFileSync(`fixtures/coingecko/${name}`, "utf8")));
}

function row(i: number, ts: number, over: Partial<WalletTradeRow> = {}): WalletTradeRow {
  return { id: `r${i}`, txHash: `tx${i}`, timestamp: ts, kind: "buy", fromToken: WSOL_MINT, toToken: `Mint${i}`, volumeUsd: 5, ...over };
}

describe("bot filter B1", () => {
  it("the bot fixture shape (rows spanning two minutes) padded to 300 rows is dropped", () => {
    const base = fixtureRows("wallet-trades-bot-page1-trimmed.json");
    expect(base.length).toBe(12);
    const spanSeconds = Math.max(...base.map((r) => r.timestamp)) - Math.min(...base.map((r) => r.timestamp));
    expect(spanSeconds).toBeLessThan(180);
    const padded = Array.from({ length: 300 }, (_, i) => ({ ...base[i % base.length]!, id: `p${i}`, txHash: `t${i}` }));
    expect(isBotB1(padded)).toBe(true);
  });
  it("a page with fewer than 300 rows is not B1; 300 rows spanning 24h or more is not B1", () => {
    expect(isBotB1(fixtureRows("wallet-trades-Hq48-30d.json"))).toBe(false);
    const slow = Array.from({ length: 300 }, (_, i) => row(i, 1_800_000_000 - i * 300));
    expect(isBotB1(slow)).toBe(false);
  });
});

describe("bot filter B2", () => {
  it("40 distinct mints in one UTC day drops, 39 keeps", () => {
    const day = Date.parse("2026-05-05T12:00:00Z") / 1000;
    expect(isBotB2(Array.from({ length: 40 }, (_, i) => row(i, day + i, { toToken: `M${i}` })))).toBe(true);
    expect(isBotB2(Array.from({ length: 39 }, (_, i) => row(i, day + i, { toToken: `M${i}` })))).toBe(false);
  });
  it("mints spread over different days do not add up", () => {
    const day = Date.parse("2026-05-05T12:00:00Z") / 1000;
    expect(isBotB2(Array.from({ length: 60 }, (_, i) => row(i, day + i * 86400, { toToken: `M${i}` })))).toBe(false);
  });
});

describe("bot filter B3", () => {
  function roundTrips(gap: number, count: number): WalletTradeRow[] {
    const out: WalletTradeRow[] = [];
    for (let i = 0; i < count; i += 1) {
      const t = 1_790_000_000 + i * 1000;
      out.push(row(i * 2, t, { kind: "buy", fromToken: WSOL_MINT, toToken: `M${i}` }));
      out.push(row(i * 2 + 1, t + gap, { kind: "sell", fromToken: `M${i}`, toToken: WSOL_MINT }));
    }
    return out;
  }
  it("a 60 second round trip counts, 61 seconds does not", () => {
    expect(isBotB3(roundTrips(60, 10))).toBe(true);
    expect(isBotB3(roundTrips(61, 10))).toBe(false);
  });
  it("needs at least 10 buys", () => {
    expect(isBotB3(roundTrips(5, 9))).toBe(false);
  });
});

describe("activity floor and classification", () => {
  it("needs 10 distinct tx hashes", () => {
    expect(isActive(Array.from({ length: 9 }, (_, i) => row(i, i)))).toBe(false);
    expect(isActive(Array.from({ length: 10 }, (_, i) => row(i, i)))).toBe(true);
    const sameHash = Array.from({ length: 20 }, (_, i) => row(i, i, { txHash: "same" }));
    expect(isActive(sameHash)).toBe(false);
  });
  it("classifyWallet reports the first rule that fires, each rule on its own", () => {
    const day = Date.parse("2026-05-05T12:00:00Z") / 1000;
    const b2 = Array.from({ length: 40 }, (_, i) => row(i, day + i, { toToken: `M${i}` }));
    expect(classifyWallet(b2, { requireActive: false })).toEqual({ kept: false, droppedBy: "B2" });
    expect(classifyWallet([row(1, 1)], { requireActive: true })).toEqual({ kept: false, droppedBy: "inactive" });
    expect(classifyWallet([row(1, 1)], { requireActive: false })).toEqual({ kept: true, droppedBy: null });
  });
});

describe("bot filter B4 (dust, D-036)", () => {
  function dust(trades: number, usdEach: number): WalletTradeRow[] {
    return Array.from({ length: trades }, (_, i) => row(i, 1_790_000_000 + i * 7200, { toToken: `M${i % 3}`, volumeUsd: usdEach }));
  }
  it("an average trade under $1 is a bot, exactly $1 is kept", () => {
    expect(isBotB4(dust(20, 0.99))).toBe(true);
    expect(isBotB4(dust(20, 1))).toBe(false);
    expect(isBotB4(dust(20, 25))).toBe(false);
  });
  it("uses volume over trades (one trade per tx hash), not per row", () => {
    const rows = [row(1, 1, { txHash: "same", volumeUsd: 0.4 }), row(2, 2, { txHash: "same", volumeUsd: 0.5 })];
    expect(isBotB4(rows)).toBe(true);
  });
  it("no trades is not B4 (that is the inactive rule)", () => {
    expect(isBotB4([])).toBe(false);
  });
  it("classifyWallet applies B4 on full rows only, after the inactive check, never on the probe page", () => {
    expect(classifyWallet(dust(20, 0.05), { requireActive: true })).toEqual({ kept: false, droppedBy: "B4" });
    expect(classifyWallet(dust(20, 0.05), { requireActive: false })).toEqual({ kept: true, droppedBy: null });
    expect(classifyWallet(dust(3, 0.05), { requireActive: true })).toEqual({ kept: false, droppedBy: "inactive" });
    expect(classifyWallet(dust(20, 5), { requireActive: true })).toEqual({ kept: true, droppedBy: null });
  });
});
