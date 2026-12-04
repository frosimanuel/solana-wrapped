// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SolMomentsSlide } from "@/components/slides/SolMomentsSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { solMomentsView } from "./n3-views";

afterEach(cleanup);

function shown(view = solMomentsView()): HTMLElement {
  return render(
    <SettleProvider settled>
      <SolMomentsSlide view={view} />
    </SettleProvider>,
  ).container;
}

describe("SolMomentsSlide v3", () => {
  it("shows the worst day, high and low exactly as the view has them, with dates marked UTC", () => {
    const view = solMomentsView();
    const c = shown(view);
    expect(c.querySelector(".type-hero")!.textContent).toBe(view.hero!.text);
    for (const text of [view.data!.worstDay.dateLabel, view.data!.worstDay.pct, view.data!.high.usd, view.data!.low.usd]) {
      expect(c.textContent).toContain(text);
    }
    expect(c.textContent).toContain("Apr 7, 2026 (UTC)");
    expect(c.textContent).toContain(view.data!.honestyLine);
  });

  it("says nothing about trading when the view does not know", () => {
    expect(shown(solMomentsView()).textContent).not.toMatch(/trade that day/);
    cleanup();
    expect(shown(solMomentsView(null)).textContent).not.toMatch(/trade that day/);
  });

  it("says 'You traded that day.' or 'You did not trade that day.' only when the view says true or false", () => {
    expect(shown(solMomentsView(true)).textContent).toContain("You traded that day.");
    cleanup();
    expect(shown(solMomentsView(false)).textContent).toContain("You did not trade that day.");
  });

  it("uses no SVG and no green or teal; null data renders nothing", () => {
    const c = shown();
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal/i);
    cleanup();
    expect(shown({ ...solMomentsView(), data: null }).textContent).toBe("");
  });
});
