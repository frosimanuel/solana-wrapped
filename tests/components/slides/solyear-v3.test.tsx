// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SolYearSlide } from "@/components/slides/SolYearSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { SOL_CARD, SOL_POINTS, solYearView } from "./n3-views";

interface Ctx {
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  [k: string]: unknown;
}
let ctx: Ctx;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
  ctx = { moveTo: vi.fn(), lineTo: vi.fn(), beginPath: vi.fn(), stroke: vi.fn(), fill: vi.fn(), arc: vi.fn(), clearRect: vi.fn(), setTransform: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ctx as never);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function settledRender(view = solYearView()): ReturnType<typeof render> {
  return render(
    <SettleProvider settled>
      <SolYearSlide view={view} />
    </SettleProvider>,
  );
}

describe("SolYearSlide v3", () => {
  it("settled: the canvas line has one vertex per view point (a moveTo plus the rest as lineTo)", () => {
    const { container } = settledRender();
    const canvas = container.querySelector("canvas")!;
    expect(canvas.getAttribute("data-points")).toBe(String(SOL_POINTS.length));
    expect(ctx.moveTo).toHaveBeenCalledTimes(1);
    expect(ctx.lineTo).toHaveBeenCalledTimes(SOL_POINTS.length - 1);
  });

  it("sizes the canvas backing store for devicePixelRatio", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const { container } = settledRender();
    const canvas = container.querySelector("canvas")!;
    expect(canvas.width).toBe(2 * 327);
    vi.unstubAllGlobals();
  });

  it("shows the view's hero (no restating change line) and the canvas label that says it is SOL's price (the footer does not repeat it)", () => {
    const view = solYearView();
    const { container } = settledRender(view);
    expect(container.querySelector(".type-hero")!.textContent).toBe(view.hero!.text);
    // R3-05: the hero says the move, so the "SOL fell N%" line is gone.
    expect(container.textContent).not.toContain(view.data!.changeLine);
    expect(container.textContent).not.toContain("This is SOL's price, not your chart.");
    expect(container.querySelector("canvas")!.getAttribute("aria-label")).toBe(view.data!.honestyLine);
  });

  it("the comparison half shows only when the view carries it", () => {
    expect(settledRender(solYearView(null)).container.querySelector("[data-testid=solyear-comparison]")).toBeNull();
    cleanup();
    const { container } = settledRender(solYearView(SOL_CARD));
    const cmp = container.querySelector("[data-testid=solyear-comparison]")!;
    expect(cmp.textContent).toContain(SOL_CARD.yours);
    expect(cmp.textContent).toContain(SOL_CARD.ifSol);
  });

  it("draws the line in during the beat, not before", () => {
    render(
      <SettleProvider>
        <SolYearSlide view={solYearView()} />
      </SettleProvider>,
    );
    expect(ctx.lineTo).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.beat + 50));
    act(() => void vi.advanceTimersByTime(1200));
    expect(ctx.lineTo).toHaveBeenCalled();
  });

  it("uses no SVG and no green or teal", () => {
    const { container } = settledRender(solYearView(SOL_CARD));
    expect(container.querySelector("svg")).toBeNull();
    expect(container.innerHTML).not.toMatch(/green|lime|teal/i);
  });

  it("renders nothing for a null view", () => {
    const { container } = settledRender({ ...solYearView(), data: null });
    expect(container.textContent).toBe("");
  });
});
