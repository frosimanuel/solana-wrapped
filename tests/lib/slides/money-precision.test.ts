import { describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type WhatIfSlide } from "@/lib/slides/view-model";

// Finding 6 (lane 29): slide 5 printed cents in the SOL rows and K in the hero. One precision per slide.

type Shape = "cents" | "compact" | "whole";

function shapeOf(money: string): Shape {
  if (/\.\d\d$/.test(money)) return "cents";
  if (/[KM]$/.test(money)) return "compact";
  return "whole";
}

function whatIfOf(json: unknown): WhatIfSlide {
  const report = reportSchema.parse(json);
  const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "what-if");
  if (!slide || slide.key !== "what-if") throw new Error("what-if slide missing");
  return slide;
}

const WALLETS: readonly (readonly [string, unknown])[] = [
  ["mihao", mihaoJson],
  ["FKey", fkeyJson],
  ["28K7", wallet28Json],
];

describe("slide 5 shows every dollar figure at one precision", () => {
  for (const [name, json] of WALLETS) {
    it(`${name}: the top item's amount uses the same precision as the SOL rows`, () => {
      const data = whatIfOf(json).data;
      const sol = data?.sol;
      const top = data?.items[0];
      if (!sol || !top) return;
      const amount = top.leftOnTable ?? top.saved;
      expect(amount).not.toBeNull();
      const rowShape = shapeOf(sol.yours.replace(/^[+-]/, ""));
      const amountShape = shapeOf(amount ?? "");
      if (rowShape === "compact") {
        expect(["compact", "whole"]).toContain(amountShape);
      } else if (rowShape === "whole") {
        expect(amountShape).toBe("whole");
      } else {
        expect(amountShape).toBe("cents");
      }
    });
  }

  it("the three baked wallets cover at least one SOL section next to an item", () => {
    const withBoth = WALLETS.filter(([, json]) => {
      const data = whatIfOf(json).data;
      return data?.sol && data.items.length > 0;
    });
    expect(withBoth.length).toBeGreaterThan(0);
  });
});

describe("slide 4 header reads as one sentence (finding 8)", () => {
  it("a wallet over the 25-token cap says '<n> of 25' with 'most traded tokens have stopped trading' under it", () => {
    const seen: { hero: string; note: string }[] = [];
    for (const [, json] of WALLETS) {
      const report = reportSchema.parse(json);
      const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "graveyard");
      if (slide?.key === "graveyard" && slide.data && /\b25\b/.test(slide.data.hero)) seen.push({ hero: slide.data.hero, note: slide.data.heroNote });
    }
    expect(seen.length).toBeGreaterThan(0);
    for (const { hero, note } of seen) {
      expect(hero).toMatch(/^\d+ of 25$/);
      expect(`${hero} ${note}`).toMatch(/^\d+ of 25 most traded tokens have stopped trading$/);
    }
  });
});

describe("slide 5 punchline repeats the slide's own dollar string", () => {
  for (const [name, json] of WALLETS) {
    it(`${name}: the counterfactual punchline's dollar amount matches the hero amount`, () => {
      const slide = whatIfOf(json);
      const top = slide.data?.items[0];
      const amount = top?.leftOnTable ?? top?.saved;
      if (!amount) return;
      const withMoney = slide.punchlines.filter((p) => p.pool === "counterfactual" && p.text.includes("$"));
      for (const p of withMoney) {
        const figures = p.text.match(/\$\d[\d,]*(?:\.\d+)?[KM]?/g) ?? [];
        for (const f of figures) expect(f).toBe(amount);
      }
    });
  }
});
