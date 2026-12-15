import { describe, expect, it } from "vitest";
import a from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import b from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import c from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import d from "@/fixtures/report/demo-report.json";
import { reportSchema } from "@/lib/report/types";
import { pickShape, planDeck, quizKindFor, type DeckFacts } from "@/lib/slides/deck-shape";
import { factsFromReport } from "./deck-facts";

// Table: docs/plans/wave-c.md 2.1, first match wins: graveyard, thin, holder, heavy, degen.
const BASE: Omit<DeckFacts, "available"> = {
  tradeCount: 50,
  activeDays: 20,
  tokenCount: 20,
  deadCount: 0,
  checkedCount: 20,
  unrealizedShare: 0,
  hasRealizedWin: true,
};
function shapeOf(patch: Partial<Omit<DeckFacts, "available">>): string {
  return pickShape({ ...BASE, ...patch });
}

describe("pickShape on the baked wallets", () => {
  it.each([
    ["28K7 (35 trades, 5 dead of 12)", a, "graveyard"],
    ["5FZf (640 trades, 2 dead of 25)", b, "heavy"],
    // FKey is degen now: 3 dead of 10 tokens is 30%, under the 40% graveyard rule (re-baked 2026-12-04, 24 trades).
    ["FKey (24 trades, 3 dead of 10)", c, "degen"],
    ["demo wallet (1284 trades, no extras)", d, "heavy"],
  ])("%s", (_name, json, shape) => {
    expect(pickShape(factsFromReport(reportSchema.parse(json)))).toBe(shape);
  });
});

// No baked wallet is a graveyard wallet any more, so the branch keeps a real-report test through a derived fixture:
// FKey cloned with one named mutation, a 4th dead token added to the graveyard (4 of 10 tokens = 40%).
describe("pickShape on a derived real report", () => {
  it("FKey with 4 dead of 10 is graveyard (mutation: one more tombstone in the graveyard section)", () => {
    const derived = reportSchema.parse(JSON.parse(JSON.stringify(c)));
    const graveyard = derived.sections.find((s) => s.kind === "graveyard");
    if (graveyard?.kind !== "graveyard") throw new Error("FKey fixture has no graveyard section");
    graveyard.tokens.push({ mint: "DerivedDeadMint1111111111111111111111111111111", symbol: "DEAD4", deathDate: "2026-10-03" });
    const facts = factsFromReport(derived);
    expect(facts.deadCount).toBe(4);
    expect(facts.tokenCount).toBe(10);
    expect(pickShape(facts)).toBe("graveyard");
  });
});

describe("pickShape boundaries", () => {
  it("graveyard: 39.9% dead is not graveyard, 40% is", () => {
    expect(shapeOf({ tokenCount: 1000, checkedCount: 1000, deadCount: 399 })).not.toBe("graveyard");
    expect(shapeOf({ tokenCount: 1000, checkedCount: 1000, deadCount: 400 })).toBe("graveyard");
  });
  it("graveyard: 2 dead is not graveyard even at 40%, 3 dead is", () => {
    expect(shapeOf({ checkedCount: 5, deadCount: 2 })).not.toBe("graveyard");
    expect(shapeOf({ checkedCount: 5, deadCount: 3 })).toBe("graveyard");
  });
  it("graveyard needs a graveyard check at all", () => {
    expect(shapeOf({ checkedCount: null, deadCount: null })).not.toBe("graveyard");
  });
  it("thin: 9 trades is thin, 10 is not", () => {
    expect(shapeOf({ tradeCount: 9, activeDays: 3 })).toBe("thin");
    expect(shapeOf({ tradeCount: 10, activeDays: 3 })).not.toBe("thin");
  });
  it("heavy: 199 trades over 100 days is degen, 200 is heavy", () => {
    expect(shapeOf({ tradeCount: 199, activeDays: 100 })).toBe("degen");
    expect(shapeOf({ tradeCount: 200, activeDays: 100 })).toBe("heavy");
  });
  it("heavy: 20 trades a day is heavy even under 200 trades", () => {
    expect(shapeOf({ tradeCount: 100, activeDays: 5 })).toBe("heavy");
    expect(shapeOf({ tradeCount: 99, activeDays: 5 })).toBe("degen");
  });
  // Review 5: 791 trades, 115 in one day, persona The Grinder, and the intro said "You bought and mostly held on".
  it("holder never fires at heavy volume or Grinder pace: that wallet is heavy", () => {
    expect(shapeOf({ unrealizedShare: 0.9, hasRealizedWin: false, tradeCount: 791, activeDays: 30 })).toBe("heavy");
    expect(shapeOf({ unrealizedShare: 0.9, hasRealizedWin: false, tradeCount: 120, activeDays: 4 })).toBe("heavy");
  });

  it("holder: unrealized share 0.49 is not holder, 0.5 is, unless there is a realized win", () => {
    expect(shapeOf({ unrealizedShare: 0.49, hasRealizedWin: false })).not.toBe("holder");
    expect(shapeOf({ unrealizedShare: 0.5, hasRealizedWin: false })).toBe("holder");
    expect(shapeOf({ unrealizedShare: 0.9, hasRealizedWin: true })).not.toBe("holder");
  });
  it("first match wins: a graveyard-heavy wallet with 5 trades is graveyard, not thin", () => {
    expect(shapeOf({ tradeCount: 5, checkedCount: 5, deadCount: 4 })).toBe("graveyard");
  });
});

describe("quiz question by shape", () => {
  it.each([["heavy", "q1"], ["holder", "q1"], ["thin", "q1"], ["degen", "q2"], ["graveyard", "q2"]] as const)("%s asks %s", (shape, kind) => {
    expect(quizKindFor(shape)).toBe(kind);
  });
});

describe("planDeck", () => {
  it("zero trades keeps the empty state", () => {
    const plan = planDeck({ ...BASE, tradeCount: 0, available: new Set(["quiz", "day1"]) });
    expect(plan.keys).toEqual(["intro", "totals", "card", "utility"]);
  });
  it("the Phase 5 screens never appear, even when listed as available", () => {
    const plan = planDeck({ ...BASE, available: new Set(["narr", "when"]) });
    expect(plan.keys).not.toContain("narr");
    expect(plan.keys).not.toContain("when");
  });
  it("the keys are in master order", () => {
    const plan = planDeck({ ...BASE, available: new Set(["quiz", "trades", "percentile", "rhythm", "day1"]) });
    expect(plan.keys).toEqual(["intro", "quiz", "totals", "day1", "rhythm", "trades", "percentile", "persona", "card", "utility"]);
  });
});
