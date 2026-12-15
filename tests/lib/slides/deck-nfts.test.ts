import { describe, expect, it } from "vitest";
import demoReport from "@/fixtures/report/demo-report.json";
import demoExtras from "@/fixtures/report/demo-extras.json";
import { reportExtrasSchema } from "@/lib/report/extras-schema";
import { reportSchema } from "@/lib/report/types";
import { availableFrom, countedScreens, DECK_FLOOR, NFTS_MIN_HELD, NO_SWAP_SCREENS, planDeck, RESERVE_ORDER, type DeckFacts, type DeckShape } from "@/lib/slides/deck-shape";
import { toSlideViewModel, type NftsSlide } from "@/lib/slides/view-model";

// The NFT block is SYNTHETIC (no baked wallet carries one).
const NFTS = { count: 42, compressed: 30, topCollection: { id: "SYNTHETIC", name: "Mad Lads", count: 17 }, collections: 6, largestCollection: 17, asOf: "2026-12-14T12:00:00.000Z" };
const report = reportSchema.parse(demoReport);

function modelWith(nfts: Record<string, unknown> | undefined): ReturnType<typeof toSlideViewModel> {
  return toSlideViewModel(report, reportExtrasSchema.parse({ ...demoExtras, nfts }));
}
function nftsView(nfts: Record<string, unknown> | undefined): NftsSlide | undefined {
  const view = modelWith(nfts).slides.find((s) => s.key === "nfts");
  return view?.key === "nfts" ? view : undefined;
}

const FACTS: Omit<DeckFacts, "available"> = { tradeCount: 50, activeDays: 20, tokenCount: 20, deadCount: 0, checkedCount: 20, unrealizedShare: 0, hasRealizedWin: true };
const SHAPE_FACTS: Readonly<Record<DeckShape, Partial<Omit<DeckFacts, "available">>>> = {
  heavy: { tradeCount: 800 },
  degen: {},
  graveyard: { deadCount: 10, checkedCount: 20 },
  holder: { unrealizedShare: 0.9, hasRealizedWin: false },
  thin: { tradeCount: 5 },
};

describe("nfts in the deck plan", () => {
  it.each(Object.keys(SHAPE_FACTS) as DeckShape[])("%s: planned when available, absent when not", (shape) => {
    const facts = { ...FACTS, ...SHAPE_FACTS[shape] };
    const withIt = planDeck({ ...facts, available: new Set(["nfts"]) });
    expect(withIt.shape).toBe(shape);
    expect(withIt.keys).toContain("nfts");
    expect(planDeck({ ...facts, available: new Set() }).keys).not.toContain("nfts");
  });
  it("sits right after held (holder, thin) and after top5 (the other shapes)", () => {
    for (const shape of ["holder", "thin"] as const) {
      const keys = planDeck({ ...FACTS, ...SHAPE_FACTS[shape], available: new Set(["held", "nfts"]) }).keys;
      expect(keys[keys.indexOf("held") + 1]).toBe("nfts");
    }
    for (const shape of ["heavy", "degen", "graveyard"] as const) {
      const keys = planDeck({ ...FACTS, ...SHAPE_FACTS[shape], available: new Set(["top5", "nfts"]) }).keys;
      expect(keys[keys.indexOf("top5") + 1]).toBe("nfts");
    }
  });
  it("a wallet with no swaps gets it, after held", () => {
    const keys = planDeck({ ...FACTS, tradeCount: 0, available: new Set(["held", "nfts", "solyear"]) }).keys;
    expect(NO_SWAP_SCREENS).toContain("nfts");
    expect(keys).toEqual(["intro", "totals", "held", "nfts", "solyear", "card", "utility"]);
  });
  it("is not a reserve screen and counts toward the floor like any wallet screen", () => {
    expect(RESERVE_ORDER).not.toContain("nfts");
    const thinKeys = planDeck({ ...FACTS, tradeCount: 5, available: new Set(["nfts"]) }).keys;
    expect(countedScreens(thinKeys)).toBe(countedScreens(planDeck({ ...FACTS, tradeCount: 5, available: new Set() }).keys) + 1);
    expect(DECK_FLOOR).toBeGreaterThan(0);
  });
  it("availableFrom: needs the block and at least NFTS_MIN_HELD", () => {
    const input = { tradeCount: 10, hasBestOrWorst: false, deadCount: null, hasPercentile: false, hasCounterfactual: false };
    const extras = (count: number) => reportExtrasSchema.parse({ ...demoExtras, nfts: { ...NFTS, count } });
    expect(availableFrom(extras(NFTS_MIN_HELD), input).has("nfts")).toBe(true);
    expect(availableFrom(extras(NFTS_MIN_HELD - 1), input).has("nfts")).toBe(false);
    expect(availableFrom(reportExtrasSchema.parse(demoExtras), input).has("nfts")).toBe(false);
  });
});

describe("nfts in the view model", () => {
  it("builds the slide from extras.nfts with its copy, provenance and one punchline", () => {
    const view = nftsView(NFTS);
    expect(view?.data?.count).toBe(42);
    expect(view?.hero?.text).toBe("42");
    expect(view?.label).toBe("NFTs");
    expect(view?.headline).toBe("NFTs in this wallet");
    expect(view?.subline).toBe("Counted today. Airdrops count too.");
    expect(view?.setup).toBe("Not everything in here is a token.");
    expect(view?.source).toBe("NFTs held today, from Helius. As of December 14.");
    expect(view?.provenance.entries).toEqual([expect.objectContaining({ source: "helius", endpoint: "getAssetsByOwner (DAS)", window: "As of December 14" })]);
    expect(view?.punchlines.map((p) => p.text)).toEqual(["17 of the 42 NFTs here are Mad Lads. The rest keep them company."]);
    expect(modelWith(NFTS).slides.map((s) => s.key)).toContain("nfts");
  });
  it("skips when extras.nfts is absent or holds only 2", () => {
    expect(nftsView(undefined)).toBeUndefined();
    expect(nftsView({ ...NFTS, count: 2, topCollection: undefined })).toBeUndefined();
    expect(nftsView({ ...NFTS, count: 3, topCollection: undefined })).toBeDefined();
  });
  it("never uses the banned words on the slide", () => {
    const view = nftsView(NFTS);
    expect(JSON.stringify(view)).not.toMatch(/\bmint|collected|let go|floor/i);
  });
});
