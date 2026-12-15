// Wave 2 (deck-open): the finding by slide 3. Pins the lead order, the regret quiz and the bridges on the baked reports.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SLIDE_KEYS } from "@/lib/content/types";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";
import { baseScreens, DECK_ORDER, LEAD_SCREENS, type DeckShape } from "@/lib/slides/deck-shape";
import { INTRO_CTA_GUESS, QUIZ_LEAD_DRAWER } from "@/lib/slides/copy";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

function bakedModel(prefix: string): SlideViewModel {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet starts with ${prefix}`);
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
}

const SHAPES: readonly DeckShape[] = ["heavy", "degen", "graveyard", "holder", "thin"];

describe("deck order (wave 2)", () => {
  it("DECK_ORDER is SLIDE_KEYS with What if and the graveyard moved behind the quiz", () => {
    expect([...DECK_ORDER].sort()).toEqual([...SLIDE_KEYS].sort());
    const at = DECK_ORDER.indexOf("quiz");
    expect(DECK_ORDER.slice(at + 1, at + 1 + LEAD_SCREENS.length)).toEqual(LEAD_SCREENS);
  });

  it.each(SHAPES)("%s: its screens follow DECK_ORDER, open with intro and quiz, and end with percentile, persona, card, utility", (shape) => {
    const keys = baseScreens(shape);
    expect(keys).toEqual(DECK_ORDER.filter((k) => keys.includes(k)));
    expect(keys.slice(0, 2)).toEqual(["intro", "quiz"]);
    expect(keys.slice(-4)).toEqual(["percentile", "persona", "card", "utility"]);
    const lead = LEAD_SCREENS.filter((k) => keys.includes(k));
    expect(keys.slice(2, 2 + lead.length)).toEqual(lead);
  });
});

describe("the baked decks open on the finding", () => {
  it("5FZf: intro, the regret quiz ($9,672), What if, the graveyard, then the rest of the stretch", () => {
    const model = bakedModel("5FZf");
    expect(model.slides.slice(0, 5).map((s) => s.key)).toEqual(["intro", "quiz", "what-if", "graveyard", "totals"]);
    const quiz = model.slides[1];
    expect(quiz?.key === "quiz" && quiz.data?.topic).toBe("regret");
    expect(quiz?.key === "quiz" && quiz.data?.answer).toBe("$9,672");
    expect(quiz?.key === "quiz" && quiz.data?.question).toBe("How much did selling MIHAO early cost you?");
    // The answer is What if's figure, so the quiz carries What if's CoinGecko source, never the trades quiz's.
    expect(quiz?.source).toBe(model.slides[2]?.source);
    expect(quiz?.provenance.entries).toEqual(model.slides[2]?.provenance.entries);
    expect(quiz?.provenance.summary).toBe(QUIZ_LEAD_DRAWER);
    const intro = model.slides[0];
    expect(intro?.key === "intro" && intro.data?.hook?.cta).toBe(INTRO_CTA_GUESS);
    // The What if sentence is not this lane's: it stays as it was (R2-03 included). The quiz's answer is its own figure.
    const whatIf = model.slides[2];
    expect(whatIf?.key === "what-if" && whatIf.data?.items[0]?.leftOnTable).toBe("$9,672");
    expect(model.slides[4]?.setup).toBe("The rest of your stretch.");
  });

  it("FKey keeps the trades quiz (its dodged lead is under $100); 28K7 gets the saved quiz", () => {
    const fkey = bakedModel("FKey");
    const fkeyQuiz = fkey.slides[1];
    expect(fkeyQuiz?.key === "quiz" && fkeyQuiz.data?.topic).toBe("trades");
    expect(fkeyQuiz?.setup).toBe("Take a guess.");
    expect(fkey.slides[4]?.setup).toBe("The rest of your year.");
    const w28k = bakedModel("28K7");
    const w28kQuiz = w28k.slides[1];
    expect(w28kQuiz?.key === "quiz" && w28kQuiz.data?.topic).toBe("saved");
    expect(w28kQuiz?.key === "quiz" && w28kQuiz.data?.answer).toBe("$339");
  });

  it("HfzG (no What if, no graveyard): the quiz still leads into the receipt", () => {
    const model = bakedModel("HfzG");
    expect(model.slides.slice(0, 3).map((s) => s.key)).toEqual(["intro", "quiz", "totals"]);
    expect(model.slides[1]?.setup).toBe("Before the receipt: take a guess.");
    expect(model.slides[2]?.setup).toBe("First, the receipt.");
  });
});
