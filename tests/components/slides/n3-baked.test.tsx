// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import holderJson from "@/fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json";
import graveJson from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import { PersonaSlide } from "@/components/slides/PersonaSlide";
import { SolYearSlide } from "@/components/slides/SolYearSlide";
import { TickerSlide } from "@/components/slides/TickerSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function slideOf<K extends SlideView["key"]>(json: unknown, key: K): Extract<SlideView, { key: K }> {
  const report = reportSchema.parse(json);
  const slide = toSlideViewModel(report, report.extras!).slides.find((s) => s.key === key);
  if (!slide) throw new Error(`${key} missing`);
  return slide as Extract<SlideView, { key: K }>;
}

function settled(node: React.ReactNode): HTMLElement {
  return render(<SettleProvider settled>{node}</SettleProvider>).container;
}

const WALLETS = [
  ["5FZf", mihaoJson],
  ["HfzG", holderJson],
  ["28K7", graveJson],
] as const;

describe("N3 screens on baked reports", () => {
  for (const [name, json] of WALLETS) {
    it(`persona (${name}): title and why are the view's, nothing drawn but the persona's own clip (no burst, no svg)`, () => {
      const view = slideOf(json, "persona");
      const c = settled(<PersonaSlide view={view} />);
      expect(c.querySelector(".type-display-word")!.textContent).toBe(view.data!.archetype.title);
      expect(c.textContent).toContain(view.data!.why);
      // The one decorative element allowed is the archetype's generated clip band (motion-objects.md), when it ships.
      const band = c.querySelector("[data-clip]");
      if (band !== null) expect(band.getAttribute("data-clip")).toBe(`persona-${view.data!.archetype.id}`);
      band?.remove();
      expect(c.querySelector("[data-kit], .kit-burst, svg, img")).toBeNull();
      expect(c.querySelector("[aria-hidden=true]:not(canvas)")).toBeNull();
    });
  }

  for (const [name, json] of WALLETS.slice(0, 2)) {
    it(`solyear (${name}): SOL's "not your chart" honesty is said once in what is seen (the sr-only reading is not a second line)`, () => {
      const view = slideOf(json, "solyear");
      const c = settled(<SolYearSlide view={view} />);
      const seen = c.cloneNode(true) as HTMLElement;
      seen.querySelectorAll(".sr-only").forEach((n) => n.remove());
      const said = seen.textContent!.match(/not your chart/gi) ?? [];
      expect(said.length).toBe(1);
      expect(c.querySelector("canvas")!.getAttribute("data-points")).toBe(String(view.data!.points.length));
    });

    // R1-07: the small print shows only facts no earlier screen showed; on 5FZf and 28K7 under two remain, so no ticker.
    const hasTicker = name === "HfzG";
    it.runIf(!hasTicker)(`ticker (${name}): skipped, under two facts no earlier screen showed`, () => {
      const report = reportSchema.parse(json);
      expect(toSlideViewModel(report, report.extras!).slides.some((s) => s.key === "ticker")).toBe(false);
    });
    it.runIf(hasTicker)(`ticker (${name}): two to five of the view's facts`, () => {
      const view = slideOf(json, "ticker");
      const c = settled(<TickerSlide view={view} />);
      const n = c.querySelectorAll("li").length;
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
      expect(c.querySelector(".type-hero")).toBeNull();
    });
  }
});
