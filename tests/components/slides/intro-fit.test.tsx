// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { INTRO_CTA_GUESS } from "@/lib/slides/copy";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type IntroSlide as IntroView } from "@/lib/slides/view-model";

afterEach(cleanup);

function intro(): IntroView {
  const report = reportSchema.parse(mihaoJson);
  return toSlideViewModel(report, report.extras).slides.find((s) => s.key === "intro") as IntroView;
}

describe("Intro fits 375x812 (lane F1)", () => {
  // Rewritten for wrapped-direction.md section 4 (the `sentence` token) and section 8 screen 1: the old `text-headline`,
  // `text-body` pins are now `type-sentence` and `type-body`.
  it("keeps mihao's hook at sentence size and puts the CTA on its own body line", () => {
    const view = intro();
    // Wave 2 (deck-open): mihao's quiz asks what the sale cost, so the CTA points at the guess.
    expect(view.data?.hook?.cta).toBe(INTRO_CTA_GUESS);
    const { container } = render(<IntroSlide view={view} />);
    const paragraphs = Array.from(container.querySelectorAll("p"));
    const hook = paragraphs.find((p) => p.textContent === `${view.data?.hook?.before}${view.data?.hook?.after}`);
    expect(hook?.className).toContain("type-sentence");
    const cta = paragraphs.find((p) => p.textContent === INTRO_CTA_GUESS);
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

describe("Intro hook fits 375x667 without scrolling (PL2)", () => {
  // The comet band and the stack gap step down below 700px of viewport height (same breakpoint as --hero-floor), so the
  // hook and its call to action sit above the footer band. Text sizes do not change.
  // D-074: with the intro clip shipped, the middle band holds the clip instead of the comet. Its floor is 120px (112px
  // below 700px of height): at 176px the hook's last line ran under the footer at 1280x800 (checked by screenshot).
  it("steps the clip band and the stack gap down at short heights", () => {
    const { container } = render(<IntroSlide view={intro()} />);
    const band = container.querySelector('[data-testid="intro-clip"]');
    expect(band).not.toBeNull();
    expect(band?.className).toContain("min-h-[120px]");
    expect(band?.className).toContain("[@media(max-height:699.98px)]:min-h-[112px]");
    const stack = Array.from(container.querySelectorAll("div")).find((el) => el.className.includes("gap-6"));
    expect(stack?.className).toContain("[@media(max-height:699.98px)]:gap-3");
  });
});
