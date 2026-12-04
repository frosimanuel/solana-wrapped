// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FEES_PLAIN, FeesSlide } from "@/components/slides/FeesSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { feesView } from "./n3-views";

afterEach(cleanup);

function shown(view = feesView(3)): HTMLElement {
  return render(
    <SettleProvider settled>
      <FeesSlide view={view} />
    </SettleProvider>,
  ).container;
}

describe("FeesSlide v3", () => {
  it("the hero text and unit are the view's, with the sentence and paid value beside it", () => {
    const view = feesView(3);
    const c = shown(view);
    expect(c.querySelector(".type-hero")!.textContent).toBe(view.hero!.text);
    expect(c.textContent).toContain(view.data!.sentence);
    expect(c.textContent).toContain(view.data!.paid);
    expect(c.textContent).toContain("Failed attempts");
  });

  it("with no failures the hero is the dollars and no failed row shows", () => {
    const view = feesView(0);
    const c = shown(view);
    expect(c.querySelector(".type-hero")!.textContent).toBe("$12");
    expect(c.textContent).not.toContain("Failed attempts");
  });

  it("says in plain words what a fee is", () => {
    expect(shown().textContent).toContain(FEES_PLAIN);
    expect(FEES_PLAIN).toMatch(/fee/i);
  });

  it("uses no SVG and no green or teal; null data renders nothing", () => {
    const c = shown();
    expect(c.querySelector("svg")).toBeNull();
    expect(c.innerHTML).not.toMatch(/green|lime|teal/i);
    cleanup();
    expect(shown({ ...feesView(1), data: null }).textContent).toBe("");
  });
});
