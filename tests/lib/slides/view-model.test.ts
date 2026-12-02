import { describe, expect, it } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { slideExtrasSchema, type SlideExtras } from "@/lib/slides/extras";
import { reportSchema, type Report } from "@/lib/report/types";
import { SOL_PROVENANCE_LINE } from "@/lib/slides/copy";
import { toSlideViewModel } from "@/lib/slides/view-model";

const report: Report = reportSchema.parse(demoReport);
const extras: SlideExtras = slideExtrasSchema.parse(demoExtras);

function slide<K extends string>(vm: ReturnType<typeof toSlideViewModel>, key: K) {
  const found = vm.slides.find((s) => s.key === key);
  if (!found) throw new Error(`slide ${key} missing`);
  return found;
}

describe("toSlideViewModel (demo wallet)", () => {
  const vm = toSlideViewModel(report, extras);

  it("has the 12 slides in the copy doc order", () => {
    expect(vm.slides.map((s) => s.key)).toEqual([
      "intro", "totals", "busiest-day", "biggest-win", "biggest-loss", "counterfactual",
      "graveyard", "percentile", "airdrops-and-fees", "sol-story", "closing-card", "share-card",
    ]);
  });

  it("uses the headlines from slides-copy.md", () => {
    expect(slide(vm, "intro").headline).toBe("Your Solana year, wrapped");
    expect(slide(vm, "biggest-win").headline).toBe("Your best trade");
    expect(slide(vm, "graveyard").headline).toBe("The token graveyard");
  });

  it("shortens the address to first 4, three dots, last 4, and labels the period", () => {
    expect(vm.shortAddress).toBe("Demo...4GgZ");
    expect(vm.period).toBe("2026 so far");
  });

  it("the period reads 2026 once the year is over", () => {
    const late = toSlideViewModel({ ...report, generatedAt: "2027-01-02T00:00:00Z" }, extras);
    expect(late.period).toBe("2026");
  });

  it("formats the totals slide with the copy doc formats", () => {
    const s = slide(vm, "totals");
    if (s.key !== "totals" || s.data === null) throw new Error("totals empty");
    expect(s.data.trades).toBe("1,284 trades");
    expect(s.data.tokens).toBe("37 tokens");
    expect(s.data.volume).toBe("$182K traded");
  });

  it("builds tombstones and the graveyard count from the report", () => {
    const s = slide(vm, "graveyard");
    if (s.key !== "graveyard" || s.data === null) throw new Error("graveyard empty");
    expect(s.data.count).toBe("3 tokens");
    expect(s.data.tombstones[2]).toMatchObject({ token: { symbol: "RUGGY" }, lastActive: "August 3", lived: "203 days" });
    expect(s.data.moreCount).toBe(0);
  });

  it("turns the percentile into a Top N% rank, never a percentile", () => {
    const s = slide(vm, "percentile");
    if (s.key !== "percentile" || s.data === null) throw new Error("percentile empty");
    expect(s.data.headlineRank).toBe("Top 12%");
    expect(s.data.metricLabel).toBe("trading volume");
    expect(s.data.sample).toBe("1,000 wallets");
    expect(s.data.bars).toHaveLength(4);
  });

  it("names the counterfactual token through the mint and leaves unpriced tokens out of the numbers", () => {
    const s = slide(vm, "counterfactual");
    if (s.key !== "counterfactual" || s.data === null) throw new Error("cf empty");
    expect(s.data.items[0]?.token.symbol).toBe("WIF");
    expect(s.data.items[2]?.priced).toBe(false);
    expect(s.data.vsSol).toEqual({ label: "$300 ahead", ahead: true });
  });

  it("carries provenance from the report sections", () => {
    const s = slide(vm, "graveyard");
    expect(s.provenance.entries[0]?.endpoint).toContain("ohlcv");
    expect(s.provenance.summary).toContain("trading volume stays under $100");
  });

  it("gives every slide with a pool a punchline and the best moment for the card", () => {
    expect(slide(vm, "totals").punchlines.length).toBe(1);
    expect(vm.bestMoment).not.toBeNull();
  });

  it("flat metrics follow the dotted keys of punchlines.md", () => {
    expect(vm.metrics["totals.swaps"]).toBe(1284);
    expect(vm.metrics["graveyard.deadCount"]).toBe(3);
    expect(vm.metrics["percentile.bestTopPct"]).toBe(12);
    expect(vm.metrics["win.usd"]).toBe(1400);
  });
});

describe("toSlideViewModel (missing data)", () => {
  it("renders the empty text from the copy doc and never invents numbers", () => {
    const vm = toSlideViewModel(report, { ...extras, loss: undefined });
    const s = slide(vm, "biggest-loss");
    expect(s.data).toBeNull();
    expect(s.emptyText).toBe("No losing trades found. Suspiciously good.");
    expect(vm.metrics["loss.exists"]).toBe(false);
  });

  it("drops the airdrops and fees slide when both halves are missing", () => {
    const vm = toSlideViewModel(report, { ...extras, airdrops: undefined, fees: undefined });
    expect(vm.slides.some((s) => s.key === "airdrops-and-fees")).toBe(false);
  });

  it("zero-activity wallets get intro, totals and closing only (copy doc)", () => {
    const zero: Report = {
      ...report,
      sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 0, realizedPnlUsd: 0 }],
    };
    const vm = toSlideViewModel(zero, undefined);
    expect(vm.slides.map((s) => s.key)).toEqual(["intro", "totals", "closing-card"]);
    const intro = slide(vm, "intro");
    expect(intro.emptyText).toContain("No trades found for this wallet in 2026 so far");
    expect(slide(vm, "totals").punchlines[0]?.id.startsWith("totals-zero-")).toBe(true);
  });

  it("surfaces coverage flags as banners", () => {
    const vm = toSlideViewModel(report, {
      ...extras,
      coverage: { fallbackMode: true, sharingOff: true, pricedTopTokens: 40, truncatedAt: "2026-09-01" },
    });
    expect(vm.banners).toEqual({
      fallbackMode: true,
      sharingOff: true,
      pricedTopTokens: 40,
      truncatedAt: "September 1",
    });
  });
});

describe("D-018 numeric definitions in the view model", () => {
  const withFees = (tipsUsd: number): SlideExtras => ({
    ...extras,
    fees: { usd: 84, sol: 0.42, failedCount: 12, tipsUsd },
  });

  it("renders no tip stat when tips are 0, and no tip punchline or tip field", () => {
    const vm = toSlideViewModel(report, withFees(0));
    const s = slide(vm, "airdrops-and-fees");
    expect(s.key === "airdrops-and-fees" && s.data?.fees?.tips).toBeNull();
    expect(s.punchlines.some((p) => p.id === "fee-tips")).toBe(false);
    expect(JSON.stringify(vm).toLowerCase()).not.toContain("$0 went to tips");
  });

  it("renders the tip stat only for a positive value", () => {
    const vm = toSlideViewModel(report, withFees(75));
    const s = slide(vm, "airdrops-and-fees");
    expect(s.key === "airdrops-and-fees" && s.data?.fees?.tips).toBe("$75");
  });

  it("the SOL slide carries the provenance line in its data and its drawer", () => {
    const vm = toSlideViewModel(report, extras);
    const s = slide(vm, "sol-story");
    expect(SOL_PROVENANCE_LINE).toBe("SOL/USD daily prices from CoinGecko");
    expect(s.key === "sol-story" && s.data?.provenanceLine).toBe(SOL_PROVENANCE_LINE);
    expect(s.provenance.entries.some((e) => e.endpoint === "coins/solana/market_chart/range" && e.method === SOL_PROVENANCE_LINE)).toBe(true);
  });

  it("an empty SOL slide has no provenance line to show", () => {
    const vm = toSlideViewModel(report, { ...extras, solStory: undefined });
    expect(slide(vm, "sol-story").data).toBeNull();
  });

  it("user-facing text never says credits", () => {
    const vm = toSlideViewModel(report, extras);
    expect(JSON.stringify(vm).toLowerCase()).not.toContain("credit");
  });
});
