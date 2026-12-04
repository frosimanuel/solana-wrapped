// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RhythmSlide } from "@/components/slides/RhythmSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { RHYTHM_DAYS, rhythmView as v } from "./n1-fixtures";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function mount(settled: boolean) {
  return render(
    <SettleProvider settled={settled}>
      <RhythmSlide view={v} />
    </SettleProvider>,
  );
}
function dots(c: HTMLElement): HTMLElement[] {
  return Array.from(c.querySelectorAll<HTMLElement>("[data-day]"));
}

describe("RhythmSlide", () => {
  it("one DOM dot per real day of the window (Jan 1 to Mar 31 = 90)", () => {
    const { container } = mount(true);
    expect(dots(container)).toHaveLength(90);
    expect(new Set(dots(container).map((d) => d.dataset.day)).size).toBe(90);
  });
  it("lit dots equal activeDays exactly, on the right dates", () => {
    const { container } = mount(true);
    const lit = dots(container).filter((d) => d.dataset.lit === "true").map((d) => d.dataset.day);
    expect(lit).toEqual(RHYTHM_DAYS.map((d) => d.date));
    expect(lit).toHaveLength(v.data!.activeDays);
  });
  it("hero is the view's count and the sentence is shown", () => {
    const { container } = mount(true);
    expect(container.querySelector(".type-hero")?.textContent).toBe("5");
    expect(container.textContent).toContain(v.data!.sentence);
  });
  it("lit dots appear at the reveal when live, at once when settled", () => {
    const live = mount(false);
    expect(dots(live.container).filter((d) => d.dataset.lit === "true")).toHaveLength(0);
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.reveal));
    expect(dots(live.container).filter((d) => d.dataset.lit === "true")).toHaveLength(5);
  });
  it("draws no SVG and no green or teal", () => {
    const { container } = mount(true);
    expect(container.querySelector("svg")).toBeNull();
    const src = readFileSync("components/slides/RhythmSlide.tsx", "utf8") + readFileSync("components/slides/rhythm.css", "utf8");
    expect(src).not.toMatch(/\b(green|lime|teal)\b/i);
  });
  it("empty data renders the empty sentence", () => {
    const { container } = render(<RhythmSlide view={{ ...v, data: null, hero: null, emptyText: "Not enough." }} />);
    expect(container.textContent).toContain("Not enough.");
  });
});
