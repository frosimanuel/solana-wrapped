// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { WhatIfSlide } from "@/components/slides/WhatIfSlide";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type WhatIfSlide as WhatIfView } from "@/lib/slides/view-model";

afterEach(cleanup);

const fkey = reportSchema.parse(fkeyJson);

function whatIfView(withItems: boolean): WhatIfView {
  const extras = withItems ? fkey.extras! : { ...fkey.extras!, counterfactuals: [] };
  const slide = toSlideViewModel(fkey, extras).slides.find((s) => s.key === "what-if");
  if (!slide || slide.key !== "what-if") throw new Error("what-if missing");
  return slide;
}

function heroes(container: HTMLElement): Element[] {
  return Array.from(container.querySelectorAll(".type-hero"));
}

// Rewritten for the Wave B look (direction section 8, screen 5). Replaces the old size-rule, hierarchy and item-row
// blocks that pinned `text-display`, `text-headline`, `whitespace-nowrap`, `li` rows, "Also sold" and body-size
// punchlines. One `.type-hero` per screen replaces "one display figure" (invariant 2); the sale rows and punchline
// are gone because a reveal holds the hero plus one sentence (invariant 11). The SOL rows, source line and
// dollar precision tests keep their clauses.
describe("WhatIfSlide hero rule (invariant 2: one hero element)", () => {
  it("with counterfactual items the SOL difference is never the hero", () => {
    const view = whatIfView(true);
    expect(view.data?.items.length).toBeGreaterThan(0);
    const { container } = render(<WhatIfSlide view={view} />);
    // FKey's sale is a token that stopped trading: no fall to count, so no hero (the sentence carries it). Never the SOL difference.
    expect(view.hero).toBeNull();
    expect(heroes(container)).toHaveLength(0);
    expect(container.textContent).toContain("Against just holding SOL");
  });

  // R4b: the block's label had the row labels' style, so "Your result / kept the SOL / Difference" read as headless.
  it("the SOL rows sit under a real heading, styled apart from the row labels", () => {
    const { container } = render(<WhatIfSlide view={whatIfView(true)} />);
    const heading = container.querySelector("h3");
    expect(heading?.textContent).toBe("Against just holding SOL");
    expect(heading?.className).toContain("font-bold");
  });

  it("with items the SOL section is two rows plus a Difference row, and the accent stays on shapes", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    const labels = Array.from(container.querySelectorAll("dt")).map((dt) => dt.textContent);
    expect(labels.slice(-3)).toEqual(["Your result", "If you had kept the SOL instead", "Difference"]);
    expect(container.querySelector(".bg-accent")).toBeNull();
    expect(container.textContent).not.toContain("SOL since you started");
    expect(container.textContent).not.toContain("SOL went from");
  });

  it("the SOL section does not repeat the slide's source line", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    const mentions = (container.textContent ?? "").split("SOL/USD daily prices from CoinGecko").length - 1;
    expect(mentions).toBe(1);
  });

  it("without items the SOL difference is the one hero and the Difference row is not repeated", () => {
    const view = whatIfView(false);
    expect(view.data?.items).toHaveLength(0);
    const { container } = render(<WhatIfSlide view={view} />);
    expect(heroes(container)).toHaveLength(1);
    expect(heroes(container)[0]!.textContent).toBe(view.data!.sol!.differenceSigned);
    const labels = Array.from(container.querySelectorAll("dt")).map((dt) => dt.textContent);
    expect(labels).not.toContain("Difference");
  });
});

describe("WhatIfSlide money wording (finding 6)", () => {
  it("a dodged sale reads as a loss avoided, so it does not look like it contradicts a negative result", () => {
    const { container } = render(<WhatIfSlide view={whatIfView(true)} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Loss avoided");
    expect(text).not.toMatch(/Avoided(?! )/);
  });

  it("a missed sale says what was left behind, with the amount from the view model", () => {
    const base = whatIfView(true);
    const dodged = base.data!.items[0]!;
    const missed = { ...dodged, kind: "missed" as const, leftOnTable: "$9,672", rise: "12.2x", saved: null, drop: null };
    const view: WhatIfView = { ...base, data: { ...base.data!, items: [missed] } };
    const { container } = render(<WhatIfSlide view={view} />);
    expect(container.textContent).toContain("Left behind $9,672");
    // Layout lane: at 375 the amount wrapped onto a line of its own. The caption and its amount are one unbreakable unit.
    const unit = Array.from(container.querySelectorAll<HTMLElement>(".whitespace-nowrap")).find((el) => el.textContent === "Left behind $9,672");
    expect(unit).toBeDefined();
  });

  it("the sale amount is printed at the precision of the Difference row beneath it", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    const amount = view.data?.items[0]?.saved ?? "";
    expect(amount).toMatch(/\.\d\d$/);
    expect(container.textContent).toContain(amount);
    expect(container.textContent).toContain(view.data?.sol?.differenceSigned ?? "missing");
    expect(view.data?.sol?.differenceSigned).toMatch(/\.\d\d$/);
  });
});
