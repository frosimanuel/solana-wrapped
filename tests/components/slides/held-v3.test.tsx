// @vitest-environment jsdom
// Lane N2: HELD, coral field: what the wallet still holds, top five.
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldSlide } from "@/components/slides/HeldSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import type { HeldSlide as View } from "@/lib/slides/view-model";

function viewOf(truncated: boolean): View {
  return {
    key: "held",
  label: "X",
  headline: "X",
  subline: "",
  source: "src",
  provenance: { summary: "", entries: [] },
  punchlines: [],
  emptyText: null,
  thin: false,
    setup: "What is still in the wallet.",
    hero: { text: "$4,210", chars: 6, countTo: null, format: { kind: "fixed" }, tag: "Still held" },
    data: {
      truncated,
      count: truncated ? 79 : 4,
      total: "$4,210",
      basis: truncated ? "Top five we could see" : "Your top holdings",
      rows: ["JUP", "WIF", "BONK", "POPCAT"].map((symbol, i) => ({ token: { symbol, mint: `m-${symbol}` }, value: `$${(4 - i) * 400}` })),
    },
  };
}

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
function mount(view: View, settled = false): HTMLElement {
  return render(
    <SettleProvider settled={settled}>
      <HeldSlide view={view} />
    </SettleProvider>,
  ).container;
}
function rows(c: HTMLElement): HTMLElement[] {
  return Array.from(c.querySelectorAll<HTMLElement>("[data-held-row]"));
}

describe("HELD", () => {
  it("the hero is the view's total, with its tag", () => {
    const v = viewOf(false);
    const c = mount(v, true);
    expect(c.querySelector(".type-hero")?.textContent).toBe(v.hero!.text);
    expect(c.textContent).toContain(v.hero!.tag);
  });

  it("lists every row the view gives, in order, with its value", () => {
    const v = viewOf(false);
    const c = mount(v, true);
    expect(rows(c)).toHaveLength(v.data!.rows.length);
    rows(c).forEach((r, i) => {
      expect(r.textContent).toContain(v.data!.rows[i]!.token.symbol);
      expect(r.textContent).toContain(v.data!.rows[i]!.value);
    });
  });

  it("says 'the top five we could see' when the snapshot is truncated, and gives the full count", () => {
    const v = viewOf(true);
    const c = mount(v, true);
    expect(c.textContent?.toLowerCase()).toContain("top five we could see");
    expect(c.textContent).toContain("79");
  });

  it("does not claim a cut when the snapshot is whole", () => {
    expect(mount(viewOf(false), true).textContent?.toLowerCase()).not.toContain("we could see");
  });

  it("rows rise one after another after the reveal, and are all shown settled with no transition", () => {
    const c = mount(viewOf(false));
    expect(rows(c).every((r) => r.style.opacity === "0")).toBe(true);
    advance(4500);
    expect(rows(c).every((r) => r.style.opacity === "1")).toBe(true);
    cleanup();
    const s = mount(viewOf(false), true);
    rows(s).forEach((r) => {
      expect(r.style.opacity).toBe("1");
      expect(r.style.transition).toBe("none");
    });
  });

  it("draws no SVG, no green or teal, no second attribution", () => {
    const c = mount(viewOf(true), true);
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal|emerald/i);
    expect(c.textContent).not.toContain("Powered by");
  });
});
