import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { BOOK_COLUMNS, bookRow, footerFacts, formatSignedMoney, NO_PRICE, NOT_KEPT } from "@/lib/ledger/books";
import { buildLedger } from "@/lib/ledger/build";
import { buildLedgerSeed, type SeedInput } from "@/lib/ledger/seed";
import { getLedger, LEDGER_TTL_SECONDS, ledgerKey, readLedger, writeLedger } from "@/lib/ledger/store";
import { ledgerSchema } from "@/lib/ledger/types";
import { writeLedgerAfterAssemble } from "@/lib/report/stages/assemble";
import type { DailySeries, TokenPnl } from "@/lib/report/pricing/types";
import { holdSolResultUsd } from "@/lib/report/stages/sol-hold";
import { reportSchema, type Report } from "@/lib/report/types";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FIXTURES = ["28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K", MIHAO, "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS"];

function fixture(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(path.resolve(process.cwd(), `fixtures/report/${address}.json`), "utf8")));
}

const MINT = "SynthA11111111111111111111111111111111111111";
const DEAD = "SynthD11111111111111111111111111111111111111";
const T0 = Date.parse("2026-03-01T12:00:00Z") / 1000;

function pnl(over: Partial<TokenPnl> & { mint: string }): TokenPnl {
  return {
    realizedUsd: 0,
    unrealizedUsd: null,
    qty: 0,
    unknownQty: 0,
    avgCostUsd: 0,
    buys: 0,
    sells: 0,
    tradedUsd: 0,
    realizations: [],
    openingOnly: false,
    dust: false,
    valuedAt: "none",
    currentPriceUsd: null,
    holdingValueUsd: null,
    ...over,
  };
}

const SOL: DailySeries = {
  mint: "So11111111111111111111111111111111111111112",
  denomination: "usd",
  candles: new Map([
    ["2026-03-01", { day: "2026-03-01", close: 100, volumeUsd: null }],
    ["2026-03-02", { day: "2026-03-02", close: 110, volumeUsd: null }],
  ]),
  origin: "coins/market_chart/range",
  endpoint: "coins/solana/market_chart/range",
  coingeckoCoinId: "solana",
};

function seedInput(): SeedInput {
  const buys = [
    { mint: MINT, signature: "b1", blockTime: T0, qty: 100, unitPriceUsd: 1, costUsd: 100 },
    { mint: DEAD, signature: "b2", blockTime: T0, qty: 10, unitPriceUsd: 2, costUsd: 20 },
  ];
  const sells = [{ mint: MINT, signature: "s1", blockTime: T0 + 86_400, qty: 50, unitPriceUsd: 1.8, proceedsUsd: 90 }];
  return {
    ledger: {
      perToken: new Map([
        [MINT, pnl({ mint: MINT, realizedUsd: 40, unrealizedUsd: 15, qty: 50, avgCostUsd: 1, buys: 1, sells: 1, holdingValueUsd: 65, valuedAt: "candle", currentPriceUsd: 1.3 })],
        [DEAD, pnl({ mint: DEAD, realizedUsd: 0, unrealizedUsd: -20, qty: 10, avgCostUsd: 2, buys: 1, holdingValueUsd: 0 })],
      ]),
      buys,
      sells,
    },
    events: [
      { blockTime: T0, mints: [MINT, DEAD], isSwap: true },
      { blockTime: T0 + 86_400, mints: [MINT], isSwap: true },
    ],
    graveyard: [{ mint: DEAD, status: "dead", diedOn: "2026-03-02" }],
    sol: SOL,
    asOfDay: "2026-03-02",
    dollars: new Set(),
  };
}

function spyCache(): { cache: Cache; sets: () => number } {
  const inner = createMemoryCache();
  let sets = 0;
  const cache: Cache = {
    ...inner,
    get: (k) => inner.get(k),
    set: async (k, v, ttl) => {
      sets += 1;
      return inner.set(k, v, ttl);
    },
    setIfAbsent: async (k, v, ttl) => {
      sets += 1;
      return inner.setIfAbsent(k, v, ttl);
    },
  };
  return { cache, sets: () => sets };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("buildLedger from a baked report (no seed)", () => {
  it.each(FIXTURES)("%s: validates, copies coverage verbatim, report source, honest nulls", (address) => {
    const report = fixture(address);
    const ledger = buildLedger(report);
    expect(ledgerSchema.safeParse(ledger).success).toBe(true);
    expect(ledger.coverage).toEqual(report.coverage ?? null);
    expect(ledger.coverage).not.toBeNull();
    expect(ledger.source).toBe("report");
    expect(ledger.lastSyncedAt).toBe(report.generatedAt);
    expect(ledger.positions.length).toBeGreaterThan(0);
    for (const p of ledger.positions) {
      expect(p.source).toBe("report");
      expect(p.boughtUsd).toBeNull();
      expect(p.soldUsd).toBeNull();
      expect(p.pnlUsd).toBeNull();
      expect(p.realizedUsd).toBeNull();
      expect(["dead", "unknown"]).toContain(p.status);
    }
    for (const row of ledger.dailyRows) expect(row.holdSolResultUsd).toBeNull();
  });

  it("mihao: top-token swaps and volume come straight from the report", () => {
    const report = fixture(MIHAO);
    const ledger = buildLedger(report);
    for (const t of report.extras?.topTokens ?? []) {
      const p = ledger.positions.find((x) => x.mint === t.token.mint);
      expect(p?.swaps).toBe(t.swaps);
      expect(p?.volumeUsd).toBe(t.volumeUsd);
    }
  });
});

describe("buildLedgerSeed (live pricing ledger)", () => {
  const seed = buildLedgerSeed(seedInput());
  const ledger = buildLedger(fixture(MIHAO), { seed, symbols: { [MINT]: "SYNTH", [DEAD]: "RIP" } });

  it("sums buys and sells per token and derives PnL as realized + unrealized", () => {
    const p = ledger.positions.find((x) => x.mint === MINT);
    expect(p).toMatchObject({ symbol: "SYNTH", boughtQty: 100, boughtUsd: 100, soldQty: 50, soldUsd: 90, swaps: 2, realizedUsd: 40, unrealizedUsd: 15, pnlUsd: 55, status: "held", source: "pricing-ledger" });
    expect(p?.firstActivity).toBe("2026-03-01");
    expect(p?.lastActivity).toBe("2026-03-02");
  });

  it("marks a graveyard token dead with its death date", () => {
    const p = ledger.positions.find((x) => x.mint === DEAD);
    expect(p).toMatchObject({ symbol: "RIP", status: "dead", deathDate: "2026-03-02", pnlUsd: -20 });
  });

  it("the last daily row's SOL-hold result equals the report's aggregate", () => {
    const input = seedInput();
    const last = seed.dailyRows.at(-1);
    expect(last?.date).toBe("2026-03-02");
    expect(last?.holdSolResultUsd).toBeCloseTo(holdSolResultUsd(input.ledger.buys, input.ledger.sells, SOL, "2026-03-02", input.dollars), 9);
    expect(seed.dailyRows[0]?.holdSolResultUsd).toBe(0);
    expect(last?.solUsd).toBe(110);
  });

  it("validates against the v1 schema", () => {
    expect(ledgerSchema.safeParse(ledger).success).toBe(true);
  });
});

describe("store", () => {
  it("writes wallet:<address>:ledger with a 90-day TTL and reads it back", async () => {
    const cache = createMemoryCache();
    const setSpy = vi.spyOn(cache, "set");
    const ledger = buildLedger(fixture(MIHAO));
    await writeLedger(ledger, cache);
    expect(ledgerKey(MIHAO)).toBe(`wallet:${MIHAO}:ledger`);
    expect(setSpy).toHaveBeenCalledWith(`wallet:${MIHAO}:ledger`, ledger, LEDGER_TTL_SECONDS);
    expect(LEDGER_TTL_SECONDS).toBe(90 * 24 * 60 * 60);
    expect(await getLedger(MIHAO, cache)).toEqual(ledger);
  });

  it("returns null when absent, invalid, or the cache throws", async () => {
    const cache = createMemoryCache();
    expect(await getLedger(MIHAO, cache)).toBeNull();
    await cache.set(ledgerKey(MIHAO), { schemaVersion: 99 });
    expect(await readLedger(MIHAO, cache)).toBeNull();
    const broken: Cache = { ...cache, get: () => Promise.reject(new Error("down")) };
    expect(await getLedger(MIHAO, broken)).toBeNull();
  });
});

describe("writeLedgerAfterAssemble (the one guarded write)", () => {
  it("does nothing when LEDGER_V1 is unset or not exactly 1", async () => {
    for (const env of [{}, { LEDGER_V1: "0" }, { LEDGER_V1: "true" }]) {
      const { cache, sets } = spyCache();
      expect(await writeLedgerAfterAssemble(fixture(MIHAO), { cache, env })).toBe(false);
      expect(sets()).toBe(0);
    }
  });

  it("writes once when LEDGER_V1=1", async () => {
    const { cache, sets } = spyCache();
    expect(await writeLedgerAfterAssemble(fixture(MIHAO), { cache, env: { LEDGER_V1: "1" } })).toBe(true);
    expect(sets()).toBe(1);
    expect(await getLedger(MIHAO, cache)).not.toBeNull();
  });

  it("logs and returns false, never throws, when the write fails or the report is invalid", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const broken: Cache = { ...createMemoryCache(), set: () => Promise.reject(new Error("full")) };
    await expect(writeLedgerAfterAssemble(fixture(MIHAO), { cache: broken, env: { LEDGER_V1: "1" } })).resolves.toBe(false);
    await expect(writeLedgerAfterAssemble({ not: "a report" }, { cache: createMemoryCache(), env: { LEDGER_V1: "1" } })).resolves.toBe(false);
    expect(warn).toHaveBeenCalledTimes(2);
  });
});

describe("books row model", () => {
  const ledger = buildLedger(fixture(MIHAO), { seed: buildLedgerSeed(seedInput()), symbols: { [MINT]: "SYNTH" } });

  it("one cell per column, each naming its ledger field and carrying its raw value", () => {
    const p = ledger.positions.find((x) => x.mint === MINT);
    if (p === undefined) throw new Error("missing position");
    const row = bookRow(p);
    expect(row.cells.map((c) => c.field)).toEqual([...BOOK_COLUMNS]);
    for (const c of row.cells) expect(c.value).toBe(p[c.field]);
    expect(row.cells.find((c) => c.field === "pnlUsd")?.text).toBe(formatSignedMoney(55));
  });

  it("renders null as the reason it is missing, never as zero or a bare dash", () => {
    const p = buildLedger(fixture(MIHAO)).positions[0];
    if (p === undefined) throw new Error("missing position");
    expect(bookRow(p).cells.find((c) => c.field === "boughtUsd")?.text).toBe(NOT_KEPT);
    const seeded = ledger.positions.find((x) => x.mint === MINT);
    if (seeded === undefined) throw new Error("missing position");
    expect(bookRow({ ...seeded, holdingValueUsd: null }).cells.find((c) => c.field === "holdingValueUsd")?.text).toBe(NO_PRICE);
  });

  it("shows a token's symbol uppercase as the deck does, keeping the ledger value and a short-mint name as they are", () => {
    const p = buildLedger(fixture(MIHAO)).positions.find((x) => x.symbol === "mihao");
    if (p === undefined) throw new Error("missing mihao position");
    const cell = bookRow(p).cells.find((c) => c.field === "symbol");
    expect(cell).toMatchObject({ value: "mihao", text: "MIHAO" });
    const unnamed = { ...p, symbol: `${p.mint.slice(0, 4)}…${p.mint.slice(-4)}` };
    expect(bookRow(unnamed).cells.find((c) => c.field === "symbol")?.text).toBe(unnamed.symbol);
  });

  it("signs PnL", () => {
    expect(formatSignedMoney(12)).toMatch(/^\+/);
    expect(formatSignedMoney(-12)).toMatch(/^−/);
  });

  it("footer facts point at real ledger paths, coverage and lastSyncedAt included", () => {
    const facts = footerFacts(ledger);
    const paths = facts.map((f) => f.path);
    expect(paths).toContain("lastSyncedAt");
    expect(paths).toContain("coverage.transactions");
    for (const f of facts) {
      const resolved = f.path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], ledger);
      expect(resolved).toBe(f.value);
    }
  });
});
