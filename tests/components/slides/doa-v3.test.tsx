// @vitest-environment jsdom
// Lane N2: DOA, night field: the shortest life among the dead tokens, in plain words.
import { act, cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DoaSlide } from "@/components/slides/DoaSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import type { DoaSlide as View } from "@/lib/slides/view-model";

const VIEW: View = {
  key: "doa",
  label: "X",
  headline: "X",
  subline: "",
  source: "src",
  provenance: { summary: "", entries: [] },
  punchlines: [],
  emptyText: null,
  thin: false,
  setup: "Dead on arrival.",
  hero: { text: "0 DAYS", chars: 6, countTo: null, format: { kind: "fixed" }, tag: "Shortest life" },
  data: {
    token: { symbol: "RUGCAT", mint: "m-rugcat" },
    lived: "less than a day",
    sentence: "Shortest life: RUGCAT, less than a day. Longest: OLDDOG, 41 days.",
  },
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
function mount(view: View, settled = false): HTMLElement {
  return render(
    <SettleProvider settled={settled}>
      <DoaSlide view={view} />
    </SettleProvider>,
  ).container;
}

describe("DOA", () => {
  it("shows the hero days from the view and the token it belongs to", () => {
    const c = mount(VIEW, true);
    expect(c.querySelector(".type-hero")?.textContent).toBe("0 DAYS");
    expect(c.querySelector("[data-part='token']")?.textContent).toContain("RUGCAT");
    expect(c.textContent).toContain(VIEW.data!.lived);
  });

  it("says the view's sentence word for word, plain, with no added joke", () => {
    const c = mount(VIEW, true);
    expect(c.querySelector("[data-part='sentence']")?.textContent).toBe(VIEW.data!.sentence);
    expect(c.textContent).not.toMatch(/rip|lol|rekt|rugged|loser|oops/i);
  });

  it("the token is marked dead in words, and the setup line is shown", () => {
    const c = mount(VIEW, true);
    expect(c.textContent).toContain("Dead");
    expect(c.textContent).toContain(VIEW.setup);
  });

  it("the hero and sentence land at the reveal, not before", () => {
    const c = mount(VIEW);
    const sentence = c.querySelector<HTMLElement>("[data-part='sentence']")!;
    expect(sentence.style.opacity).toBe("0");
    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(sentence.style.opacity).toBe("1");
  });

  it("settled (reduced motion) shows everything at once with no transition", () => {
    const c = mount(VIEW, true);
    const sentence = c.querySelector<HTMLElement>("[data-part='sentence']")!;
    expect(sentence.style.opacity).toBe("1");
    expect(sentence.style.transition).toBe("none");
  });

  it("no SVG, no green or teal in markup or doa.css, no second attribution", () => {
    const c = mount(VIEW, true);
    expect(c.querySelector("svg")).toBeNull();
    const css = readFileSync("components/slides/doa.css", "utf8");
    expect(c.innerHTML + css).not.toMatch(/green|lime|teal|emerald/i);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(c.textContent).not.toContain("Powered by");
  });
});
