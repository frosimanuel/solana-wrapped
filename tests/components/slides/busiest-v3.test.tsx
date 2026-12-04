// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shortDate } from "@/components/slides/N1Parts";
import { BusiestSlide } from "@/components/slides/BusiestSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { busiestView as v } from "./n1-fixtures";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function mount(settled: boolean) {
  return render(
    <SettleProvider settled={settled}>
      <BusiestSlide view={v} />
    </SettleProvider>,
  );
}

describe("BusiestSlide", () => {
  it("settled: setup, the date hero, the token and the sentence are the view's", () => {
    const { container } = mount(true);
    expect(container.textContent).toContain(v.setup);
    expect(container.querySelector(".type-hero")?.textContent).toBe("94");
    expect(container.textContent).toContain(v.data!.token!.symbol);
    expect(container.textContent).toContain(v.data!.sentence);
    expect(container.textContent).toContain(shortDate(v.data!.dateLabel));
    expect(container.textContent).toContain("05:00 UTC");
  });
  it("reduced motion (settled) shows the sentence at once; unsettled hides it until the reveal", () => {
    const settled = mount(true);
    const sentence = Array.from(settled.container.querySelectorAll<HTMLElement>("p")).find((p) => p.textContent === v.data!.sentence)!;
    expect(sentence.style.opacity).toBe("1");
    cleanup();
    const live = mount(false);
    const s2 = Array.from(live.container.querySelectorAll<HTMLElement>("p")).find((p) => p.textContent === v.data!.sentence)!;
    expect(s2.style.opacity).toBe("0");
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.reveal));
    expect(s2.style.opacity).toBe("1");
  });
  it("draws no SVG and no green or teal", () => {
    const { container } = mount(true);
    expect(container.querySelector("svg")).toBeNull();
    const src = readFileSync("components/slides/BusiestSlide.tsx", "utf8");
    expect(src).not.toMatch(/\b(green|lime|teal)\b/i);
  });
  it("empty data renders the empty sentence", () => {
    const { container } = render(<BusiestSlide view={{ ...v, data: null, hero: null, emptyText: "Nothing here." }} />);
    expect(container.textContent).toContain("Nothing here.");
  });
});
