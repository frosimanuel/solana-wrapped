// @vitest-environment jsdom
// Lane N2: TOP5, coral field (wave-c.md 2.2): the number-one token is the hero, ranks step up from the bottom.
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { Top5Slide } from "@/components/slides/Top5Slide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import type { Top5Slide as View } from "@/lib/slides/view-model";

const NAMES = ["BONK", "WIF", "JUP", "POPCAT", "PYTH"];
function viewOf(count: 3 | 5): View {
  return {
    key: "top5",
  label: "X",
  headline: "X",
  subline: "",
  source: "src",
  provenance: { summary: "", entries: [] },
  punchlines: [],
  emptyText: null,
  thin: false,
    setup: "Your most-traded tokens, from the bottom.",
    hero: { text: "BONK", chars: 4, countTo: null, format: { kind: "fixed" }, tag: "Number one" },
    data: {
      basis: count === 5 ? "Top five" : "Top five we could see",
      oneTokenLine: null,
      rows: NAMES.slice(0, count).map((symbol, i) => ({
        rank: i + 1,
        token: { symbol, mint: `mint-${symbol}` },
        swaps: 40 - i * 7,
        volume: i % 2 === 0 ? `$${(i + 1) * 1200}` : null,
      })),
    },
  };
}
const FIVE = viewOf(5);
const THREE = viewOf(3);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}
function mount(view: View, props: { settled?: boolean; paused?: boolean } = {}) {
  const tree = (p: { settled?: boolean; paused?: boolean }): React.JSX.Element => (
    <SettleProvider {...p}>
      <Top5Slide view={view} />
    </SettleProvider>
  );
  const r = render(tree(props));
  return { c: r.container, setPaused: (paused: boolean) => r.rerender(tree({ ...props, paused })) };
}
function rank(c: HTMLElement, n: number): HTMLElement {
  const el = c.querySelector<HTMLElement>(`[data-rank="${n}"]`);
  if (el === null) throw new Error(`no rank ${n}`);
  return el;
}
function ranks(c: HTMLElement): HTMLElement[] {
  return Array.from(c.querySelectorAll<HTMLElement>("[data-rank]"));
}

describe("one-token year (R2-08)", () => {
  it("shows number one and the one line, no list, and the chip carries only the dollars", () => {
    const base = viewOf(5);
    const one: View = {
      ...base,
      data: { basis: "Most traded", oneTokenLine: "775 of your 791 trades were GRAND.", rows: [{ rank: 1, token: { symbol: "GRAND", mint: "m" }, swaps: 775, volume: "$2,541" }] },
    };
    const { c } = mount(one, { settled: true });
    expect(ranks(c)).toHaveLength(1);
    expect(c.querySelector('[data-testid="top5-one-token"]')?.textContent).toBe("775 of your 791 trades were GRAND.");
    expect(rank(c, 1).textContent).toContain("$2,541");
    expect(rank(c, 1).textContent).not.toContain("775 swaps");
  });
});

describe("rows equal the view", () => {
  it("five tokens render five ranks, with the token, its swaps and its volume when priced", () => {
    const { c } = mount(FIVE, { settled: true });
    expect(ranks(c)).toHaveLength(5);
    FIVE.data!.rows.forEach((row) => {
      const el = rank(c, row.rank);
      expect(el.textContent).toContain(row.token.symbol);
      expect(el.textContent).toContain(String(row.swaps));
      if (row.volume !== null) expect(el.textContent).toContain(row.volume);
    });
  });

  it("three tokens render three ranks, none invented", () => {
    const { c } = mount(THREE, { settled: true });
    expect(ranks(c).map((r) => r.getAttribute("data-rank"))).toEqual(["1", "2", "3"]);
  });

  it("number one is the hero: the view's hero text is on the screen", () => {
    const { c } = mount(FIVE, { settled: true });
    expect(c.querySelector(".type-hero")?.textContent).toBe(FIVE.hero!.text);
    expect(rank(c, 1).hasAttribute("data-hero")).toBe(true);
  });

  it("says the basis from the view, 'Top five we could see' when the list was cut", () => {
    expect(mount(THREE, { settled: true }).c.textContent).toContain("Top five we could see");
    cleanup();
    expect(mount(FIVE, { settled: true }).c.textContent).toContain("Top five");
  });
});

describe("stepping up", () => {
  it("shows nothing in setup, then steps from last place up: 5 first, 4 next, number one at the reveal", () => {
    const { c } = mount(FIVE);
    expect(ranks(c).every((r) => r.style.opacity === "0")).toBe(true);
    advance(PHASE_START_MS.beat + 10);
    expect(rank(c, 5).style.opacity).toBe("1");
    expect(rank(c, 4).style.opacity).toBe("0");
    advance(50);
    expect(rank(c, 4).style.opacity).toBe("1");
    expect(rank(c, 3).style.opacity).toBe("0");
    expect(rank(c, 1).style.opacity).toBe("0");
    advance(1000);
    expect(ranks(c).every((r) => r.style.opacity === "1")).toBe(true);
  });

  it("three rows step from 3", () => {
    const { c } = mount(THREE);
    advance(PHASE_START_MS.beat + 10);
    expect(rank(c, 3).style.opacity).toBe("1");
    expect(rank(c, 2).style.opacity).toBe("0");
  });

  it("a hold pauses the stepping", () => {
    const { c, setPaused } = mount(FIVE);
    advance(PHASE_START_MS.beat + 10);
    setPaused(true);
    advance(3000);
    expect(rank(c, 5).style.opacity).toBe("1");
    expect(rank(c, 4).style.opacity).toBe("0");
  });
});

describe("reduced motion and house rules", () => {
  it("settled shows every row at once with no transition", () => {
    const { c } = mount(FIVE, { settled: true });
    ranks(c).forEach((r) => {
      expect(r.style.opacity).toBe("1");
      expect(r.style.transition).toBe("none");
    });
  });

  it("draws no SVG, uses no green or teal, and leaves the attribution to the stage Chrome", () => {
    const { c } = mount(FIVE, { settled: true });
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal|emerald/i);
    expect(c.textContent).not.toContain("Powered by");
  });
});
