import { describe, expect, it } from "vitest";
import { withArticle } from "@/lib/content/format";
import { pickArchetype } from "@/lib/slides/archetype";
import { missedWhen } from "@/lib/slides/view-model";

describe("withArticle", () => {
  it("picks a or an from how the number is said", () => {
    const cases: readonly (readonly [string, string])[] = [
      ["8x", "an 8x"],
      ["8.5x", "an 8.5x"],
      ["11x", "an 11x"],
      ["18x", "an 18x"],
      ["80x", "an 80x"],
      ["89x", "an 89x"],
      ["800x", "an 800x"],
      ["10x", "a 10x"],
      ["12x", "a 12x"],
      ["1.8x", "a 1.8x"],
      ["18.5x", "an 18.5x"],
      ["81x", "an 81x"],
      ["100x", "a 100x"],
      ["110x", "a 110x"],
      ["7x", "a 7x"],
    ];
    for (const [multiple, expected] of cases) expect(withArticle(multiple)).toBe(expected);
  });
});

describe("templates that print a multiple after an article", () => {
  const base = { tradeCount: 10, activeDays: 10, tokenCount: 3, deadCount: 0, checkedCount: 3, win: null } as const;
  const missed = (multiple: number, daysBetween: number | undefined): Parameters<typeof pickArchetype>[0]["counterfactuals"][number] => ({
    kind: "missed",
    priced: true,
    token: { symbol: "WIF" },
    multiple,
    missedUsd: 100,
    ...(daysBetween === undefined ? {} : { daysBetween }),
  });

  it("the got-away persona line names the multiple without an article (\"it went 11x\"), so a/an can not go wrong", () => {
    for (const multiple of [11, 18, 80, 12] as const) {
      const text = `it went ${multiple}x`;
      expect(pickArchetype({ ...base, counterfactuals: [missed(multiple, undefined)] }).why).toBe(`Why: you sold WIF before ${text}.`);
      expect(pickArchetype({ ...base, counterfactuals: [missed(multiple, 4)] }).why).toBe(`Why: you sold WIF 4 days before ${text}.`);
      expect(pickArchetype({ ...base, counterfactuals: [missed(multiple, 0)] }).why).toBe(`Why: you sold WIF the same day ${text}.`);
    }
  });

  it("the What if timing clause does the same (the same words as the persona line)", () => {
    const item = (rise: string, daysBefore: string | null): Parameters<typeof missedWhen>[0] => ({ rise, daysBefore }) as Parameters<typeof missedWhen>[0];
    expect(missedWhen(item("8x", null))).toBe("before it went 8x");
    expect(missedWhen(item("11x", "5 days"))).toBe("5 days before it went 11x");
    expect(missedWhen(item("18x", "less than a day"))).toBe("the same day it went 18x");
    expect(missedWhen(item("80x", null))).toBe("before it went 80x");
  });
});
