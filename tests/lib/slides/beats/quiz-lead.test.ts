// Wave 2 (deck-open): the regret and saved questions ask what What if's lead sale cost or saved, before What if shows it.
import { describe, expect, it } from "vitest";
import { buildQuiz, LEAD_QUIZ_MIN_USD, SETUP_BEFORE_FINDING, type QuizLeadSale } from "@/lib/slides/beats/quiz";
import { hash32 } from "@/lib/slides/beats/shared";
import { FKEY, extrasOf } from "./beat-fixtures";

const A5FZF = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ"; // hash32 % 4 = 3
const MIHAO: QuizLeadSale = { kind: "missed", priced: true, symbol: "MIHAO", usd: 9671.6, label: "$9,672" };
const ORDER = ["regret", "saved", "trades"] as const;

function quiz(lead: QuizLeadSale | undefined, address = A5FZF): ReturnType<typeof buildQuiz> {
  return buildQuiz({ address, tradeCount: 24, extras: extrasOf(FKEY), ...(lead === undefined ? {} : { lead }) }, ORDER);
}

describe("buildQuiz, regret (a missed lead sale)", () => {
  it("mihao: four dollar bands from the ladder, the answer at hash32 % 4, the hero's own label", () => {
    const beat = quiz(MIHAO);
    expect(beat?.kind).toBe("regret");
    expect(beat?.question).toBe("How much did selling MIHAO early cost you?");
    expect(beat?.chips.map((c) => c.label)).toEqual(["Under $2,000", "$2,000 to $3,000", "$3,000 to $5,000", "$5,000 or more"]);
    expect(beat?.answerIndex).toBe(hash32(A5FZF) % 4);
    expect(beat?.answerLabel).toBe("$9,672");
    expect(beat?.rightLine).toBe("Right. And you still sold.");
    expect(beat?.wrongLine).toBe("It was $9,672.");
    expect(beat?.setup).toBe(SETUP_BEFORE_FINDING);
  });

  it("the real figure falls in the answer band and in no other (every position)", () => {
    for (const address of ["a", "b", "c", "d", "e", "f", A5FZF]) {
      for (const usd of [100, 149.6, 999.5, 2000, 9671.6, 123456]) {
        const beat = quiz({ ...MIHAO, usd }, address);
        expect(beat?.kind).toBe("regret");
        const value = Math.round(usd);
        const holding = beat?.chips.filter((c) => value >= (c.min ?? 0) && (c.max === undefined || value < c.max)) ?? [];
        expect(holding).toHaveLength(1);
        expect(holding[0]?.isAnswer).toBe(true);
      }
    }
  });

  it(`under $${LEAD_QUIZ_MIN_USD}, unpriced, or no lead: the usual question`, () => {
    expect(quiz({ ...MIHAO, usd: 99.4 })?.kind).toBe("trades");
    expect(quiz({ ...MIHAO, priced: false })?.kind).toBe("trades");
    expect(quiz({ ...MIHAO, label: null })?.kind).toBe("trades");
    expect(quiz(undefined)?.kind).toBe("trades");
  });
});

describe("buildQuiz, saved (a dodged lead sale)", () => {
  it("asks what selling when you did saved, with the hero's label", () => {
    const beat = quiz({ kind: "dodged", priced: true, symbol: "T*RD EB8y", usd: 339.2, label: "$339" });
    expect(beat?.kind).toBe("saved");
    expect(beat?.question).toBe("How much did selling T*RD EB8y when you did save you?");
    expect(beat?.rightLine).toBe("Right. Good timing.");
    expect(beat?.wrongLine).toBe("It was $339.");
  });

  it("a dodged lead never builds the regret question, and a missed lead never builds the saved one", () => {
    const dodged = quiz({ ...MIHAO, kind: "dodged" });
    expect(dodged?.kind).toBe("saved");
    expect(buildQuiz({ address: A5FZF, tradeCount: 24, extras: extrasOf(FKEY), lead: MIHAO }, ["saved", "trades"])?.kind).toBe("trades");
  });

  it("FKey's dodged lead ($77.53) is under the floor: the trades question stays", () => {
    expect(quiz({ kind: "dodged", priced: true, symbol: "ÜBERCAT", usd: 77.53, label: "$77.53" })?.kind).toBe("trades");
  });
});
