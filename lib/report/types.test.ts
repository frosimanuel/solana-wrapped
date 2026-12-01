import { describe, expect, it } from "vitest";
import { reportSchema } from "./types";

const provenance = { source: "coingecko", endpoint: "coins/solana/market_chart/range", window: "2026-01-01..2026-12-01" } as const;

const fixture = {
  address: "11111111111111111111111111111111",
  year: 2026,
  generatedAt: "2026-12-01T00:00:00.000Z",
  sections: [
    { kind: "totals", provenance, tradeCount: 12, realizedPnlUsd: 120.5 },
    { kind: "graveyard", provenance, tokens: [{ mint: "M", symbol: "DEAD", deathDate: "2026-11-24" }] },
    { kind: "counterfactual", provenance: { ...provenance, method: "average-cost" }, mint: "M", soldAt: "2026-03-01", peakMultiple: 10 },
    { kind: "percentile", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, percentile: 83.2, sampleSize: 1000, metric: "realizedPnlUsd" },
  ],
};

describe("reportSchema", () => {
  it("parses a fixture with all four slide kinds", () => {
    const r = reportSchema.parse(fixture);
    expect(r.sections).toHaveLength(4);
  });
  it("rejects a slide without provenance", () => {
    const bad = { ...fixture, sections: [{ kind: "totals", tradeCount: 1, realizedPnlUsd: 1 }] };
    expect(reportSchema.safeParse(bad).success).toBe(false);
  });
  it("rejects a year other than 2026 and unknown slide kinds", () => {
    expect(reportSchema.safeParse({ ...fixture, year: 2025 }).success).toBe(false);
    expect(reportSchema.safeParse({ ...fixture, sections: [{ kind: "nope", provenance }] }).success).toBe(false);
  });
});
