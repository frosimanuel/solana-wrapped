// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { figureWidthEm, fitDisplayPx } from "@/components/slides/HeroNumber";
import { TradesSlide } from "@/components/slides/TradesSlide";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type TradesSlide as TradesView } from "@/lib/slides/view-model";

afterEach(cleanup);

function tradesView(): TradesView {
  const report = reportSchema.parse(mihaoJson);
  const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "trades");
  if (!slide || slide.key !== "trades") throw new Error("trades missing");
  return slide;
}

describe("TradesSlide type scale", () => {
  // R1-04: with both trades only the best is set as the hero; the end frame shows both at one shared, smaller size.
  it("sets the best in the hero class, both trades as equal end-frame figures, one sentence per trade, nothing on the old scale", () => {
    const view = tradesView();
    expect(view.data?.win).not.toBeNull();
    expect(view.data?.loss).not.toBeNull();
    const { container } = render(<TradesSlide view={view} />);
    expect(container.querySelectorAll("p.type-hero")).toHaveLength(1);
    expect(container.querySelectorAll("[data-part='pair-figure']")).toHaveLength(2);
    expect(container.querySelectorAll("p.type-sentence").length).toBeGreaterThanOrEqual(2);
    expect(container.innerHTML).not.toContain("text-display");
    expect(container.innerHTML).not.toContain("text-headline");
    expect(container.innerHTML).not.toContain("text-[48px]");
  });
});

describe("fitDisplayPx", () => {
  it("keeps 96px for a figure that fits and shrinks a long win to the 327px column, never below the loss at 40px", () => {
    expect(fitDisplayPx("$313", true)).toBe(96);
    const px = fitDisplayPx("$5,666", true);
    expect(px).toBeLessThan(96);
    expect(px).toBeGreaterThan(40);
    expect(figureWidthEm("$5,666", true) * px).toBeLessThanOrEqual(327);
  });
});
