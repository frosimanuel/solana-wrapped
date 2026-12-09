// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { TradesSlide, tradeSentence } from "@/components/slides/TradesSlide";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type TradeHalf, type TradesSlide as View } from "@/lib/slides/view-model";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

function viewOf(json: unknown): View {
  const report = reportSchema.parse(json);
  const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "trades");
  if (!slide || slide.key !== "trades") throw new Error("trades missing");
  return slide;
}
const BOTH = viewOf(mihaoJson);
const LOSS_ONLY = viewOf(fkeyJson);

function mount(view: View, settled = false) {
  return render(
    <SettleProvider settled={settled}>
      <TradesSlide view={view} />
    </SettleProvider>,
  );
}
function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}
function panel(c: HTMLElement, which: "best" | "toughest"): HTMLElement {
  const el = c.querySelector<HTMLElement>(`[data-panel="${which}"]`);
  if (el === null) throw new Error(`no ${which} panel`);
  return el;
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TradesSlide v3 (direction section 8, screen 3)", () => {
  it("setup: the setup line shows, the hero is hidden and the burst has not grown", () => {
    const { container } = mount(BOTH);
    const setup = container.querySelector<HTMLElement>("[data-part='setup']");
    expect(setup?.textContent).toBe(BOTH.setup);
    expect(setup?.style.opacity).toBe("1");
    const heroes = container.querySelectorAll<HTMLElement>(".type-hero");
    for (const h of Array.from(heroes)) expect(h.style.opacity).toBe("0");
    expect(container.querySelector<HTMLElement>("[data-part='burst']")?.style.transform).toBe("scale(0)");
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("best");
  });

  it("beat: the burst raster grows behind the hero slot (aria-hidden, kit image with its point count)", () => {
    const { container } = mount(BOTH);
    advance(1000);
    const burst = container.querySelector<HTMLElement>("[data-part='burst']");
    expect(burst?.style.transform).toBe("scale(1)");
    const img = burst?.querySelector('img[src^="/art/kit/"]');
    expect(img?.getAttribute("aria-hidden")).toBe("true");
    expect(img?.getAttribute("data-points")).not.toBeNull();
  });

  it("reveal: the best trade lands first, as the multiple, with its token card and one sentence", () => {
    const { container } = mount(BOTH);
    advance(2000);
    const best = panel(container, "best");
    expect(best.getAttribute("aria-hidden")).toBeNull();
    expect(panel(container, "toughest").getAttribute("aria-hidden")).toBe("true");
    expect(best.querySelector<HTMLElement>(".type-hero")?.textContent).not.toBe("-$1,752");
    expect(best.querySelector<HTMLElement>(".type-hero")?.style.opacity).toBe("1");
    expect(best.textContent).toContain("MIHAO");
    expect(best.textContent).toContain("Profit on this trade: $5,666.");
  });

  // Layout lane (2026-12-09): the old order (best out, then toughest in, then the best row) left every element at opacity 0
  // for about 400 ms, a blank screen 4.2 to 4.7 s after arrival. The phases now cross over: the best row fades in as the
  // best panel leaves, and the toughest enters before that exit has ended. Something is on screen at every instant.
  it("slides through on a clock and the phases cross over, so the screen is never empty", () => {
    const { container } = mount(BOTH);
    advance(3500);
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("best");
    expect(container.querySelector<HTMLElement>("[data-part='best-row']")?.getAttribute("aria-hidden")).toBe("true");
    // The best starts to leave: from that same step the best row is on its way in.
    advance(1000);
    expect(panel(container, "best").getAttribute("aria-hidden")).toBe("true");
    const row = container.querySelector<HTMLElement>("[data-part='best-row']");
    expect(row?.getAttribute("aria-hidden")).toBeNull();
    expect(row?.style.opacity).toBe("1");
    // The toughest enters while the best's 300 ms exit still runs.
    advance(200);
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("toughest");
    expect(panel(container, "toughest").getAttribute("aria-hidden")).toBeNull();
    expect(panel(container, "toughest").style.opacity).toBe("1");
    expect(panel(container, "toughest").style.transitionDelay).toBe("0ms");
    expect(panel(container, "toughest").querySelector<HTMLElement>(".type-hero")?.textContent).toBe("-$1,752");
  });

  it("a hold freezes the slide-through (B3 gate note): paused screens do not step, and resume where they stopped", () => {
    const view = (paused: boolean) => (
      <SettleProvider paused={paused}>
        <TradesSlide view={BOTH} />
      </SettleProvider>
    );
    const { container, rerender } = render(view(false));
    advance(3500);
    advance(600);
    rerender(view(true));
    advance(5000);
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("best");
    expect(panel(container, "best").getAttribute("aria-hidden")).toBeNull();
    rerender(view(false));
    advance(700);
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("toughest");
  });

  it("draws the trades hero art and the medal overlay as aria-hidden ArtLayers", () => {
    const { container } = mount(BOTH, true);
    expect(container.querySelector('img[data-art="trades.hero"]')?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector('img[data-art="trades.overlay-1"]')?.getAttribute("aria-hidden")).toBe("true");
  });

  // R4a: the best multiple used to count up from 0.0x ("0.9x" next to "Profit $19"); a multiple now lands whole.
  it("the best multiple lands whole, never below its final value; the toughest arrives final", () => {
    const { container } = mount(BOTH);
    advance(1900);
    const best = panel(container, "best").querySelector<HTMLElement>(".type-hero");
    expect(best?.textContent).toBe("14x");
    expect(panel(container, "toughest").querySelector<HTMLElement>(".type-hero")?.textContent).toBe("-$1,752");
  });

  it("settled frame (tap or reduced motion): no transitions, toughest hero shown, the best stays as a one-line row", () => {
    const { container } = mount(BOTH, true);
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("toughest");
    expect(panel(container, "toughest").style.transitionProperty).toBe("none");
    expect(panel(container, "toughest").querySelector<HTMLElement>(".type-hero")?.textContent).toBe("-$1,752");
    const row = container.querySelector<HTMLElement>("[data-part='best-row']");
    expect(row?.getAttribute("aria-hidden")).toBeNull();
    expect(row?.textContent).toContain("MIHAO");
    expect(row?.textContent).toContain("14x");
    expect(container.querySelector<HTMLElement>("[data-part='setup']")?.style.opacity).toBe("0");
  });

  it("loss only (thin): one panel, one reveal, no slide-through and no best row", () => {
    const { container } = mount(LOSS_ONLY);
    advance(5000);
    expect(container.querySelector("[data-stage]")?.getAttribute("data-stage")).toBe("single");
    expect(container.querySelector("[data-panel='best']")).toBeNull();
    expect(container.querySelector("[data-part='best-row']")).toBeNull();
    const only = panel(container, "toughest");
    expect(only.getAttribute("aria-hidden")).toBeNull();
    expect(only.querySelector<HTMLElement>(".type-hero")?.textContent).toBe("-$59");
    expect(container.querySelector("[data-part='setup']")?.textContent).toBe("One trade stood out.");
  });

  it("says 'on paper' when the trade is not realized, and never when it is", () => {
    const realized = BOTH.data?.win as TradeHalf;
    expect(tradeSentence(realized)).not.toContain("on paper");
    const open: TradeHalf = { ...realized, realized: false, detail: "14x, bought November 2, still holding" };
    expect(tradeSentence(open)).toBe("Profit on this trade: $5,666 on paper. Bought November 2, still holding.");
    expect(tradeSentence(realized)).toBe("Profit on this trade: $5,666. Bought November 2, sold November 11, held 9 days.");
  });

  it("keeps the screen container transparent and the burst inside a clipping wrapper (bleeds off the frame edges)", () => {
    const { container } = mount(BOTH);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).not.toMatch(/\bbg-/);
    expect(root.className).toContain("overflow-clip");
  });

  it("uses only field variables: no hex literals, no old HeroNumber, no old type utilities in the source", () => {
    const src = [
      readFileSync("components/slides/TradesSlide.tsx", "utf8"),
      readFileSync("components/slides/TokenChip.tsx", "utf8"),
    ].join("\n");
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toContain("HeroNumber");
    expect(src).not.toContain("SlideFrame");
    expect(src).not.toMatch(/Spotify/i);
  });

  it("is ink-only text: no accent color on text", () => {
    const { container } = mount(BOTH, true);
    expect(container.innerHTML).not.toMatch(/text-\[var\(--accent/);
  });
});
