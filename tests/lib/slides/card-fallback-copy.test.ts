import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema } from "@/lib/report/types";
import { cardActiveDaysMoment, toSlideViewModel, type CardSlide as CardView } from "@/lib/slides/view-model";

// The fallback path (no share model): plain language for a count of one, and no moment that restates a chip.
describe("card fallback moment copy", () => {
  it("one active day reads naturally, not '1 different day'", () => {
    const text = cardActiveDaysMoment(1, "2026 so far");
    expect(text).not.toMatch(/1 different day/);
    expect(text).toBe("You traded on a single day in 2026 so far.");
  });

  it("several days keep the count", () => {
    expect(cardActiveDaysMoment(6, "2026 so far")).toBe("You traded on 6 different days in 2026 so far.");
  });

  for (const address of [
    "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
    "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
    "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
    "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
  ]) {
    it(`${address.slice(0, 4)}: the moment never restates the dead-token chip`, () => {
      const report = reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
      // Strip every richer moment so the dead-count fallback is what would be next in line.
      const stripped = reportSchema.parse({ ...report, extras: report.extras === undefined ? undefined : { ...report.extras, counterfactuals: [], moments: undefined } });
      const card = toSlideViewModel(stripped).slides.find((s): s is CardView => s.key === "card");
      const data = card?.data;
      if (data === null || data === undefined) return;
      const hasDeadChip = data.chips.some((c) => c.key === "dead");
      if (hasDeadChip) expect(data.moment).not.toMatch(/tokens you touched have stopped trading/);
    });
  }
});
