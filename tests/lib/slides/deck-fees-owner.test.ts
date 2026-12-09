import { describe, expect, it } from "vitest";
import type { SlideKey } from "@/lib/content/types";
import { planDeck, type DeckFacts } from "@/lib/slides/deck-shape";

// D-058, one owner per fact: TICKER carries the fees dollars and the failed count, so FEES never fills a short deck
// when ticker is in it. Hand-built facts: a thin wallet far short of the 10-screen floor.
function facts(available: readonly SlideKey[]): DeckFacts {
  return {
    tradeCount: 5,
    activeDays: 2,
    tokenCount: 2,
    deadCount: 0,
    checkedCount: 2,
    unrealizedShare: 0,
    hasRealizedWin: false,
    available: new Set<SlideKey>(available),
  };
}

describe("planDeck: fees is not a reserve while ticker is in the deck", () => {
  it("with ticker available, a short deck never gets fees", () => {
    const plan = planDeck(facts(["ticker", "fees", "solmoments"]));
    expect(plan.keys).toContain("ticker");
    expect(plan.keys).not.toContain("fees");
    expect(plan.keys).toContain("solmoments");
  });

  it("without ticker, fees can still fill a short deck", () => {
    const plan = planDeck(facts(["fees"]));
    expect(plan.keys).not.toContain("ticker");
    expect(plan.keys).toContain("fees");
  });
});

// The small print drops more often now (it no longer repeats the receipt's fees and failed). The fees screen shows the
// failed count, the dollars paid and a fixed sentence on what a fee is: both figures are the receipt's own rows, so it is
// no reserve while the receipt shows them either.
describe("planDeck: fees is not a reserve while the receipt shows the fees", () => {
  it("without ticker but with the receipt's Fees and Failed rows, a short deck never gets fees", () => {
    const plan = planDeck({ ...facts(["fees", "solmoments"]), receiptShowsFees: true });
    expect(plan.keys).not.toContain("ticker");
    expect(plan.keys).not.toContain("fees");
    expect(plan.keys).toContain("solmoments");
  });

  it("a receipt without the fee rows leaves fees free to fill a short deck", () => {
    expect(planDeck({ ...facts(["fees"]), receiptShowsFees: false }).keys).toContain("fees");
  });
});
