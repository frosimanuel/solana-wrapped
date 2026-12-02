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
  it("with counterfactual items the SOL difference is headline size, so no display figure is on screen", () => {
    const view = whatIfView(true);
    expect(view.data?.items.length).toBeGreaterThan(0);
    const { container } = render(<WhatIfSlide view={view} />);
    expect(displayFigures(container)).toHaveLength(0);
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
