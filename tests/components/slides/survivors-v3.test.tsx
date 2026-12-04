// @vitest-environment jsdom
// Lane N2: SURVIVORS, night field: only for wallets with no dead token. "All N still trading."
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SurvivorsSlide } from "@/components/slides/SurvivorsSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import type { SurvivorsSlide as View } from "@/lib/slides/view-model";

function viewOf(n: number): View {
  return {
    key: "survivors",
  label: "X",
  headline: "X",
  subline: "",
  source: "src",
  provenance: { summary: "", entries: [] },
  punchlines: [],
  emptyText: null,
  thin: false,
    setup: "Everyone made it.",
    hero: { text: `ALL ${n}`, chars: 5, countTo: null, format: { kind: "fixed" }, tag: "Still trading" },
    data: {
      count: n,
      sentence: `All ${n} tokens we checked are still trading.`,
      tokens: Array.from({ length: n }, (_, i) => ({ symbol: `TOK${i}`, mint: `m${i}` })),
    },
  };
}
afterEach(cleanup);
function mount(view: View, settled = true): HTMLElement {
  return render(
    <SettleProvider settled={settled}>
      <SurvivorsSlide view={view} />
    </SettleProvider>,
  ).container;
}

describe("SURVIVORS", () => {
  it("the hero is 'all N still trading' from the view, and the sentence is the view's", () => {
    const v = viewOf(4);
    const c = mount(v);
    expect(c.querySelector(".type-hero")?.textContent).toBe("ALL 4");
    expect(c.textContent).toContain(v.data!.sentence);
  });

  it("shows each token as a chip, none marked dead", () => {
    const c = mount(viewOf(4));
    const chips = c.querySelectorAll("[data-survivor]");
    expect(chips).toHaveLength(4);
    expect(c.textContent).not.toContain("Dead");
  });

  it("caps the chips at six and says how many more", () => {
    const c = mount(viewOf(9));
    expect(c.querySelectorAll("[data-survivor]")).toHaveLength(6);
    expect(c.textContent).toContain("+3 more");
  });

  it("settled shows the chips at once with no transition; live they wait for the reveal", () => {
    const c = mount(viewOf(3));
    c.querySelectorAll<HTMLElement>("[data-survivor]").forEach((s) => {
      expect(s.style.opacity).toBe("1");
      expect(s.style.transition).toBe("none");
    });
    cleanup();
    const live = mount(viewOf(3), false);
    live.querySelectorAll<HTMLElement>("[data-survivor]").forEach((s) => expect(s.style.opacity).toBe("0"));
  });

  it("no SVG, no green or teal, no second attribution", () => {
    const c = mount(viewOf(3));
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal|emerald/i);
    expect(c.textContent).not.toContain("Powered by");
  });
});
