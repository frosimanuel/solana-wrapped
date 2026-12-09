import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { buildTicker } from "@/lib/slides/beats/ticker";
import { perpsLine } from "@/lib/slides/copy";
import { toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";
import { FKEY as FKEY_EXTRAS, extrasOf, withWaveC } from "./beats/beat-fixtures";

// Jupiter Perps: the deck says once, in plain words, that the wallet traded perps, counted in transactions.
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function fixture(): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${FKEY}.json`, "utf8")) as unknown);
}

function withPerps(report: Report, count: number | undefined): Report {
  const copy = structuredClone(report);
  if (copy.coverage === undefined) throw new Error("fixture has no coverage");
  if (count === undefined) delete (copy.coverage as { perpsTxCount?: number }).perpsTxCount;
  else copy.coverage = { ...copy.coverage, perpsTxCount: count };
  return copy;
}

function slide<K extends SlideView["key"]>(vm: SlideViewModel, key: K): Extract<SlideView, { key: K }> | undefined {
  return vm.slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
}

function mentions(vm: SlideViewModel): number {
  return JSON.stringify(vm.slides).split("traded perps").length - 1;
}

describe("perpsLine copy", () => {
  it("R2-08: says the numbers leave perps out (the deck counts swaps), in the same line, once", () => {
    expect(perpsLine(4)).toContain("We count swaps, so perps aren't in these numbers.");
  });
  it("says 1 transaction, and N transactions above one", () => {
    expect(perpsLine(1)).toBe("You also traded perps on Jupiter: 1 transaction. We count swaps, so perps aren't in these numbers.");
    expect(perpsLine(3)).toBe("You also traded perps on Jupiter: 3 transactions. We count swaps, so perps aren't in these numbers.");
    expect(perpsLine(1200)).toBe("You also traded perps on Jupiter: 1,200 transactions. We count swaps, so perps aren't in these numbers.");
  });
});

describe("buildTicker with a Perps count", () => {
  it("adds the line only for a count above zero", () => {
    expect(buildTicker(extrasOf(FKEY_EXTRAS), 3)?.facts).toContain("You also traded perps on Jupiter: 3 transactions. We count swaps, so perps aren't in these numbers.");
    expect(buildTicker(extrasOf(FKEY_EXTRAS), 0)?.facts.join(" ")).not.toContain("perps");
    expect(buildTicker(extrasOf(FKEY_EXTRAS))?.facts.join(" ")).not.toContain("perps");
  });

  it("counts toward the two facts the ticker needs", () => {
    const one = withWaveC(FKEY_EXTRAS, { fees: { usd: 0.11, sol: 0.001, failedCount: 0, tipsUsd: 0 }, airdrops: undefined, busiest: undefined });
    expect(buildTicker(one, 0)).toBeNull();
    expect(buildTicker(one, 2)?.facts).toEqual(["$0.11 in network fees.", "You also traded perps on Jupiter: 2 transactions. We count swaps, so perps aren't in these numbers."]);
  });
});

describe("the deck shows the Perps line once", () => {
  // R2-07: FKey's rhythm screen names the busiest day, so the small print drops "N trades in one day"; left with the Perps
  // line alone it is skipped and the line sits under the receipt. Either way it is said exactly once.
  it.each([[1], [3]])("N=%i is said once, on the small print or under the receipt", (count) => {
    const vm = toSlideViewModel(withPerps(fixture(), count));
    const onTicker = slide(vm, "ticker")?.data?.facts.includes(perpsLine(count)) === true;
    const onReceipt = slide(vm, "totals")?.data?.perpsLine === perpsLine(count);
    expect(onTicker !== onReceipt).toBe(true);
    expect(mentions(vm)).toBe(1);
  });

  it.each([[0], [undefined]])("nothing for %s", (count) => {
    const vm = toSlideViewModel(withPerps(fixture(), count));
    // Without the Perps line FKey's small print has one new fact (the receipt owns fees and failed, R1-07): no ticker.
    expect(slide(vm, "ticker")).toBeUndefined();
    expect(mentions(vm)).toBe(0);
  });

  it("a wallet with no swaps but Perps transactions says it on the totals sentence", () => {
    const base = fixture();
    const noSwap: Report = {
      ...base,
      sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 0, realizedPnlUsd: 0 }],
      coverage: { ...base.coverage!, transactions: 20, droppedUntouched: 0, droppedDust: 0, truncated: false, perpsTxCount: 12 },
      extras: {
        ...base.extras!,
        totals: { tokenCount: 0, volumeUsd: 0, activeDays: 0 },
        win: undefined,
        loss: undefined,
        counterfactuals: [],
        graveyardDetails: [],
        busiest: undefined,
        firstSwap: undefined,
        lastSwap: undefined,
        rhythm: undefined,
        topTokens: undefined,
        holdings: undefined,
        fees: { usd: 0.01, sol: 0.0001, failedCount: 0, tipsUsd: 0 },
      },
    };
    const vm = toSlideViewModel(noSwap);
    // The totals sentence is not drawn on screen; the line sits under the receipt (TotalsSlide renders perpsLine).
    expect(slide(vm, "totals")?.data?.hero).toBe("20 transactions, and not one swap.");
    expect(slide(vm, "totals")?.data?.perpsLine).toBe("You also traded perps on Jupiter: 12 transactions. We count swaps, so perps aren't in these numbers.");
    expect(mentions(vm)).toBe(1);
  });

  // Regression from the small-print dedupe: the receipt owns fees and failed, so a wallet whose only other small-print
  // fact is Perps has no ticker. The line then goes under the receipt, still once.
  it("a swap deck with Perps but no ticker says it under the receipt, once", () => {
    const base = withPerps(fixture(), 7);
    const noTicker: Report = { ...base, extras: { ...base.extras!, airdrops: undefined, busiest: undefined } };
    const vm = toSlideViewModel(noTicker);
    expect(slide(vm, "ticker")).toBeUndefined();
    expect(slide(vm, "totals")?.data?.noSwapReceipt).toBeUndefined();
    expect(slide(vm, "totals")?.data?.perpsLine).toBe("You also traded perps on Jupiter: 7 transactions. We count swaps, so perps aren't in these numbers.");
    expect(mentions(vm)).toBe(1);
  });

  it("with the ticker in the deck the receipt carries no Perps line", () => {
    // A second new fact (free tokens worth $50) keeps the small print in the deck.
    const base = withPerps(fixture(), 3);
    const withTicker: Report = { ...base, extras: { ...base.extras!, airdrops: { count: 2, valueUsd: 50 } } };
    const vm = toSlideViewModel(withTicker);
    expect(slide(vm, "ticker")?.data?.facts).toContain(perpsLine(3));
    expect(slide(vm, "totals")?.data?.perpsLine).toBeUndefined();
    expect(mentions(vm)).toBe(1);
  });
});
