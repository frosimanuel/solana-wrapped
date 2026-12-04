// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TickerSlide, showableFacts } from "@/components/slides/TickerSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { tickerView } from "./n3-views";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const FACTS = ["$12 in network fees.", "3 failed attempts.", "2 free tokens landed in your wallet.", "9 trades in one day."];

function settled(facts: readonly string[]): HTMLElement {
  return render(
    <SettleProvider settled>
      <TickerSlide view={tickerView(facts)} />
    </SettleProvider>,
  ).container;
}

describe("TickerSlide v3", () => {
  it("lists the view's facts in order, each as its own row", () => {
    const c = settled(FACTS);
    const rows = [...c.querySelectorAll("li")].map((li) => li.textContent);
    expect(rows).toHaveLength(4);
    FACTS.forEach((fact, i) => expect(rows[i]).toContain(fact));
  });

  it("never renders fewer than two facts", () => {
    expect(settled(["Only one."]).textContent).toBe("");
    cleanup();
    expect(settled([]).textContent).toBe("");
  });

  it("never shows a $0 value, but keeps $0.35", () => {
    expect(showableFacts(["2 free tokens landed, worth about $0.", "$0.35 in network fees.", "1 trade."])).toEqual(["$0.35 in network fees.", "1 trade."]);
    const c = settled(["1 free token landed, worth about $0.", "$12 in network fees."]);
    expect(c.textContent).toBe("");
  });

  it("shows at most five facts", () => {
    const c = settled(["a1.", "a2.", "a3.", "a4.", "a5.", "a6."]);
    expect(c.querySelectorAll("li")).toHaveLength(5);
  });

  it("steps the facts in: the first at the beat, the rest at the reveal; settled shows all", () => {
    const { container } = render(
      <SettleProvider>
        <TickerSlide view={tickerView(FACTS)} />
      </SettleProvider>,
    );
    const op = (i: number): string => (container.querySelectorAll("li > div")[i] as HTMLElement).style.opacity;
    expect(op(0)).toBe("0");
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.beat + 50));
    expect([op(0), op(1)]).toEqual(["1", "0"]);
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.reveal - PHASE_START_MS.beat));
    expect(op(3)).toBe("1");
  });

  it("has no hero, no SVG and no green or teal", () => {
    const c = settled(FACTS);
    expect(c.querySelector(".type-hero")).toBeNull();
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal/i);
  });
});
