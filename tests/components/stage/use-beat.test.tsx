// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { useBeat } from "@/components/stage/use-beat";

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
    act(() => void vi.advanceTimersByTime(950));
    expect(phase()).toBe("beat");
    act(() => void vi.advanceTimersByTime(900));
    expect(phase()).toBe("reveal");
    act(() => void vi.advanceTimersByTime(1600));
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
    act(() => void vi.advanceTimersByTime(950));
    act(() => void vi.advanceTimersByTime(900));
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
    act(() => void vi.advanceTimersByTime(950));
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
});
