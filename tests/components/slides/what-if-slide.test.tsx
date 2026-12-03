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
  return Array.from(container.querySelectorAll("p")).filter((p) => /\btext-display\b/.test(p.className));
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
    expect(labels.slice(-3)).toEqual(["Your result", "Held SOL, each buy until its sale", "Difference"]);
    expect(container.querySelector(".bg-accent")).toBeNull();
    expect(container.textContent).not.toContain("SOL since you started");
    expect(container.textContent).not.toContain("SOL went from");
  });

  it("the compact SOL section does not repeat the slide's source line", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    // Once, inside the slide's own source line at the foot.
    const mentions = (container.textContent ?? "").split("SOL/USD daily prices from CoinGecko").length - 1;
    expect(mentions).toBe(1);
  });

  it("without items the SOL difference is the one display-size figure", () => {
    const view = whatIfView(false);
    expect(view.data?.items).toHaveLength(0);
    const { container } = render(<WhatIfSlide view={view} />);
    // FKey's "$237.66" is too long for one line at 96px, so it steps down to headline (40px); it is still the only figure.
    const figures = Array.from(container.querySelectorAll("p.font-display"));
    expect(figures).toHaveLength(1);
    expect(figures[0]!.className).toContain("text-headline");
    expect(figures[0]!.className).toContain("whitespace-nowrap");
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

describe("WhatIfSlide item row", () => {
  it("names the other sold tokens as a plain list of symbols, without repeats, never 'Also: Art'", () => {
    const base = whatIfView(true);
    const top = base.data!.items[0]!;
    const named = (symbol: string) => ({ ...top, token: { ...top.token, symbol, mint: `mint-${symbol}` } });
    const view: WhatIfView = { ...base, data: { ...base.data!, items: [top, named("Art"), named("X"), named("X")] } };
    const { container } = render(<WhatIfSlide view={view} />);
    expect(container.querySelector("li")!.textContent).toContain("Also sold: Art, X");
    expect(container.textContent).not.toContain("Also: ");
  });

  it("sets the punchline at body size (17px), like every other slide", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    const punchline = Array.from(container.querySelectorAll("p")).find((p) => view.punchlines.some((x) => x.text === p.textContent));
    expect(punchline?.className).toContain("text-body");
    expect(punchline?.className).not.toContain("text-lg");
  });
});

describe("WhatIfSlide money wording (finding 6)", () => {
  it("a dodged sale reads as a loss avoided, so it does not look like it contradicts a negative result", () => {
    const { container } = render(<WhatIfSlide view={whatIfView(true)} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Loss avoided");
    expect(text).not.toMatch(/Avoided(?! )/);
  });

  it("the hero amount is printed at the precision of the Difference row beneath it", () => {
    const view = whatIfView(true);
    const { container } = render(<WhatIfSlide view={view} />);
    const hero = view.data?.items[0]?.saved ?? "";
    expect(hero).toMatch(/\.\d\d$/);
    expect(container.textContent).toContain(view.data?.sol?.differenceSigned ?? "missing");
    expect(view.data?.sol?.differenceSigned).toMatch(/\.\d\d$/);
  });
});
