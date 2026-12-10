import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema, type Report } from "@/lib/report/types";
import { buildTop5, TOP5_ONE_TOKEN_SHARE } from "@/lib/slides/beats/top5";
import { countedScreens, DECK_FLOOR } from "@/lib/slides/deck-shape";
import { bestTradeWhatIfHero, solResultNote, toSlideViewModel, TRADES_LONE_LOSS_MIN_USD, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";

// Critic round 2 on production decks. 4DaB is the live report as served on 2026-12-09 (GET /api/report/<address>, cached,
// no new report started): one token (GRAND, 775 of 791 swaps), no win, a $18 toughest trade, a -$1,119 result.
function live4DaB(): Report {
  const file = path.resolve(process.cwd(), "tests/lib/slides/fixtures/4DaB-live-2026-12-09.json");
  return reportSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

function baked(prefix: string): Report {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet ${prefix}`);
  return reportSchema.parse(JSON.parse(readFileSync(path.resolve(process.cwd(), "fixtures/report", `${address}.json`), "utf8")));
}

function slide<K extends SlideView["key"]>(vm: SlideViewModel, key: K): Extract<SlideView, { key: K }> | undefined {
  return vm.slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
}

function deckText(vm: SlideViewModel): string {
  return JSON.stringify(vm.slides);
}

describe("R2-01: an average is never worded as a floor", () => {
  it("4DaB persona: about 38 a day on average, never 'at least'", () => {
    const vm = toSlideViewModel(live4DaB());
    expect(slide(vm, "persona")?.data?.why).toBe("Why: 791 trades over 21 days of trading, about 38 a day on average.");
    expect(deckText(vm)).not.toMatch(/at least \d+ a day/);
  });
});

describe("R2-02: 'Your result' says what it counts", () => {
  it("4DaB: -$221 on what you sold plus -$898 on what you still hold add up to the -$1,119 row", () => {
    const sol = slide(toSlideViewModel(live4DaB()), "what-if")?.data?.sol;
    expect(sol?.yours).toBe("-$1,119");
    expect(sol?.resultNote).toBe("Your result: -$221 on what you sold, -$898 on what you still hold, at today's prices against what you paid.");
  });

  it("the two parts always add up to the shown result", () => {
    expect(solResultNote(-1119, -220.78, "compact")).toContain("-$221 on what you sold, -$898 on what you still hold");
    expect(solResultNote(120, 120.2, "compact")).toBe("Your result is what you made or lost on what you sold.");
    expect(solResultNote(-5.5, 0, "cents")).toBe("Your result: -$5.50 on what you still hold, at today's prices against what you paid.");
    expect(solResultNote(-5.5, undefined, "cents")).toBeNull();
  });
});

describe("R2-03: the cover's missed sale is never 'toughest'", () => {
  it("5FZf: the cover tag and sentence avoid 'toughest'; What if names MIHAO as the best trade too", () => {
    const vm = toSlideViewModel(baked("5FZf"));
    const intro = slide(vm, "intro");
    expect(intro?.hero?.tag).toBe("the one you let go too early");
    expect(intro?.data?.teaser).toBe("That one ran after you sold it. We'll get to what it cost.");
    expect(slide(vm, "trades")?.data?.win?.token.symbol).toBe("MIHAO");
    expect(slide(vm, "what-if")?.data?.hero).toMatch(/^Even your best trade kept running after one sale: you sold \$864 of MIHAO.*rose another 12x\.$/);
  });
});

describe("R2-07: no fact twice", () => {
  it("5FZf persona calls back to the sale without restating the What if sentence", () => {
    const vm = toSlideViewModel(baked("5FZf"));
    const why = slide(vm, "persona")?.data?.why ?? "";
    expect(why).toBe("Why: MIHAO, the one you let go too early.");
    expect(why).not.toMatch(/days before|jumped|\d+x/);
  });

  it("28K7: DOA folds into the graveyard and the deck stays at the floor", () => {
    const vm = toSlideViewModel(baked("28K7"));
    expect(slide(vm, "doa")).toBeUndefined();
    expect(slide(vm, "graveyard")?.provenance.notes).toContain("All 5 had no $100 day after the day you first traded them.");
    expect(countedScreens(vm.slides.map((s) => s.key))).toBeGreaterThanOrEqual(DECK_FLOOR);
  });
});

describe("R2-08: a one-token year", () => {
  it("4DaB top five is one line: 775 of your 791 trades were GRAND", () => {
    const top5 = slide(toSlideViewModel(live4DaB()), "top5");
    expect(top5?.data?.oneTokenLine).toBe("775 of your 791 trades were GRAND.");
    expect(top5?.data?.rows).toHaveLength(1);
    expect(top5?.data?.basis).toBe("Most traded");
    expect(top5?.setup).toBe("One token, almost every trade.");
  });

  it("the list stays a list at or under the share", () => {
    const extras = live4DaB().extras;
    expect(buildTop5(extras, 775 / TOP5_ONE_TOKEN_SHARE)?.oneTokenLine).toBeNull();
    expect(buildTop5(extras, 791)?.oneTokenLine).not.toBeNull();
    expect(buildTop5(extras)?.oneTokenLine).toBeNull();
  });

  it(`4DaB: a lone $18 toughest trade (no win, under $${TRADES_LONE_LOSS_MIN_USD}) gets no screen, and the deck holds the floor`, () => {
    const vm = toSlideViewModel(live4DaB());
    expect(slide(vm, "trades")).toBeUndefined();
    expect(countedScreens(vm.slides.map((s) => s.key))).toBeGreaterThanOrEqual(DECK_FLOOR);
  });

  it("a lone loss of $50 or more keeps its screen", () => {
    const r = live4DaB();
    const bigger: Report = { ...r, extras: { ...r.extras!, loss: { ...r.extras!.loss!, lossUsd: 60 } } };
    expect(slide(toSlideViewModel(bigger), "trades")).toBeDefined();
  });

  it("4DaB has no Perps activity, so no 'we count swaps' line is invented", () => {
    expect(deckText(toSlideViewModel(live4DaB()))).not.toContain("perps");
  });
});

describe("R2-14: the busiest day says day and hour once", () => {
  it("5FZf: date line carries the friendly hour; the sentence only the dollars", () => {
    const busiest = slide(toSlideViewModel(baked("5FZf")), "busiest");
    expect(busiest?.data?.hourLabel).toBe("around 5 am UTC");
    expect(busiest?.data?.sentence).toBe("About $10,629 moved that day.");
  });
});

describe("R4-02: the What if names the sale when the best trade ended on another day", () => {
  const hero = "You sold $494 of MUMU 2 days before it went 1.5x.";
  it("adds the sale day when the best trade was sold on a different day", () => {
    const sale = { soldOn: "May 12", when: "2 days before it went 1.5x", tradeSoldOn: "May 14" };
    expect(bestTradeWhatIfHero(hero, sale)).toBe("Even your best trade kept running after one sale: you sold $494 of MUMU on May 12, 2 days before it rose another 1.5x.");
  });
  it("R5-02: one sale of a 4.5x best trade before a later 3.6x reads as one sale and a further rise, not a second multiple", () => {
    const geeg = "You sold $105.84 of GEEG 1 day before it went 3.6x.";
    const sale = { soldOn: "November 29", when: "1 day before it went 3.6x", tradeSoldOn: "November 29" };
    expect(bestTradeWhatIfHero(geeg, sale)).toBe("Even your best trade kept running after one sale: you sold $105.84 of GEEG 1 day before it rose another 3.6x.");
    expect(bestTradeWhatIfHero("You sold $5 of X the same day it went 2x.")).toBe("Even your best trade kept running after one sale: you sold $5 of X the same day it rose another 2x.");
  });
  it("leaves the sentence alone when both end on the same day", () => {
    const sale = { soldOn: "May 14", when: "2 days before it went 1.5x", tradeSoldOn: "May 14" };
    expect(bestTradeWhatIfHero(hero, sale)).toBe("Even your best trade kept running after one sale: you sold $494 of MUMU 2 days before it rose another 1.5x.");
  });
});
