// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Halves, PANEL_GLASS } from "@/components/slides/Halves";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS } from "@/lib/motion/beats";
import { PHASE_START_MS } from "@/lib/motion/phases";

const b = BEATS.whatIf;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function panels(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>("[data-halves-panel]"));
}
function advance(ms: number): void {
  act(() => void vi.advanceTimersByTime(ms));
}

// Direction section 8, screen 5: the halves cover the slot at the beat (900 ms) and open at the reveal (1,800 ms).
describe("Halves (phase driven, direction section 8 screen 5)", () => {
  it("covers a figure that is already final in the DOM; the panels wait invisible through setup", () => {
    const { container } = render(<Halves><p>12x</p></Halves>);
    expect(container.textContent).toBe("12x");
    expect(container.querySelector("[data-halves]")?.getAttribute("data-halves")).toBe("waiting");
    expect(panels(container)[0]!.style.opacity).toBe("0");
  });

  it("shuts at the beat with a seam, using the accent and the field variables, not literals", () => {
    const { container } = render(<Halves><p>x</p></Halves>);
    advance(PHASE_START_MS.beat);
    const [left, right] = panels(container);
    expect(container.querySelector("[data-halves]")?.getAttribute("data-halves")).toBe("closed");
    expect(left!.style.opacity).toBe("1");
    expect(left!.style.transform).toBe("translateX(0%)");
    expect(right!.style.transform).toBe("translateX(0%)");
    // R2-17: frosted glass over the figure (accent tint plus a backdrop blur), never a flat opaque slab.
    // (jsdom drops color-mix and backdrop-filter, so the style object itself is checked.)
    expect(String(PANEL_GLASS.background)).toContain("var(--accent)");
    expect(String(PANEL_GLASS.background)).toContain("transparent");
    expect(String(PANEL_GLASS.backdropFilter)).toContain("blur(");
    expect(String(PANEL_GLASS.WebkitBackdropFilter)).toContain("blur(");
    expect(JSON.stringify(PANEL_GLASS)).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(container.querySelector<HTMLElement>("[data-halves-seam]")!.style.background).toBe("var(--field)");
  });

  it("opens at the reveal, one panel to each side, then removes the panels and never touches the figure", () => {
    const { container } = render(<Halves><p>$5.7K</p></Halves>);
    advance(PHASE_START_MS.reveal - 1);
    expect(panels(container)[0]!.style.transform).toBe("translateX(0%)");
    advance(1);
    const [left, right] = panels(container);
    expect(left!.style.transform).toBe("translateX(-100%)");
    expect(right!.style.transform).toBe("translateX(100%)");
    expect(left!.style.transition).toContain(`${b.halvesMs}ms`);
    advance(b.halvesMs);
    expect(panels(container)).toHaveLength(0);
    expect(container.textContent).toBe("$5.7K");
  });

  it("animates only transform and opacity", () => {
    const { container } = render(<Halves><p>x</p></Halves>);
    advance(PHASE_START_MS.beat);
    const css = [...panels(container), container.querySelector<HTMLElement>("[data-halves-seam]")!].map((e) => e.style.transition).join(" ");
    expect(css).toMatch(/transform/);
    expect(css).toMatch(/opacity/);
    expect(css).not.toMatch(/width|height|left|margin|clip/);
  });

  it("settled (tap, seen screen, reduced motion): no panels and no timers", () => {
    const { container } = render(
      <SettleProvider settled>
        <Halves><p>x</p></Halves>
      </SettleProvider>,
    );
    expect(panels(container)).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a tap mid-hold (settled turns true) removes the panels at once", () => {
    const view = (settled: boolean): React.JSX.Element => (
      <SettleProvider settled={settled}>
        <Halves><p>x</p></Halves>
      </SettleProvider>
    );
    const { container, rerender } = render(view(false));
    advance(PHASE_START_MS.beat + 100);
    expect(panels(container)).toHaveLength(2);
    rerender(view(true));
    expect(panels(container)).toHaveLength(0);
  });

  it("not active (wipe in): the clock waits for T0, then runs the same beats", () => {
    function Harness({ active }: { readonly active: boolean }): React.JSX.Element {
      return (
        <SettleProvider active={active}>
          <Halves><p>x</p></Halves>
        </SettleProvider>
      );
    }
    const { container, rerender } = render(<Harness active={false} />);
    advance(PHASE_START_MS.reveal + 400);
    expect(panels(container)).toHaveLength(0);
    rerender(<Harness active />);
    advance(PHASE_START_MS.beat);
    expect(panels(container)[0]!.style.transform).toBe("translateX(0%)");
    advance(PHASE_START_MS.reveal - PHASE_START_MS.beat);
    expect(panels(container)[0]!.style.transform).toBe("translateX(-100%)");
  });

  it("paused: the removal timer does not run until the hold ends", () => {
    const view = (paused: boolean): React.JSX.Element => (
      <SettleProvider paused={paused}>
        <Halves><p>x</p></Halves>
      </SettleProvider>
    );
    const { container, rerender } = render(view(false));
    advance(PHASE_START_MS.reveal);
    rerender(view(true));
    advance(b.halvesMs * 2);
    expect(panels(container)).toHaveLength(2);
    rerender(view(false));
    advance(b.halvesMs);
    expect(panels(container)).toHaveLength(0);
  });
});
