// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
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
  it("sets the win at display size and the loss one step down at headline size, both on the scale", () => {
    const view = tradesView();
    expect(view.data?.win).not.toBeNull();
    expect(view.data?.loss).not.toBeNull();
    const { container } = render(<TradesSlide view={view} />);
    const figures = Array.from(container.querySelectorAll("p.font-display"));
    expect(figures).toHaveLength(2);
    expect(figures[0]!.className).toContain("text-display");
    expect(figures[1]!.className).toContain("text-headline");
    expect(container.innerHTML).not.toContain("text-[48px]");
  });
});
