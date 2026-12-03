// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS, SHARED } from "@/lib/motion/beats";
import { useFocusCycle } from "@/lib/motion/use-focus-cycle";

const START = 3000;

function Probe({ count = 4, reducedMotion = false }: { readonly count?: number; readonly reducedMotion?: boolean }): React.JSX.Element {
  const focused = useFocusCycle({ count, startMs: START, reducedMotion });
  return <p data-testid="focus">{String(focused)}</p>;
}

function read(container: HTMLElement): string {
  return container.querySelector("[data-testid=focus]")?.textContent ?? "";
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useFocusCycle", () => {
  it("every row stays at full opacity (null) until the start, then row 0 takes focus", () => {
    const { container } = render(<Probe />);
    act(() => void vi.advanceTimersByTime(START - 1));
    expect(read(container)).toBe("null");
    act(() => void vi.advanceTimersByTime(1));
    expect(read(container)).toBe("0");
  });

  it("steps down one row every focusStepMs and wraps", () => {
    const { container } = render(<Probe count={3} />);
    act(() => void vi.advanceTimersByTime(START));
    expect(read(container)).toBe("0");
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs - 1));
    expect(read(container)).toBe("0");
    act(() => void vi.advanceTimersByTime(1));
    expect(read(container)).toBe("1");
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs));
    expect(read(container)).toBe("2");
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs));
    expect(read(container)).toBe("0");
  });

  it("a settle tap from an earlier slide (signal already above 0 at mount) does not stop this cycle; a new tap does", () => {
    const view = (signal: number): React.JSX.Element => (
      <SettleProvider signal={signal}>
        <Probe />
      </SettleProvider>
    );
    const { container, rerender } = render(view(3));
    act(() => void vi.advanceTimersByTime(START));
    expect(read(container)).toBe("0");
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs));
    expect(read(container)).toBe("1");
    rerender(view(4));
    expect(read(container)).toBe("null");
  });

  it("a settle tap puts every row back at full opacity and stops the cycle for good", () => {
    const view = (signal: number): React.JSX.Element => (
      <SettleProvider signal={signal}>
        <Probe />
      </SettleProvider>
    );
    const { container, rerender } = render(view(0));
    act(() => void vi.advanceTimersByTime(START + SHARED.focusStepMs));
    expect(read(container)).toBe("1");
    rerender(view(1));
    expect(read(container)).toBe("null");
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs * 5));
    expect(read(container)).toBe("null");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a settled screen never starts and holds no timer", () => {
    const { container } = render(
      <SettleProvider settled>
        <Probe />
      </SettleProvider>,
    );
    expect(vi.getTimerCount()).toBe(0);
    act(() => void vi.advanceTimersByTime(START * 3));
    expect(read(container)).toBe("null");
  });

  it("a screen that is not active runs no timers until it is", () => {
    const view = (active: boolean): React.JSX.Element => (
      <SettleProvider active={active}>
        <Probe />
      </SettleProvider>
    );
    const { container, rerender } = render(view(false));
    expect(vi.getTimerCount()).toBe(0);
    rerender(view(true));
    act(() => void vi.advanceTimersByTime(START));
    expect(read(container)).toBe("0");
  });

  it("reduced motion does not cycle", () => {
    const { container } = render(<Probe reducedMotion />);
    expect(vi.getTimerCount()).toBe(0);
    act(() => void vi.advanceTimersByTime(START * 2));
    expect(read(container)).toBe("null");
  });

  it("a list of one has nothing to cycle", () => {
    const { container } = render(<Probe count={1} />);
    act(() => void vi.advanceTimersByTime(START * 2));
    expect(read(container)).toBe("null");
  });

  it("holds still while the Method drawer (an open dialog) is on screen", () => {
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("data-state", "open");
    const { container } = render(<Probe count={3} />);
    act(() => void vi.advanceTimersByTime(START));
    expect(read(container)).toBe("0");
    document.body.appendChild(dialog);
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs * 2));
    expect(read(container)).toBe("0");
    dialog.remove();
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs));
    expect(read(container)).toBe("1");
  });

  it("pauses while the tab is hidden and resumes when it shows", () => {
    const { container } = render(<Probe count={3} />);
    act(() => void vi.advanceTimersByTime(START));
    expect(read(container)).toBe("0");
    const state = vi.spyOn(document, "visibilityState", "get");
    state.mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs * 3));
    expect(read(container)).toBe("0");
    state.mockReturnValue("visible");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    act(() => void vi.advanceTimersByTime(SHARED.focusStepMs));
    expect(read(container)).toBe("1");
    state.mockRestore();
  });

  it("the slide's start time is the last row plus focusAfterLastMs from beats.ts", () => {
    const g = BEATS.graveyard;
    expect(g.focusAfterLastMs).toBe(SHARED.focusStartAfterLastMs);
  });
});
