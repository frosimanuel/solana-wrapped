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

function displayFigures(container: HTMLElement): Element[] {
  return Array.from(container.querySelectorAll("p")).filter((p) => /text-\[(84|60|44)px\]/.test(p.className));
}

describe("WhatIfSlide size rule (one display figure per screen)", () => {
  it("with counterfactual items the display figure is the top item, not the SOL difference", () => {
    const view = whatIfView(true);
    expect(view.data?.items.length).toBeGreaterThan(0);
    const { container } = render(<WhatIfSlide view={view} />);
    expect(displayFigures(container)).toHaveLength(1);
    expect(container.textContent).toContain("Against just holding SOL");
  });

  it("with items the SOL section is compact: label, three one-line rows ending in Difference, and no accent anywhere", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    const labels = Array.from(container.querySelectorAll("dt")).map((dt) => dt.textContent);
    expect(labels.slice(-3)).toEqual(["Your result", "Held SOL, from each buy day", "Difference"]);
    expect(container.querySelector(".bg-accent")).toBeNull();
    expect(container.textContent).not.toContain("SOL since you started");
    expect(container.textContent).not.toContain("SOL went from");
  });

  it("without items the SOL difference is the one display-size figure", () => {
    const view = whatIfView(false);
    expect(view.data?.items).toHaveLength(0);
    const { container } = render(<WhatIfSlide view={view} />);
    expect(displayFigures(container)).toHaveLength(1);
  });
});

describe("WhatIfSlide hierarchy (the top item's amount is the one figure)", () => {
  it("shows the top item's amount once, as the display figure, and the row does not repeat it", () => {
    const view = whatIfView(true);
    const top = view.data!.items[0]!;
    const amount = top.kind === "missed" ? top.leftOnTable : top.saved;
    expect(amount).toBeTruthy();
    const { container } = render(<WhatIfSlide view={view} />);
    const figures = displayFigures(container);
    expect(figures).toHaveLength(1);
    expect(figures[0]!.textContent).toContain(amount!);
    expect(container.querySelectorAll("li")[0]!.textContent).not.toContain(amount!);
    expect(container.innerHTML).not.toContain("text-[28px]");
  });

  it("a missed top item leads with its left-behind amount and the row keeps the multiple", () => {
    const base = whatIfView(true);
    const dodged = base.data!.items[0]!;
    const missed = { ...dodged, kind: "missed" as const, leftOnTable: "$9,672", rise: "12.2x", saved: null, drop: null };
    const view: WhatIfView = { ...base, data: { ...base.data!, items: [missed] } };
    const { container } = render(<WhatIfSlide view={view} />);
    expect(displayFigures(container)[0]!.textContent).toContain("$9,672");
    expect(container.textContent).toContain("Left behind");
    expect(container.querySelector("li")!.textContent).toContain("Rose 12.2x");
    expect(container.querySelector("li")!.textContent).not.toContain("$9,672");
  });
});
