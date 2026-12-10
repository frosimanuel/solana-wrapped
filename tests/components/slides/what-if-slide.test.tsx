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
// R3-02/03/05: with a sale, the dollars it saved or cost are the one hero, the SOL comparison lives on SOL's year, and the sale
// line does not say the amount again. Without a sale the SOL difference is the hero, as before.
describe("WhatIfSlide hero rule (invariant 2: one hero element)", () => {
  it("with counterfactual items the dollars are the hero and the SOL rows are not on this screen", () => {
    const view = whatIfView(true);
    expect(view.data?.items.length).toBeGreaterThan(0);
    const { container } = render(<WhatIfSlide view={view} />);
    expect(view.hero?.text).toBe(view.data!.items[0]!.saved);
    expect(heroes(container)).toHaveLength(1);
    expect(heroes(container)[0]!.textContent).toBe(view.hero!.text);
    expect(container.querySelector("h3")).toBeNull();
    expect(container.textContent).not.toContain("Against just holding SOL");
    expect(container.textContent).not.toContain("If you had kept the SOL instead");
  });

  it("the sale line names the token and the date, not the amount again, and the source line shows once", () => {
    const view = whatIfView(true);
    const item = view.data!.items[0]!;
    const { container } = render(<WhatIfSlide view={view} />);
    const text = container.textContent ?? "";
    expect(text).toContain(`Sold ${item.token.symbol} ${item.soldOn}`);
    // The tag line under the hero is only token and date: the amount is not said in it.
    const tag = Array.from(container.querySelectorAll(".type-tag")).find((el) => el.textContent?.startsWith("Sold "));
    expect(tag?.textContent).toBe(`Sold ${item.token.symbol} ${item.soldOn}`);
    expect((text.split("SOL/USD daily prices from CoinGecko").length - 1)).toBeLessThanOrEqual(1);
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

  it("R4-03: without items the hero gap is not restated as a sentence and 'Your result' is defined once", () => {
    const view = whatIfView(false);
    const { container } = render(<WhatIfSlide view={view} />);
    const text = container.textContent ?? "";
    expect(text).not.toContain(view.data!.sol!.hero);
    expect(text).not.toContain("plus what you still hold");
    expect(text.split("Your result is").length - 1).toBeLessThanOrEqual(1);
    expect(text.split("Against just holding SOL").length - 1).toBeLessThanOrEqual(1);
  });
});

describe("WhatIfSlide money wording (finding 6)", () => {
  it("a dodged sale's hero says it was saved, so it does not look like it contradicts a negative result", () => {
    const view = whatIfView(true);
    expect(view.hero?.tag).toBe("saved by selling before the fall");
    const { container } = render(<WhatIfSlide view={view} />);
    expect(container.textContent).toContain("saved by selling before the fall");
  });

  it("a missed sale's hero is the amount left behind, from the view model", () => {
    const base = whatIfView(true);
    const dodged = base.data!.items[0]!;
    const missed = { ...dodged, kind: "missed" as const, leftOnTable: "$9,672", rise: "12.2x", saved: null, drop: null };
    const hero = { ...base.hero!, text: "$9,672", chars: 6, tag: "left behind by selling too early" };
    const view: WhatIfView = { ...base, hero, data: { ...base.data!, items: [missed] } };
    const { container } = render(<WhatIfSlide view={view} />);
    expect(heroes(container)[0]!.textContent).toBe("$9,672");
    expect(container.textContent).toContain("left behind by selling too early");
  });

  it("the sale amount is printed at the precision of the SOL difference on SOL's year", () => {
    const view = whatIfView(true);
    const amount = view.data?.items[0]?.saved ?? "";
    expect(amount).toMatch(/\.\d\d$/);
    expect(view.hero?.text).toBe(amount);
    expect(view.data?.sol?.differenceSigned).toMatch(/\.\d\d$/);
  });
});
