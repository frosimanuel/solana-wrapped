// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { HeroNumber } from "@/components/slides/HeroNumber";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { TradesSlide } from "@/components/slides/TradesSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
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
  it("stages the Totals receipt print: rows hidden until reveal, stepped 120 ms (direction section 8, screen 2)", () => {
    const { container } = render(<TotalsSlide view={view("totals")} />);
    expect(container.querySelector(".totals-receipt")?.getAttribute("data-print")).toBe("wait");
    expect(container.innerHTML).not.toContain("m-settle");
  });
  // Rewritten for wrapped-direction.md section 6 and 8 screen 3: the data-m staging by BEATS.trades is replaced by the
  // beat clock and the slide-through (exit before enter); see trades-v3.test.tsx for the phase checks.
  it("counts only the best figure on Trades; the two halves arrive final after the best exits (R1-04)", () => {
    const { container } = render(<TradesSlide view={view("trades")} />);
    const heroes = Array.from(container.querySelectorAll<HTMLElement>("p.type-hero"));
    expect(heroes).toHaveLength(1);
    expect(heroes[0]!.style.opacity).toBe("0");
    const pair = container.querySelector<HTMLElement>("[data-part='pair']")!;
    expect(pair.style.opacity).toBe("0");
    expect(pair.getAttribute("aria-hidden")).toBe("true");
    const figures = Array.from(pair.querySelectorAll("[data-part='pair-figure']")).map((el) => el.textContent);
    expect(figures).toHaveLength(2);
    expect(figures[1]).not.toMatch(/^-\$0$/);
  });
  // Rewritten for wrapped-direction.md section 6 and 8 screen 1: the data-m staging by BEATS.intro (rim title, rows, teaser)
  // is replaced by the beat clock; see intro-v3.test.tsx for the phase checks.
  it("shows the Intro tag line and display word at setup, with the hook and the hero hidden or landing by phase", () => {
    const { container } = render(<IntroSlide view={view("intro")} />);
    expect(container.querySelector(".type-display-word")?.textContent).toBe(view("intro").setup);
    expect(container.querySelector(".type-tag")?.textContent).toContain(view("intro").data?.shortAddress ?? "missing");
    expect(container.querySelector<HTMLElement>(".type-hero")?.style.opacity).toBe("0");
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
