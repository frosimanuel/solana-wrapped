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

describe("GraveyardSlide choreography", () => {
  const b = BEATS.graveyard;
  const d = graveyard.data!;

  it("the hero is one string, 'N of M', and only N counts", () => {
    expect(d.hero).toMatch(/^\d+ of \d+$/);
    const [, total] = d.hero.split(" of ");
    const { container } = render(<GraveyardSlide view={graveyard} />);
    act(() => void vi.advanceTimersByTime(b.countStartMs - 20));
    expect(hero(container)).toBe(`0 of ${total}`);
    act(() => void vi.advanceTimersByTime(600));
    const mid = hero(container);
    expect(mid).toMatch(new RegExp(` of ${total}$`));
    act(() => void vi.advanceTimersByTime(COUNT_DURATION_MS));
    expect(hero(container)).toBe(d.hero);
  });

  it("stages the sentence at sentenceStartMs and the rows 250 ms apart from rowsStartMs", () => {
    const { container } = render(<GraveyardSlide view={graveyard} />);
    const sentence = container.querySelector("[data-sentence]")!;
    expect(delay(sentence)).toBe(b.sentenceStartMs);
    const rows = Array.from(container.querySelectorAll("li[data-row]"));
    expect(rows.length).toBeGreaterThan(1);
    rows.forEach((row, i) => expect(delay(row)).toBe(b.rowsStartMs + Math.min(i, b.maxRows - 1) * b.rowStepMs));
    expect(b.rowStepMs).toBe(250);
  });

  it("rows are at full opacity until the cycle starts, then one holds focus and the rest rest at 0.7", () => {
    const { container } = render(<GraveyardSlide view={graveyard} />);
    const inner = (): number[] => Array.from(container.querySelectorAll("li[data-row] > div")).map((e) => Number((e as HTMLElement).style.opacity));
    expect(inner().every((o) => o === 1)).toBe(true);
    const rowCount = d.tombstones.length;
    const last = b.rowsStartMs + b.rowStepMs * (Math.min(rowCount, b.maxRows) - 1);
    act(() => void vi.advanceTimersByTime(last + b.focusAfterLastMs));
    expect(inner()).toEqual(inner().map((_, i) => (i === 0 ? 1 : SHARED.focusRestOpacity)));
  });

  it("settled: final hero, all rows at 1, no timers", () => {
    const { container } = render(
      <SettleProvider settled>
        <GraveyardSlide view={graveyard} />
      </SettleProvider>,
    );
    expect(hero(container)).toBe(d.hero);
    expect(vi.getTimerCount()).toBe(0);
    act(() => void vi.advanceTimersByTime(20000));
    expect(Array.from(container.querySelectorAll("li[data-row] > div")).every((e) => (e as HTMLElement).style.opacity === "1")).toBe(true);
  });

  it("a settle tap during the count lands the final string and ends the cycle", () => {
    const view = (signal: number): React.JSX.Element => (
      <SettleProvider signal={signal}>
        <GraveyardSlide view={graveyard} />
      </SettleProvider>
    );
    const { container, rerender } = render(view(0));
    act(() => void vi.advanceTimersByTime(900));
    rerender(view(1));
    expect(hero(container)).toBe(d.hero);
    act(() => void vi.advanceTimersByTime(20000));
    expect(Array.from(container.querySelectorAll("li[data-row] > div")).every((e) => (e as HTMLElement).style.opacity === "1")).toBe(true);
  });

  it("not active (wipe in): the hero shows final text and nothing runs", () => {
    const { container } = render(
      <SettleProvider active={false}>
        <GraveyardSlide view={graveyard} />
      </SettleProvider>,
    );
    expect(hero(container)).toBe(d.hero);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows the final hero byte-equal after the count", () => {
    const { container } = render(<GraveyardSlide view={graveyard} />);
    act(() => void vi.advanceTimersByTime(COUNT_DURATION_MS + 50));
    expect(hero(container)).toBe(d.hero);
  });
});

describe("WhatIfSlide choreography", () => {
  const b = BEATS.whatIf;

  it("the figure is final in the DOM under the halves and never counts", () => {
    const { container } = render(<WhatIfSlide view={whatIf} />);
    const figure = whatIf.data!.items[0]!;
    const value = figure.kind === "missed" ? figure.leftOnTable : figure.saved;
    expect(container.querySelector("[data-halves]")?.textContent).toContain(value!.replace(/^[+-]/, ""));
    expect(container.querySelectorAll("[data-halves-panel]")).toHaveLength(2);
    act(() => void vi.advanceTimersByTime(b.halvesOpenStartMs + 50));
    expect(container.querySelector("[data-halves]")?.textContent).toContain(value!.replace(/^[+-]/, ""));
    act(() => void vi.advanceTimersByTime(b.halvesMs));
    expect(container.querySelectorAll("[data-halves-panel]")).toHaveLength(0);
  });

  it("stages caption, sentence, first row and the SOL label then rows from beats.ts", () => {
    const { container } = render(<WhatIfSlide view={whatIf} />);
    const delays = Array.from(container.querySelectorAll("[data-m=rise]")).map(delay);
    expect(delays).toContain(b.captionStartMs);
    expect(delays).toContain(b.sentenceStartMs);
    expect(delays).toContain(b.firstRowStartMs);
    expect(delays).toContain(b.solLabelStartMs);
    expect(delays).toContain(b.solLabelStartMs + b.solRowStepMs);
    expect(delays).toContain(b.solLabelStartMs + 3 * b.solRowStepMs);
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
