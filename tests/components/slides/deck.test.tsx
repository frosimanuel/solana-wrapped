// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Deck } from "@/components/slides/Deck";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { reportSchema } from "@/lib/report/types";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { SOL_COMPARISON_LABEL, SOL_PROVENANCE_LINE } from "@/lib/slides/copy";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

// The shell's first key press on a screen with beats settles it instead of moving on (motion.md 5.1). These tests
// walk the deck, so they run in the motion-off mode, where every screen is already settled.
beforeEach(() => window.localStorage.setItem("sw:reduce-motion", "1"));
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Deck (demo wallet)", () => {
  it("renders every slide one by one (D-023, plus persona from Wave C), each with the attribution and a drawer trigger", () => {
    const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));
    render(<Deck model={model} />);
    for (let i = 0; i < model.slides.length; i += 1) {
      expect(screen.getByLabelText(ATTRIBUTION_TEXT)).toBeTruthy();
      expect(screen.getByRole("button", { name: "How we computed this" })).toBeTruthy();
      // Every emitted key has a renderer: an empty frame fails here (screen-registry.tsx).
      expect(screen.getByTestId("slide-body").textContent?.length).toBeGreaterThan(0);
      fireEvent.keyDown(window, { key: "ArrowRight" });
    }
    // The old eight in deck order (wave 2, deck-open: What if and the graveyard right after the quiz); the Wave C screens the
    // demo extras can build sit between them (deck-real.test.ts pins the baked decks).
    const oldEight = ["intro", "what-if", "graveyard", "totals", "trades", "percentile", "persona", "card"];
    expect(model.slides.map((x) => x.key).filter((k) => oldEight.includes(k))).toEqual(oldEight);
  });

  function renderAt(key: string, extrasOverride: Record<string, unknown> = {}): void {
    const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse({ ...demoExtras, ...extrasOverride }));
    render(<Deck model={model} />);
    const index = model.slides.findIndex((x) => x.key === key);
    for (let i = 0; i < index; i += 1) fireEvent.keyDown(window, { key: "ArrowRight" });
  }

  it("shows the SOL provenance line on the What if slide, visibly (D-018, sol-story merged into what-if by D-023)", () => {
    renderAt("what-if", { counterfactuals: [] }); // R3-03: with a sale the SOL comparison moves to SOL's year
    // The line is now one sentence of the slide's source text, so match it as a substring of that text.
    const lines = screen.getAllByText(/SOL\/USD daily prices from CoinGecko/).map((el) => el.textContent ?? "");
    // The compact SOL section no longer repeats it, so it is said once, inside the slide's source line.
    expect(lines.length).toBe(1);
    expect(lines[0]).toContain(SOL_PROVENANCE_LINE);
  });

  it("never renders a tips stat, whether tips are 0 or positive (D-018 rule 2; the fees slide was cut by D-023)", () => {
    renderAt("totals", { fees: { usd: 84, sol: 0.42, failedCount: 12, tipsUsd: 0 } });
    expect(screen.queryByText(/tips/i)).toBeNull();
    cleanup();
    renderAt("totals", { fees: { usd: 84, sol: 0.42, failedCount: 12, tipsUsd: 75 } });
    expect(screen.queryByText(/tips/i)).toBeNull();
    // The fees line that does exist on this slide is still there, so the absence is not an empty render.
    expect(screen.getByText("Failed, fee paid").nextElementSibling?.textContent).toBe("12");
  });

  it("totals rows show a bare figure, the unit lives only in the label", () => {
    renderAt("totals");
    expect(screen.queryByText(/active days?$/i, { selector: ".kit-receipt-rows li span:last-child" })).toBeNull();
    expect(screen.queryByText(/traded$/, { selector: ".kit-receipt-rows li span:last-child" })).toBeNull();
    expect(screen.getByText("Tokens").nextElementSibling?.textContent).toMatch(/^[\d,]+$/);
  });

  it("trades slide has no hidden lead sentence that repeats the figures", () => {
    renderAt("trades");
    const hidden = document.querySelectorAll("p.sr-only");
    for (const p of Array.from(hidden)) expect(p.textContent).not.toMatch(/Your best trade made|Your toughest/);
  });

  it("what-if SOL block names its windows in the row labels", () => {
    renderAt("what-if", { counterfactuals: [] });
    expect(screen.getByText(SOL_COMPARISON_LABEL)).toBeTruthy();
    expect(screen.getByText("If you had kept the SOL instead", { selector: "dt" })).toBeTruthy();
  });

  it("percentile rows never read 'Top N%' for a rank above the threshold", () => {
    renderAt("percentile");
    const texts = screen.getAllByText(/^(Top \d+%|Ahead of (under )?\d+%)$/).map((el) => el.textContent ?? "");
    for (const t of texts) {
      const m = /^Top (\d+)%$/.exec(t);
      if (m) expect(Number(m[1])).toBeLessThanOrEqual(25);
    }
  });
});
