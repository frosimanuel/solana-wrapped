// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { cutWindowDays } from "@/components/slides/Deck";
import { IntroSlide, introSetupText } from "@/components/slides/IntroSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { INTRO_CUT, INTRO_SHORT_WINDOW_MAX_DAYS, introShortWindowSetup } from "@/lib/slides/copy";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel, type IntroSlide as View, type SlideViewModel } from "@/lib/slides/view-model";

afterEach(cleanup);

const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));
const found = model.slides.find((s) => s.key === "intro");
if (found === undefined || found.key !== "intro") throw new Error("demo has no intro slide");
const intro: View = found;

function cutModel(truncatedAt: string | null, rhythmWindow?: { readonly start: string; readonly end: string }): Pick<SlideViewModel, "slides" | "banners"> {
  const slides = rhythmWindow === undefined ? [] : [{ key: "rhythm", data: { windowStart: rhythmWindow.start, windowEnd: rhythmWindow.end } }];
  return { slides, banners: { ...model.banners, truncatedAt } } as unknown as Pick<SlideViewModel, "slides" | "banners">;
}

// R2-12: a 5-day cut report's cover said "PART OF YOUR 2026", which reads like most of the year.
describe("the cover of a short cut report", () => {
  it("copy: 'N days of your 2026', one day singular", () => {
    expect(introShortWindowSetup(5)).toBe("5 days of your 2026");
    expect(introShortWindowSetup(1)).toBe("1 day of your 2026");
    expect(INTRO_SHORT_WINDOW_MAX_DAYS).toBe(31);
  });

  it("introSetupText: only the cut setup, only for a window of a month or less", () => {
    expect(introSetupText(INTRO_CUT.setup, 5)).toBe("5 days of your 2026");
    expect(introSetupText(INTRO_CUT.setup, 1)).toBe("1 day of your 2026");
    expect(introSetupText(INTRO_CUT.setup, 31)).toBe("31 days of your 2026");
    expect(introSetupText(INTRO_CUT.setup, 32)).toBe(INTRO_CUT.setup);
    expect(introSetupText(INTRO_CUT.setup, null)).toBe(INTRO_CUT.setup);
    expect(introSetupText(INTRO_CUT.setup, 0)).toBe(INTRO_CUT.setup);
    // A full-year cover keeps its own setup whatever the window.
    expect(introSetupText("Your 2026", 5)).toBe("Your 2026");
  });

  it("the Intro renders the short form where it shows the cut setup", () => {
    const view: View = { ...intro, setup: INTRO_CUT.setup };
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={view} windowDays={5} />
      </SettleProvider>,
    );
    expect(container.querySelector(".type-display-word")?.textContent).toBe("5 days of your 2026");
    expect(container.textContent).not.toContain(INTRO_CUT.setup);
  });

  it("without a window the Intro keeps the view's setup", () => {
    const view: View = { ...intro, setup: INTRO_CUT.setup };
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={view} />
      </SettleProvider>,
    );
    expect(container.querySelector(".type-display-word")?.textContent).toBe(INTRO_CUT.setup);
  });
});

describe("cutWindowDays (Deck)", () => {
  it("is null for a full report", () => {
    expect(cutWindowDays(cutModel(null, { start: "2026-01-01", end: "2026-01-05" }))).toBeNull();
  });

  it("counts the rhythm window inclusively when the deck has one (a late start counts from the start)", () => {
    expect(cutWindowDays(cutModel("January 5", { start: "2026-01-01", end: "2026-01-05" }))).toBe(5);
    expect(cutWindowDays(cutModel("January 5", { start: "2026-01-03", end: "2026-01-05" }))).toBe(3);
  });

  it("falls back to January 1 through the cut day", () => {
    expect(cutWindowDays(cutModel("January 5"))).toBe(5);
    expect(cutWindowDays(cutModel("January 1"))).toBe(1);
    expect(cutWindowDays(cutModel("February 3"))).toBe(34);
    expect(cutWindowDays(cutModel("November 13"))).toBe(317);
  });

  it("an unreadable cut label gives null, never a guess", () => {
    expect(cutWindowDays(cutModel("sometime"))).toBeNull();
    expect(cutWindowDays(cutModel("Smarch 5"))).toBeNull();
  });
});
