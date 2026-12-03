// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { IntroSlide, TEASER_LONG_CHARS, teaserToken } from "@/components/slides/IntroSlide";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type IntroSlide as IntroView } from "@/lib/slides/view-model";

afterEach(cleanup);

function intro(): IntroView {
  const report = reportSchema.parse(mihaoJson);
  return toSlideViewModel(report, report.extras).slides.find((s) => s.key === "intro") as IntroView;
}

describe("Intro teaser fits 375x812 (lane F1)", () => {
  it("keeps the headline token for a short teaser and steps down to body past the length cut", () => {
    expect(teaserToken("14 trades, 6 tokens, and 3 of them didn't make it.")).toBe("text-headline");
    expect(teaserToken("x".repeat(TEASER_LONG_CHARS))).toBe("text-headline");
    expect(teaserToken("x".repeat(TEASER_LONG_CHARS + 1))).toBe("text-body");
  });

  it("renders mihao's long missed-sale teaser at the body token, with the title still at headline", () => {
    const view = intro();
    expect(view.data?.teaser.length).toBeGreaterThan(60);
    const { container } = render(<IntroSlide view={view} />);
    const paragraphs = Array.from(container.querySelectorAll("p"));
    const teaser = paragraphs.find((p) => p.textContent === view.data?.teaser);
    expect(teaser?.className).toContain("text-body");
    expect(teaser?.className).not.toContain("text-headline");
    const title = paragraphs.find((p) => p.className.includes("text-headline"));
    expect(title).toBeDefined();
  });
});
