// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { SETTLE_GRACE_MS, useBeat } from "@/components/stage/use-beat";
import { PHASE_START_MS } from "@/lib/motion/phases";

function Probe(): React.JSX.Element {
  const { phase, requestSettle } = useBeat();
  return (
    <button type="button" data-testid="p" onClick={requestSettle}>
      {phase}
    </button>
  );
}
const phase = (): string => screen.getByTestId("p").textContent ?? "";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// Clauses: section 6 (phases from T0), section 7 (pause stops the clock), D-040 (settled override), reduced motion.
describe("useBeat", () => {
  it("walks setup, beat, reveal, settled from T0", () => {
    render(
      <SettleProvider settled={false} active signal={0}>
        <Probe />
      </SettleProvider>,
    );
    expect(phase()).toBe("setup");
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.beat + 50));
    expect(phase()).toBe("beat");
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.reveal - PHASE_START_MS.beat));
    expect(phase()).toBe("reveal");
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.settled - PHASE_START_MS.reveal));
    expect(phase()).toBe("settled");
  });
  it("does not start before the screen is active", () => {
    render(
      <SettleProvider settled={false} active={false} signal={0}>
        <Probe />
      </SettleProvider>,
    );
    act(() => void vi.advanceTimersByTime(5000));
    expect(phase()).toBe("setup");
  });
  it("restarts from setup when the screen leaves and comes back (no stale phase on re-entry)", () => {
    const view = render(
      <SettleProvider settled={false} active signal={0}>
        <Probe />
      </SettleProvider>,
    );
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.beat + 50));
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.reveal - PHASE_START_MS.beat));
    expect(phase()).toBe("reveal");
    view.rerender(
      <SettleProvider settled={false} active={false} signal={0}>
        <Probe />
      </SettleProvider>,
    );
    expect(phase()).toBe("setup");
    view.rerender(
      <SettleProvider settled={false} active signal={0}>
        <Probe />
      </SettleProvider>,
    );
    expect(phase()).toBe("setup");
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.beat + 50));
    expect(phase()).toBe("beat");
  });
  it("stops the clock while paused", () => {
    render(
      <SettleProvider settled={false} active paused signal={0}>
        <Probe />
      </SettleProvider>,
    );
    act(() => void vi.advanceTimersByTime(5000));
    expect(phase()).toBe("setup");
  });
  it("is settled when the shell says so (reduced motion, seen screen, tap)", () => {
    render(
      <SettleProvider settled active signal={0}>
        <Probe />
      </SettleProvider>,
    );
    expect(phase()).toBe("settled");
  });
  it("requestSettle calls the shell's settle", () => {
    const onSettle = vi.fn();
    render(
      <SettleProvider settled={false} active signal={0} onSettle={onSettle}>
        <Probe />
      </SettleProvider>,
    );
    act(() => screen.getByTestId("p").click());
    expect(onSettle).toHaveBeenCalledTimes(1);
  });
  // R2 review (Dec 9): a screen that played to its end still needed a tap to settle, so the first tap did nothing.
  it("tells the shell it is settled once the clock ends and every animation has finished", () => {
    const onSettle = vi.fn();
    render(
      <SettleProvider settled={false} active signal={0} onSettle={onSettle}>
        <Probe />
      </SettleProvider>,
    );
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.settled));
    expect(onSettle).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(SETTLE_GRACE_MS));
    expect(onSettle).toHaveBeenCalled();
  });
  // Prod check (Dec 14): the quiz answered itself about 2.5 s in, before anyone could guess. A screen that waits for
  // input opts out of the auto settle; a tap or a pick still settles it.
  it("with autoSettle false the clock still ends but the shell is never told by itself", () => {
    const onSettle = vi.fn();
    function Waiting(): React.JSX.Element {
      const { phase, requestSettle } = useBeat({ autoSettle: false });
      return (
        <button type="button" data-testid="p" onClick={requestSettle}>
          {phase}
        </button>
      );
    }
    render(
      <SettleProvider settled={false} active signal={0} onSettle={onSettle}>
        <Waiting />
      </SettleProvider>,
    );
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.settled));
    expect(phase()).toBe("settled");
    act(() => void vi.advanceTimersByTime(SETTLE_GRACE_MS + 5000));
    expect(onSettle).not.toHaveBeenCalled();
    act(() => screen.getByTestId("p").click());
    expect(onSettle).toHaveBeenCalledTimes(1);
  });
  it("does not settle the shell early while paused", () => {
    const onSettle = vi.fn();
    render(
      <SettleProvider settled={false} active paused signal={0} onSettle={onSettle}>
        <Probe />
      </SettleProvider>,
    );
    act(() => void vi.advanceTimersByTime(PHASE_START_MS.settled + SETTLE_GRACE_MS + 1000));
    expect(onSettle).not.toHaveBeenCalled();
  });
});
