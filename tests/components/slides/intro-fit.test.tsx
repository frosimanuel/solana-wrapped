// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { IntroSlide, splitCta } from "@/components/slides/IntroSlide";
import { INTRO_CTA } from "@/lib/slides/copy";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type IntroSlide as IntroView } from "@/lib/slides/view-model";

afterEach(cleanup);

function intro(): IntroView {
  const report = reportSchema.parse(mihaoJson);
  return toSlideViewModel(report, report.extras).slides.find((s) => s.key === "intro") as IntroView;
}

describe("Intro fits 375x812 (lane F1)", () => {
  it("splits the trailing CTA off the hook and leaves count teasers whole", () => {
    expect(splitCta(`The part of x you sold on May 1 was 5 days before a 12x. ${INTRO_CTA}`)).toEqual({
      hook: "The part of x you sold on May 1 was 5 days before a 12x.",
      cta: INTRO_CTA,
    });
    expect(splitCta("14 trades, 6 tokens, and 3 of them didn't make it.")).toEqual({
      hook: "14 trades, 6 tokens, and 3 of them didn't make it.",
      cta: "",
    });
  });

  it("keeps mihao's hook at headline size and puts the CTA on its own body line", () => {
    const view = intro();
    expect(view.data?.teaser.endsWith(INTRO_CTA)).toBe(true);
    const { container } = render(<IntroSlide view={view} />);
    const paragraphs = Array.from(container.querySelectorAll("p"));
    const hook = paragraphs.find((p) => p.textContent === view.data?.teaser.replace(` ${INTRO_CTA}`, ""));
    expect(hook?.className).toContain("text-headline");
    const cta = paragraphs.find((p) => p.textContent === INTRO_CTA);
    expect(cta?.className).toContain("text-body");
    expect(cta?.className).not.toContain("text-headline");
  });

  it("packs the Intro tighter for a laptop stage: rim py-5, one gap-3 stack for rim, rows, hook and CTA", () => {
    const { container } = render(<IntroSlide view={intro()} />);
    const rim = container.querySelector("[data-m='rise'].relative");
    expect(rim?.className).toContain("py-5");
    expect(rim?.className).not.toContain("py-8");
    expect(rim?.parentElement?.className).toContain("gap-3");
  });
});

describe("Intro punchline on short screens (D-044)", () => {
  // D-044 and cube's D-042 rule ("scrolls rather than shrinking"): at 375x667 the Intro scrolls with the More cue.
  // The hook keeps the headline size at every height; no type step by viewport height.
  it("keeps the headline size with no max-height type step", () => {
    const view = intro();
    const { container } = render(<IntroSlide view={view} />);
    const hook = Array.from(container.querySelectorAll("p")).find((p) => p.querySelector("span[data-m='fade']"));
    expect(hook?.className).toContain("text-headline");
    expect(hook?.className).not.toContain("max-height");
  });
});
