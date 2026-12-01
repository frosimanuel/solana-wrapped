import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSharePayload, type SharePayload } from "@/lib/api/share-card";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { buildCardModel, genericCardModel } from "@/lib/card/model";
import type { Report } from "@/lib/report/types";

const demo = JSON.parse(readFileSync("fixtures/report/demo-report.json", "utf8")) as Report;
export const demoPayload: SharePayload = buildSharePayload(demo, 1_764_590_400_000);

function payload(over: Partial<SharePayload>): SharePayload {
  return {
    address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
    year: 2026,
    generatedAt: "2026-12-01T12:00:00Z",
    graveyard: { count: 0, symbols: [] },
    bestMoment: null,
    percentileMethod: null,
    topToken: null,
    createdAt: 1,
    ...over,
  };
}

describe("buildCardModel on the demo payload", () => {
  const m = buildCardModel(demoPayload);
  it("leads with the percentile as a Top N% hero", () => {
    expect(m.kind).toBe("report");
    expect(m.headline).toBe("Top 12%");
    expect(m.label).toBe("of 1,000 sampled wallets, by trading volume");
  });
  it("shortens the address to 4 + ellipsis + 4", () => {
    expect(m.handle).toBe(`${demo.address.slice(0, 4)}…${demo.address.slice(-4)}`);
    expect(m.handle.length).toBe(9);
  });
  it("has at most three lines, with swaps, realized profit and the counterfactual", () => {
    expect(m.lines.map((l) => l.text)).toEqual(["1,284 swaps", "+$1.4K realized", "A token you sold on March 14 later hit 3.4x"]);
    expect(m.lines[1]?.tone).toBe("gain");
  });
  it("lists up to three graveyard symbols and the attribution constant", () => {
    expect(m.tokens.length).toBeLessThanOrEqual(3);
    expect(m.tokens[0]).toBe("PEPE2");
    expect(m.tokensLabel).toMatch(/dead token/);
    expect(m.attribution).toBe(ATTRIBUTION_TEXT);
    expect(m.year).toBe("2026 so far");
    expect(m.alt).toContain(ATTRIBUTION_TEXT);
  });
});

describe("edge payloads", () => {
  it("no trades and no data gives a quiet report card, not a crash", () => {
    const m = buildCardModel(payload({ tradeCount: 0 }));
    expect(m.kind).toBe("report");
    expect(m.headline).toBe("No swaps yet");
    expect(m.lines).toEqual([]);
    expect(m.tokens).toEqual([]);
  });
  it("hides the percentile under 5 swaps and falls back to the swap count", () => {
    const m = buildCardModel(payload({ tradeCount: 3, percentile: { metric: "volume", percentile: 99, sampleSize: 800 } }));
    expect(m.headline).toBe("3");
    expect(m.label).toBe("swaps in 2026 so far");
  });
  it("with only missing optional fields (truncated coverage) uses the graveyard", () => {
    const m = buildCardModel(payload({ graveyard: { count: 7, symbols: ["AAA", "BBB", "CCC"] } }));
    expect(m.headline).toBe("7");
    expect(m.label).toBe("dead tokens in your wallet's year");
    expect(m.tokens).toEqual(["AAA", "BBB", "CCC"]);
  });
  it("truncates very long token symbols and caps the list at three", () => {
    const m = buildCardModel(payload({ tradeCount: 50, graveyard: { count: 9, symbols: ["SUPERCALIFRAGILISTIC", "B", "", "C", "D"] } }));
    expect(m.tokens).toEqual(["SUPERCA...", "B", "C"]);
  });
  it("formats huge and tiny numbers compactly", () => {
    const big = buildCardModel(payload({ tradeCount: 2_500_000_000, realizedPnlUsd: -4_200_000_000_000 }));
    expect(big.headline).toBe("2.5B");
    expect(big.lines[0]?.text).toBe("-$4200B realized");
    expect(big.lines[0]?.tone).toBe("loss");
    const tiny = buildCardModel(payload({ tradeCount: 12, realizedPnlUsd: 0.004 }));
    expect(tiny.lines.map((l) => l.text)).toContain("break-even realized");
    const small = buildCardModel(payload({ tradeCount: 12, realizedPnlUsd: -3.456 }));
    expect(small.lines.map((l) => l.text)).toContain("-$3.46 realized");
  });
  it("top percent is clamped to at least 1 and ignores bad percentiles", () => {
    expect(buildCardModel(payload({ tradeCount: 20, percentile: { metric: "profit", percentile: 100, sampleSize: 5 } })).headline).toBe("Top 1%");
    expect(buildCardModel(payload({ tradeCount: 20, percentile: { metric: "profit", percentile: Number.NaN, sampleSize: 5 } })).headline).toBe("20");
  });
  it("skips a placeholder-method percentile in production and falls to the next headline", () => {
    const m = buildCardModel(demoPayload, { percentileMethod: "placeholder", isProduction: true });
    expect(m.headline).toBe("3.4x");
    expect(m.label).not.toMatch(/sampled/);
  });
  it("reads the method from the payload when no option is given", () => {
    const m = buildCardModel({ ...demoPayload, percentileMethod: "placeholder" }, { isProduction: true });
    expect(m.headline).toBe("3.4x");
  });
  it("keeps a placeholder percentile in development and a real one in production", () => {
    expect(buildCardModel(demoPayload, { percentileMethod: "placeholder", isProduction: false }).headline).toBe("Top 12%");
    expect(buildCardModel(demoPayload, { percentileMethod: "sampled", isProduction: true }).headline).toBe("Top 12%");
  });
  it("carries the best moment as a truncated sentence, null when absent", () => {
    expect(buildCardModel(demoPayload).bestMoment).toBe(demoPayload.bestMoment);
    expect(buildCardModel(payload({ tradeCount: 9, bestMoment: "You sold WIF 4 days before a 10x." })).bestMoment).toBe("You sold WIF 4 days before a 10x.");
    expect(buildCardModel(payload({ tradeCount: 9, bestMoment: null })).bestMoment).toBeNull();
    expect(buildCardModel(payload({ tradeCount: 9, bestMoment: "   " })).bestMoment).toBeNull();
    const long = buildCardModel(payload({ tradeCount: 9, bestMoment: "x".repeat(400) })).bestMoment;
    expect(long?.length).toBe(100);
    expect(long?.endsWith("...")).toBe(true);
  });
  it("the generic model has no best moment", () => {
    expect(genericCardModel().bestMoment).toBeNull();
  });
  it("never exposes more than the shortened address, even for odd input", () => {
    const m = buildCardModel(payload({ address: "<script>x</script>1234567890abcdefghijk" }));
    expect(m.handle.length).toBeLessThanOrEqual(9);
    expect(m.handle).not.toMatch(/[<>/]/);
  });
  it("the generic model has the wordmark story and no user data", () => {
    const g = genericCardModel();
    expect(g.kind).toBe("generic");
    expect(g.headline).toBe("A Solana year in review");
    expect(g.handle).toBe("");
    expect(g.attribution).toBe(ATTRIBUTION_TEXT);
  });
  it("a malformed payload degrades to the generic model", () => {
    expect(buildCardModel({} as unknown as SharePayload).kind).toBe("generic");
  });
});
