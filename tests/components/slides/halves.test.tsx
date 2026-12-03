// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Halves } from "@/components/slides/Halves";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS } from "@/lib/motion/beats";

const b = BEATS.whatIf;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function panels(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>("[data-halves-panel]"));
}

describe("Halves", () => {
  it("covers a figure that is already final in the DOM, panels shut", () => {
    const { container } = render(<Halves><p>$5.7K</p></Halves>);
    expect(container.textContent).toBe("$5.7K");
    const [left, right] = panels(container);
    expect(left!.style.transform).toBe("translateX(0%)");
    expect(right!.style.transform).toBe("translateX(0%)");
  });

  it("holds shut until halvesOpenStartMs, then slides the panels out one to each side", () => {
    const { container } = render(<Halves><p>x</p></Halves>);
    act(() => void vi.advanceTimersByTime(b.halvesOpenStartMs - 1));
    expect(panels(container)[0]!.style.transform).toBe("translateX(0%)");
    act(() => void vi.advanceTimersByTime(1));
    const [left, right] = panels(container);
    expect(left!.style.transform).toBe("translateX(-100%)");
    expect(right!.style.transform).toBe("translateX(100%)");
    expect(left!.style.transition).toContain(`${b.halvesMs}ms`);
  });

  it("removes the panels once they have left, and never touches the figure", () => {
    const { container } = render(<Halves><p>$5.7K</p></Halves>);
    act(() => void vi.advanceTimersByTime(b.halvesOpenStartMs + b.halvesMs));
    expect(panels(container)).toHaveLength(0);
    expect(container.textContent).toBe("$5.7K");
  });

  it("animates only transform and opacity", () => {
    const { container } = render(<Halves><p>x</p></Halves>);
    const css = [...panels(container), container.querySelector<HTMLElement>("[data-halves-seam]")!].map((e) => e.style.transition).join(" ");
    expect(css).toMatch(/transform/);
    expect(css).toMatch(/opacity/);
    expect(css).not.toMatch(/width|height|left|margin|clip/);
  });

  it("settled: no panels at all", () => {
    const { container } = render(
      <SettleProvider settled>
        <Halves><p>x</p></Halves>
      </SettleProvider>,
    );
    expect(panels(container)).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a settle tap mid-hold opens it at once", () => {
    const view = (signal: number): React.JSX.Element => (
      <SettleProvider signal={signal}>
        <Halves><p>x</p></Halves>
      </SettleProvider>
    );
    const { container, rerender } = render(view(0));
    act(() => void vi.advanceTimersByTime(300));
    expect(panels(container)).toHaveLength(2);
    rerender(view(1));
    expect(panels(container)).toHaveLength(0);
  });

  it("a settle tap from an earlier slide (signal already above 0 at mount) does not skip this one", () => {
    const { container } = render(
      <SettleProvider signal={3}>
        <Halves><p>x</p></Halves>
      </SettleProvider>,
    );
    expect(panels(container)).toHaveLength(2);
    act(() => void vi.advanceTimersByTime(b.halvesOpenStartMs));
    expect(panels(container)[0]!.style.transform).toBe("translateX(-100%)");
  });

  it("reduced motion: no panels", () => {
    const { container } = render(<Halves reducedMotion><p>x</p></Halves>);
    expect(panels(container)).toHaveLength(0);
  });

  it("not active (wipe in): the clock waits for T0, so the opening lines up with the staged entrances (lane F7)", () => {
    function Harness({ active }: { readonly active: boolean }): React.JSX.Element {
      return (
        <SettleProvider active={active}>
          <Halves><p>x</p></Halves>
        </SettleProvider>
      );
    }
    const { container, rerender } = render(<Harness active={false} />);
    expect(panels(container)).toHaveLength(2);
    act(() => void vi.advanceTimersByTime(b.halvesOpenStartMs + 400));
    expect(panels(container)[0]!.style.transform).toBe("translateX(0%)");
    rerender(<Harness active />);
    act(() => void vi.advanceTimersByTime(b.halvesOpenStartMs - 1));
    expect(panels(container)[0]!.style.transform).toBe("translateX(0%)");
    act(() => void vi.advanceTimersByTime(1));
    expect(panels(container)[0]!.style.transform).toBe("translateX(-100%)");
  });
});
