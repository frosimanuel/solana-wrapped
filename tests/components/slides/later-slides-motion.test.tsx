// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { GraveyardSlide } from "@/components/slides/GraveyardSlide";
import { PercentileSlide } from "@/components/slides/PercentileSlide";
import { WhatIfSlide } from "@/components/slides/WhatIfSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS, SHARED } from "@/lib/motion/beats";
import { COUNT_DURATION_MS } from "@/lib/motion/count-curve";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel, type GraveyardSlide as GraveyardView, type PercentileSlide as PercentileView, type WhatIfSlide as WhatIfView } from "@/lib/slides/view-model";

const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));

function pick<K extends "graveyard" | "what-if" | "percentile">(key: K): Extract<(typeof model.slides)[number], { key: K }> {
  const slide = model.slides.find((s) => s.key === key);
  if (!slide) throw new Error(`${key} missing`);
  return slide as Extract<(typeof model.slides)[number], { key: K }>;
}

const graveyard: GraveyardView = pick("graveyard");
const whatIf: WhatIfView = pick("what-if");
const percentile: PercentileView = pick("percentile");

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", (cb: () => void) => setTimeout(cb, 16));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function delay(el: Element): number {
  return Number((el as HTMLElement).style.getPropertyValue("--d"));
}

function hero(container: HTMLElement): string {
  return container.querySelector("p.font-display > span[aria-hidden=true]")?.textContent ?? "";
}

// Lane B4: the old Graveyard choreography block (HeroNumber count, data-m rows, focus cycle) is replaced by
// tests/components/slides/graveyard-v3.test.tsx (direction section 8, screen 4). Kept here: the shared invariants.
describe("GraveyardSlide choreography", () => {
  const d = graveyard.data!;

  it("shows the hero byte-equal to the view model's 'N of M'", () => {
    const { container } = render(
      <SettleProvider settled>
        <GraveyardSlide view={graveyard} />
      </SettleProvider>,
    );
    expect(d.hero).toMatch(/^\d+ of \d+$/);
    expect(container.querySelector(".type-hero")?.textContent).toBe(d.hero);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("not active (wipe in): the hero slot holds the final text and nothing runs", () => {
    const { container } = render(
      <SettleProvider active={false}>
        <GraveyardSlide view={graveyard} />
      </SettleProvider>,
    );
    expect(container.querySelector(".type-hero")?.textContent).toBe(d.hero);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("WhatIfSlide choreography", () => {
  // Rewritten for Wave B (direction section 8, screen 5): the beat clock stages the screen (900 ms beat, 1,800 ms
  // reveal) instead of the old `BEATS.whatIf` data-m delays. The v3 behaviors live in what-if-v3.test.tsx.
  it("the figure is final in the DOM under the halves and never counts", () => {
    const { container } = render(<WhatIfSlide view={whatIf} />);
    const heroText = whatIf.hero?.text ?? whatIf.data!.sol!.differenceSigned;
    expect(container.querySelector("[data-halves], .type-hero")?.textContent).toContain(heroText.replace(/^[+-]/, ""));
    act(() => void vi.advanceTimersByTime(900));
    expect(container.querySelector(".type-hero")?.textContent).toBe(heroText);
  });

  it("settled: no panels", () => {
    const { container } = render(
      <SettleProvider settled>
        <WhatIfSlide view={whatIf} />
      </SettleProvider>,
    );
    expect(container.querySelectorAll("[data-halves-panel]")).toHaveLength(0);
  });
});

describe("PercentileSlide choreography (hidden by D-036, built to the spec)", () => {
  const b = BEATS.percentile;
  const d = percentile.data!;

  it("'Top' and '%' are static from the first frame and only the number counts", () => {
    const { container } = render(<PercentileSlide view={percentile} />);
    expect(hero(container).replace(/\d+/, "N")).toBe(d.heroRank.replace(/\d+/, "N"));
    act(() => void vi.advanceTimersByTime(b.countStartMs + 10));
    const early = hero(container);
    expect(early.replace(/\d+/, "N")).toBe(d.heroRank.replace(/\d+/, "N"));
    act(() => void vi.advanceTimersByTime(COUNT_DURATION_MS));
    expect(hero(container)).toBe(d.heroRank);
  });

  it("bars grow with scaleX 60 ms apart and the marker and caption stage on their beats", () => {
    const { container } = render(<PercentileSlide view={percentile} />);
    const bars = Array.from(container.querySelectorAll("ul [data-m=rule]"));
    expect(bars.length).toBe(d.bars.length);
    bars.forEach((bar, i) => expect(delay(bar)).toBe(b.barsStartMs + i * b.barStepMs));
    expect(delay(container.querySelector("[data-marker=you]")!)).toBe(b.markerStartMs);
    expect(delay(container.querySelector("p[data-m=fade].text-body:not(.font-extrabold)")!)).toBe(b.captionStartMs);
  });

  it("one ripple after the marker is in, then it is gone", () => {
    const { container } = render(<PercentileSlide view={percentile} />);
    expect(container.querySelector("[data-ripple]")).toBeNull();
    act(() => void vi.advanceTimersByTime(b.markerStartMs + SHARED.riseMs + 1));
    act(() => void vi.advanceTimersByTime(20));
    expect(container.querySelector("[data-ripple]")).not.toBeNull();
    act(() => void vi.advanceTimersByTime(SHARED.rippleMs + 200));
    expect(container.querySelector("[data-ripple]")).toBeNull();
  });

  it("a settle tap from an earlier slide (signal already above 0 at mount) does not cancel the ripple; a new tap removes it", () => {
    const view = (signal: number): React.JSX.Element => (
      <SettleProvider signal={signal}>
        <PercentileSlide view={percentile} />
      </SettleProvider>
    );
    const { container, rerender } = render(view(3));
    act(() => void vi.advanceTimersByTime(b.markerStartMs + SHARED.riseMs + 1));
    act(() => void vi.advanceTimersByTime(20));
    expect(container.querySelector("[data-ripple]")).not.toBeNull();
    rerender(view(4));
    expect(container.querySelector("[data-ripple]")).toBeNull();
  });

  it("settled: final rank, no ripple, no timers", () => {
    const { container } = render(
      <SettleProvider settled>
        <PercentileSlide view={percentile} />
      </SettleProvider>,
    );
    expect(hero(container)).toBe(d.heroRank);
    expect(vi.getTimerCount()).toBe(0);
    act(() => void vi.advanceTimersByTime(5000));
    expect(container.querySelector("[data-ripple]")).toBeNull();
  });
});
