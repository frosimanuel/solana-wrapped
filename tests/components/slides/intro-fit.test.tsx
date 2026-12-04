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

  // Rewritten for wrapped-direction.md section 4 (the `sentence` token) and section 8 screen 1: the old `text-headline`,
  // `text-body` pins are now `type-sentence` and `type-body`.
  it("keeps mihao's hook at sentence size and puts the CTA on its own body line", () => {
    const view = intro();
    expect(view.data?.teaser.endsWith(INTRO_CTA)).toBe(true);
    const { container } = render(<IntroSlide view={view} />);
    const paragraphs = Array.from(container.querySelectorAll("p"));
    const hook = paragraphs.find((p) => p.textContent === view.data?.teaser.replace(` ${INTRO_CTA}`, ""));
    expect(hook?.className).toContain("type-sentence");
    const cta = paragraphs.find((p) => p.textContent === INTRO_CTA);
    expect(cta?.className).toContain("type-body");
    expect(cta?.className).not.toContain("type-sentence");
  });

  // Rewritten for section 8 screen 1: the rim (`py-5`) and the one `gap-3` stack are gone; the screen is a tag, the display
  // word, then one hero group in a flex column that fills the screen container (the stage sets the padding and the gap).
  it("lays the Intro out as one column: the tag and display word, then the hero group", () => {
    const { container } = render(<IntroSlide view={intro()} />);
    const root = container.firstElementChild;
    expect(root?.className).toContain("flex-col");
    expect(root?.querySelector(".type-tag")).not.toBeNull();
    expect(root?.querySelector(".type-display-word")).not.toBeNull();
    expect(root?.querySelector(".type-hero")).not.toBeNull();
  });
});

describe("Intro punchline on short screens (D-044)", () => {
  // D-044 and cube's D-042 rule ("scrolls rather than shrinking"): at 375x667 the Intro scrolls with the More cue.
  // The hook keeps the sentence size at every height; no type step by viewport height (section 4: only the hero and the
  // headline step down at 375x667).
  it("keeps the sentence size with no max-height type step", () => {
    const view = intro();
    const { container } = render(<IntroSlide view={view} />);
    const hook = container.querySelector(".type-sentence");
    expect(hook?.className).toContain("type-sentence");
    expect(hook?.className).not.toContain("max-height");
  });
});
