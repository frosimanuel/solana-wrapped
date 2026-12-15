import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { compareRuns, coverageTable, flattenLeaves, renderWalletSection } from "@/lib/report/dry-run";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

function fixture(address: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join("fixtures", "report", `${address}.json`), "utf8")) as Record<string, unknown>;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe("flattenLeaves", () => {
  it("indexes arrays and nests objects", () => {
    const leaves = flattenLeaves({ a: { b: [1, { c: "x" }] }, d: null, e: [] });
    expect(Object.fromEntries(leaves)).toEqual({ "a.b[0]": 1, "a.b[1].c": "x", d: null, e: "[]" });
  });
});

describe("compareRuns", () => {
  it("reports nothing for three identical reports, generatedAt included", () => {
    const r = fixture(MIHAO);
    const later = { ...clone(r), generatedAt: "2026-12-15T00:00:00.000Z" };
    expect(compareRuns(r, clone(r), later)).toEqual([]);
  });

  it("calls a value the fallback changes 'method' and one only time changes 'drift', method first", () => {
    const baked = fixture(MIHAO);
    const today = clone(baked);
    (today.coverage as Record<string, unknown>).unpricedHoldings = 13;
    const withPool = clone(today);
    (withPool.coverage as Record<string, unknown>).noPriceHistory = 80;
    (withPool.coverage as Record<string, unknown>).tokensPoolFilled = 9;
    const changes = compareRuns(baked, today, withPool);
    expect(changes.map((c) => [c.path, c.cause])).toEqual([
      ["coverage.noPriceHistory", "method"],
      ["coverage.tokensPoolFilled", "method"],
      ["coverage.unpricedHoldings", "drift"],
    ]);
    expect(changes[0]).toMatchObject({ baked: 97, today: 97, withPool: 80 });
    expect(changes[1]).toMatchObject({ baked: undefined, today: undefined, withPool: 9 });
  });
});

describe("coverageTable and renderWalletSection", () => {
  it("lists the coverage counters from the reports, never computed", () => {
    const baked = fixture(MIHAO);
    const rows = coverageTable(baked, baked, baked);
    const byLabel = Object.fromEntries(rows.map((r) => [r.label, r.baked]));
    const c = baked.coverage as Record<string, unknown>;
    expect(byLabel["coverage.tokensRequested"]).toBe(c.tokensRequested);
    expect(byLabel["coverage.tokensPriced"]).toBe(c.tokensPriced);
    expect(byLabel["coverage.tokensPoolFilled"]).toBeUndefined();
  });

  it("renders call counts, the coverage table and the change rows", () => {
    const baked = fixture(MIHAO);
    const withPool = clone(baked);
    (withPool.coverage as Record<string, unknown>).tokensPoolFilled = 4;
    const md = renderWalletSection({
      address: MIHAO,
      baked,
      today: baked,
      withPool,
      callsToday: 136,
      callsWithPool: 14,
      poolFamilies: { "coingecko:onchain/networks/solana/tokens/{mint}/pools": 5 },
    });
    expect(md).toContain(`## ${MIHAO}`);
    expect(md).toContain("136 for the run with today's pricing, 14 more");
    expect(md).toContain("| `coverage.tokensPoolFilled` | (absent) | (absent) | 4 |");
    expect(md).toContain("1 report values change because of the pool fallback; 0 change only");
  });
});
