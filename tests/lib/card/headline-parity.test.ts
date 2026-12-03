import { describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { buildSharePayload } from "@/lib/api/share-card";
import { buildCardModel } from "@/lib/card/model";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// Finding 10 (lane 29): the share image said "640 swaps / +$5.8K realized" while the card slide said
// "640 trades / $5.2K" (sold plus still held). Two metrics under one noun; the image now follows the slide.

const report = reportSchema.parse(mihaoJson);
const slides = toSlideViewModel(report, report.extras).slides;
const cardSlide = slides.find((s) => s.key === "card");
const whatIf = slides.find((s) => s.key === "what-if");

describe("share image and card slide say the same thing about the same wallet", () => {
  const model = buildCardModel(buildSharePayload(report, 0));

  it("uses the noun trades, never swaps", () => {
    const texts = [model.headline, model.label, ...model.lines.map((l) => l.text)].join(" | ");
    expect(texts).not.toMatch(/swap/i);
    expect(texts).toMatch(/trades/);
  });

  it("carries the slide's trade count and its sold-plus-still-held result", () => {
    if (!cardSlide || cardSlide.key !== "card" || !cardSlide.data?.result) throw new Error("card slide result missing");
    const slideResult = cardSlide.data.result.value.replace(/^\+/, "");
    const line = model.lines.find((l) => l.text.includes("result"));
    expect(line?.text).toContain(slideResult);
    expect(line?.text).toMatch(/sold plus still held/);
    expect(model.lines.map((l) => l.text).join(" ")).not.toMatch(/realized/);
    const trades = cardSlide.data.chips.find((c) => c.key === "trades")?.text;
    expect(trades).toBe(model.lines[0]?.text);
  });

  it("writes the missed-sale dollars exactly as slide 5 does", () => {
    if (!whatIf || whatIf.key !== "what-if") throw new Error("what-if slide missing");
    const amount = whatIf.data?.items[0]?.leftOnTable;
    expect(amount).toBeTruthy();
    expect(model.label).toContain(`about ${amount} more`);
  });
});
