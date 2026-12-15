import { describe, expect, it } from "vitest";
import { extrasRich, type RichShape } from "@/tests/fixtures/extras-rich";
import { availableFrom, countedScreens, DECK_FLOOR, planDeck, type DeckFacts } from "@/lib/slides/deck-shape";
import type { SlideKey } from "@/lib/content/types";

// Synthetic extras-rich variants (one per shape). Trade and dead counts live in the report, not the extras, so each
// variant gets the counts that make its story true. The floor is 10 screens, percentile not counted; a shorter deck
// is never padded (wave-c.md 2.2).
interface Counts {
  readonly tradeCount: number;
  readonly deadCount: number;
}
const COUNTS: Readonly<Record<RichShape, Counts>> = {
  heavy: { tradeCount: 300, deadCount: 2 },
  degen: { tradeCount: 60, deadCount: 2 },
  "graveyard-heavy": { tradeCount: 15, deadCount: 3 },
  holder: { tradeCount: 40, deadCount: 0 },
  thin: { tradeCount: 3, deadCount: 0 },
};

function factsFor(name: RichShape, tradeCount?: number): DeckFacts {
  const extras = extrasRich[name];
  const counts = COUNTS[name];
  const trades = tradeCount ?? counts.tradeCount;
  return {
    tradeCount: trades,
    activeDays: extras.totals.activeDays,
    tokenCount: extras.totals.tokenCount,
    deadCount: counts.deadCount,
    checkedCount: Math.min(extras.totals.tokenCount, 25),
    unrealizedShare: extras.pnlUnrealizedShare ?? null,
    hasRealizedWin: extras.win?.realized === true,
    available: availableFrom(extras, {
      tradeCount: trades,
      hasBestOrWorst: extras.win !== undefined || extras.loss !== undefined,
      deadCount: counts.deadCount,
      hasPercentile: false,
      hasCounterfactual: extras.counterfactuals.some((c) => c.priced),
    }),
  };
}

const ALWAYS: readonly SlideKey[] = ["intro", "totals", "persona", "card", "utility"];

describe("deck floor on the synthetic extras-rich variants", () => {
  it.each([
    ["heavy", "heavy"],
    ["degen", "degen"],
    ["graveyard-heavy", "graveyard"],
    ["holder", "holder"],
    ["thin", "thin"],
  ] as const)("%s picks the %s shape and reaches the floor", (name, shape) => {
    const plan = planDeck(factsFor(name));
    expect(plan.shape).toBe(shape);
    expect(plan.keys.filter((k) => k !== "percentile").length).toBeGreaterThanOrEqual(DECK_FLOOR);
  });

  it("the thin variant lands on exactly 10, filled from the reserve in order", () => {
    const plan = planDeck(factsFor("thin"));
    expect(plan.keys).toEqual(["intro", "quiz", "totals", "day1", "held", "fees", "solyear", "solmoments", "persona", "card", "utility"]);
    // Wave 3: the utility screen closes every deck but is not counted (NOT_COUNTED), so 11 screens, 10 of them counted.
    expect(plan.keys).toHaveLength(DECK_FLOOR + 1);
    expect(countedScreens(plan.keys)).toBe(DECK_FLOOR);
  });

  it("a one-swap wallet cannot honestly reach 10: the deck is 9 and nothing pads it", () => {
    const plan = planDeck(factsFor("thin", 1));
    expect(plan.keys).toEqual(["intro", "totals", "day1", "held", "fees", "solyear", "solmoments", "persona", "card", "utility"]);
    expect(plan.keys).toHaveLength(DECK_FLOOR);
    expect(countedScreens(plan.keys)).toBe(DECK_FLOOR - 1);
  });

  it.each(["heavy", "degen", "graveyard-heavy", "holder", "thin"] as const)("%s never lists a screen without data (always-on screens aside)", (name) => {
    const facts = factsFor(name);
    const plan = planDeck(facts);
    for (const key of plan.keys) {
      if (ALWAYS.includes(key)) continue;
      expect(facts.available.has(key), `${name}: ${key} has no data`).toBe(true);
    }
  });

  it.each(["heavy", "degen", "graveyard-heavy", "holder", "thin"] as const)("%s never shows the Phase 5 screens", (name) => {
    const plan = planDeck(factsFor(name));
    expect(plan.keys).not.toContain("narr");
    expect(plan.keys).not.toContain("when");
  });

  it("only graveyard-heavy shows Dead on arrival, only the holder shows Survivors", () => {
    expect(planDeck(factsFor("graveyard-heavy")).keys).toContain("doa");
    expect(planDeck(factsFor("degen")).keys).not.toContain("doa");
    expect(planDeck(factsFor("holder")).keys).toContain("survivors");
    expect(planDeck(factsFor("heavy")).keys).not.toContain("survivors");
  });

  it("percentile is never counted toward the floor", () => {
    const facts = factsFor("thin");
    const withPct: DeckFacts = { ...facts, available: new Set([...facts.available, "percentile"]) };
    const plan = planDeck(withPct);
    expect(plan.keys).toContain("percentile");
    expect(plan.keys.filter((k) => k !== "percentile" && k !== "utility")).toHaveLength(DECK_FLOOR);
    expect(countedScreens(plan.keys)).toBe(DECK_FLOOR);
  });

  it("a long deck keeps every shape screen and adds no reserve", () => {
    const plan = planDeck(factsFor("heavy"));
    expect(plan.keys).toEqual(["intro", "quiz", "what-if", "graveyard", "totals", "busiest", "rhythm", "top5", "ticker", "solyear", "trades", "persona", "card", "utility"]);
  });
});
