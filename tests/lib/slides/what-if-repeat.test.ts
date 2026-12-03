import { describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// Lane F9: the What if slide never prints a punchline that restates the sale its hero already shows.
describe("What if punchlines (mihao)", () => {
  const vm = toSlideViewModel(reportSchema.parse(mihaoJson));
  const slide = vm.slides.find((s) => s.key === "what-if");

  it("has the mihao sale as the hero", () => {
    expect(slide?.data).not.toBeNull();
    expect(slide?.key === "what-if" && slide.data?.items[0]?.token.symbol).toBe("mihao");
  });

  it("drops cf-big, which restates the hero sale", () => {
    expect(slide?.punchlines.map((p) => p.id)).not.toContain("cf-big");
    expect(slide?.punchlines.some((p) => p.text.includes("left behind") && p.text.includes("mihao"))).toBe(false);
  });
});
