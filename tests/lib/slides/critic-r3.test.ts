// Critic round 3 (R3-02, R3-03, R3-05 and minors), pinned on the baked reports.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";
import { tradeSentence } from "@/components/slides/TradesSlide";
import { dotLevel } from "@/components/slides/RhythmSlide";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

function bakedModel(prefix: string): SlideViewModel {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet starts with ${prefix}`);
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
}

describe("R3-02/03: the saved or missed dollars are the What if hero", () => {
  it("FKey: the saved amount is the hero, and the held-SOL rows live on SOL's year with their window in words", () => {
    const model = bakedModel("FKey");
    const whatIf = model.slides.find((s) => s.key === "what-if");
    const solYear = model.slides.find((s) => s.key === "solyear");
    if (whatIf?.key !== "what-if" || solYear?.key !== "solyear") throw new Error("slides missing");
    const first = whatIf.data?.items[0];
    expect(first?.kind).toBe("dodged");
    expect(first?.saved).not.toBeNull();
    expect(whatIf.hero?.text).toBe(first?.saved);
    expect(whatIf.hero?.tag).toBe("saved by selling before the fall");
    expect(whatIf.data?.items.length).toBeGreaterThan(0);
    expect(solYear.data?.comparison).not.toBeNull();
    expect(solYear.data?.comparison?.sectionLabel).toContain("over the days you held each token");
  });
});

describe("R3-05: no line restates the hero", () => {
  it("a loss's sentence does not say the dollar loss the hero already shows", () => {
    const model = bakedModel("28K7");
    const trades = model.slides.find((s) => s.key === "trades");
    if (trades?.key !== "trades" || trades.data?.loss === null || trades.data === null) throw new Error("no loss");
    const loss = trades.data.loss;
    expect(loss.hero?.text.startsWith("-")).toBe(true);
    expect(tradeSentence(loss)).not.toContain(loss.amount);
    expect(tradeSentence(loss)).not.toContain("Loss on this trade");
  });

  it("the SOL year screen no longer renders its 'SOL fell N%' line", () => {
    const src = readFileSync("components/slides/SolYearSlide.tsx", "utf8");
    expect(src).not.toContain("d.changeLine");
  });

  it("the intro names the lead token once (the hero), not again in the hook sentence", () => {
    const intro = bakedModel("FKey").slides.find((s) => s.key === "intro");
    if (intro?.key !== "intro" || intro.data === null || intro.hero === null) throw new Error("no intro");
    const symbol = intro.hero.text;
    expect(intro.data.teaser.toUpperCase()).not.toContain(symbol);
    expect(intro.data.hook?.before.toUpperCase()).not.toContain(symbol);
  });

  it("SOL moments is only the worst day: no high or low, and absent when SOL never fell in a day", () => {
    for (const prefix of ["5FZf", "FKey", "28K7", "HfzG"]) {
      const slide = bakedModel(prefix).slides.find((s) => s.key === "solmoments");
      if (slide?.key !== "solmoments" || slide.data === null) continue;
      expect(Object.keys(slide.data).sort()).toEqual(["honestyLine", "worstDay"]);
    }
  });
});

describe("minors", () => {
  it("the receipt hides the failed-attempts row at zero", () => {
    for (const prefix of ["5FZf", "FKey", "28K7", "HfzG"]) {
      const totals = bakedModel(prefix).slides.find((s) => s.key === "totals");
      if (totals?.key !== "totals" || totals.data === null || totals.data.failedText === null) continue;
      expect(totals.data.failedText).not.toBe("0");
    }
  });

  it("rhythm dots: strength follows trades that day, the busiest day is the strongest", () => {
    expect(dotLevel(1, 30)).toBe(1);
    expect(dotLevel(15, 30)).toBe(2);
    expect(dotLevel(30, 30)).toBe(3);
    expect(dotLevel(5, 0)).toBe(1);
  });
});
