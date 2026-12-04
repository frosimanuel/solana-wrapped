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
  it("the hero is the view's; the paid dollars sit beside it once", () => {
    const view = feesView(3);
    const c = shown(view);
    expect(c.querySelector(".type-hero")!.textContent).toBe(view.hero!.text);
    expect(c.textContent).toContain(view.data!.paid);
  });

  it("D-058 inside the screen: the failed count and the dollars each appear once in what is seen", () => {
    const view = feesView(13);
    const c = shown(view);
    c.querySelectorAll(".sr-only").forEach((n) => n.remove());
    const text = c.textContent!;
    expect(text.match(/(?<!\d)13(?!\d)/g) ?? []).toHaveLength(1);
    expect(text.split(view.data!.paid)).toHaveLength(2);
  });

  it("with no failures the hero is the dollars and no failed row shows", () => {
    const view = feesView(0);
    const c = shown(view);
    expect(c.querySelector(".type-hero")!.textContent).toBe("$12");
    expect(c.textContent).not.toContain("Failed attempts");
    c.querySelectorAll(".sr-only").forEach((n) => n.remove());
    expect(c.textContent!.split("$12")).toHaveLength(2);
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
