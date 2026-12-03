// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { HeroNumber } from "@/components/slides/HeroNumber";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { TradesSlide } from "@/components/slides/TradesSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS } from "@/lib/motion";
import { INTRO_TITLE } from "@/lib/slides/copy";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

afterEach(cleanup);

function view<K extends SlideView["key"]>(key: K): Extract<SlideView, { key: K }> {
  const report = reportSchema.parse(mihaoJson);
  const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === key);
  if (!slide) throw new Error(`${key} missing`);
  return slide as Extract<SlideView, { key: K }>;
}

function figureText(container: HTMLElement, index: number): string {
  const figures = Array.from(container.querySelectorAll("p.font-display > span[aria-hidden]"));
  return figures[index]?.textContent ?? "";
}

describe("HeroNumber count", () => {
  it("shows sign, glyph and unit from the first frame, at zero", () => {
    const { container } = render(<HeroNumber value="+$5.7K" a11yLabel="x" tone="gain" signed />);
    expect(container.textContent).toContain("▲");
    expect(figureText(container, 0)).toBe("▲$0.0K");
  });
  it("jumps to the final value when the settle signal changes", () => {
    const ui = (signal: number): React.JSX.Element => (
      <SettleProvider signal={signal}>
        <HeroNumber value="+$5.7K" a11yLabel="x" tone="gain" signed />
      </SettleProvider>
    );
    const { container, rerender } = render(ui(0));
    expect(figureText(container, 0)).toBe("▲$0.0K");
    act(() => rerender(ui(1)));
    expect(figureText(container, 0)).toBe("▲$5.7K");
  });
  it("shows the final value on a settled screen", () => {
    const { container } = render(
      <SettleProvider settled>
        <HeroNumber value="$900" a11yLabel="x" />
      </SettleProvider>,
    );
    expect(figureText(container, 0)).toBe("$900");
  });
  it("keeps the slot empty (opacity 0) while the screen is not active, with the final width", () => {
    const { container } = render(
      <SettleProvider active={false}>
        <HeroNumber value="$900" a11yLabel="x" />
      </SettleProvider>,
    );
    const slot = container.querySelector("p.font-display > span[aria-hidden]") as HTMLElement;
    expect(slot.style.opacity).toBe("0");
    expect(slot.textContent).toBe("$900");
  });
});

describe("early slides staging", () => {
  it("stages the Totals caption and rows from beats.ts", () => {
    const { container } = render(<TotalsSlide view={view("totals")} />);
    const b = BEATS.totals;
    const delays = Array.from(container.querySelectorAll("[data-m]")).map((el) => (el as HTMLElement).style.getPropertyValue("--d"));
    expect(delays).toContain(String(b.captionStartMs));
    expect(delays).toContain(String(b.rowsStartMs));
    expect(delays).toContain(String(b.rowsStartMs + b.rowStepMs));
    expect(container.innerHTML).not.toContain("m-settle");
  });
  it("counts only the best figure on Trades; the toughest arrives final, staged at 2,260", () => {
    const { container } = render(<TradesSlide view={view("trades")} />);
    expect(figureText(container, 0)).toMatch(/\$0/);
    const loss = figureText(container, 1);
    expect(loss).not.toMatch(/^▼\$0(\.0K)?$/);
    const staged = Array.from(container.querySelectorAll("[data-m]")).map((el) => (el as HTMLElement).style.getPropertyValue("--d"));
    expect(staged).toContain(String(BEATS.trades.toughestFigureStartMs));
    expect(staged).toContain(String(BEATS.trades.detailStartMs));
  });
  it("stages the Intro title with the rim, the rows 250 apart, then the teaser", () => {
    const { container } = render(<IntroSlide view={view("intro")} />);
    expect(container.textContent).toContain(INTRO_TITLE);
    const b = BEATS.intro;
    const staged = Array.from(container.querySelectorAll("[data-m]")).map((el) => (el as HTMLElement).style.getPropertyValue("--d"));
    for (const t of [b.titleStartMs, b.rowsStartMs, b.rowsStartMs + b.rowStepMs, b.teaserStartMs]) expect(staged).toContain(String(t));
  });
});

describe("source line and caveats", () => {
  it("keeps the source line out of the slide body and the partial-pricing note out of Totals", () => {
    const v = view("totals");
    const { container } = render(<TotalsSlide view={v} pricedTopTokens={60} truncatedAt={null} />);
    expect(container.textContent).not.toContain(v.source);
    expect(container.textContent).not.toContain("We priced the top");
  });
  it("folds the window caveat into the subline as one short line", () => {
    const { container } = render(<TotalsSlide view={view("totals")} truncatedAt="November 13" />);
    expect(container.textContent).toContain("Covers January 1 to November 13 only.");
  });
});
