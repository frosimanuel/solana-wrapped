// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { formatCount, formatMoney } from "@/lib/content/format";
import { COUNT_DURATION_MS, COUNT_HOLD_MS } from "@/lib/motion/count-curve";
import { useCountTo, type CountDriver } from "@/lib/motion/use-count-to";

afterEach(cleanup);

interface FakeDriver extends CountDriver {
  advance(ms: number): void;
  pending(): number;
}

function fakeDriver(): FakeDriver {
  let time = 0;
  let next = 1;
  const callbacks = new Map<number, (t: number) => void>();
  return {
    now: () => time,
    raf: (cb) => {
      const id = next;
      next += 1;
      callbacks.set(id, cb);
      return id;
    },
    caf: (h) => {
      callbacks.delete(h);
    },
    advance: (ms) => {
      time += ms;
      const due = [...callbacks.entries()];
      callbacks.clear();
      for (const [, cb] of due) cb(time);
    },
    pending: () => callbacks.size,
  };
}

function signedMoney(value: number): string {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${formatMoney(value)}`;
}

describe("useCountTo", () => {
  it("idle: text is already the final string and phase is idle", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: 5245, format: signedMoney, active: false, driver, reducedMotion: false }));
    expect(result.current.phase).toBe("idle");
    expect(result.current.text).toBe(signedMoney(5245));
    expect(driver.pending()).toBe(0);
  });

  it("active starts from zero with sign and unit on the first frame, holds 240 ms, then counts", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: -123_400, format: signedMoney, active: true, driver, reducedMotion: false }));
    expect(result.current.phase).toBe("counting");
    expect(result.current.text).toBe("-$0.0K");
    act(() => driver.advance(COUNT_HOLD_MS));
    expect(result.current.text).toBe("-$0.0K");
    act(() => driver.advance(400));
    expect(result.current.text).not.toBe("-$0.0K");
    expect(result.current.text.startsWith("-$")).toBe(true);
    expect(result.current.phase).toBe("counting");
  });

  it("whole dollars start at the same unit and step by 1", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: 842, format: signedMoney, active: true, driver, reducedMotion: false }));
    expect(result.current.text).toBe("+$0");
    act(() => driver.advance(240 + 600));
    expect(result.current.text).toMatch(/^\+\$\d{1,3}$/);
    act(() => driver.advance(COUNT_DURATION_MS));
    expect(result.current.text).toBe("+$842");
  });

  it("lands on the formatter's string at 1760 ms and settles", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: 123_400, format: formatMoney, active: true, driver, reducedMotion: false }));
    act(() => driver.advance(COUNT_DURATION_MS - 16));
    expect(result.current.phase).toBe("counting");
    expect(result.current.text).not.toBe("$123.4K");
    act(() => driver.advance(16));
    expect(result.current.text).toBe("$123.4K");
    expect(result.current.phase).toBe("settled");
    expect(driver.pending()).toBe(0);
  });

  it("never shows a value above the target and never goes backwards", () => {
    const driver = fakeDriver();
    const seen: number[] = [];
    const { result } = renderHook(() => useCountTo({ target: 640, format: formatCount, active: true, driver, reducedMotion: false }));
    for (let i = 0; i < 130; i += 1) {
      act(() => driver.advance(16));
      seen.push(Number(result.current.text.replaceAll(",", "")));
    }
    for (let i = 1; i < seen.length; i += 1) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1] ?? 0);
    expect(Math.max(...seen)).toBe(640);
  });

  it("settle() jumps to the final string at once and stops the loop", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: 5245, format: signedMoney, active: true, driver, reducedMotion: false }));
    act(() => driver.advance(500));
    expect(result.current.text).not.toBe(signedMoney(5245));
    act(() => result.current.settle());
    expect(result.current.text).toBe(signedMoney(5245));
    expect(result.current.phase).toBe("settled");
    expect(driver.pending()).toBe(0);
  });

  it("reduced motion renders only the final string, settled, with no frames scheduled", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: 5245, format: signedMoney, active: true, driver, reducedMotion: true }));
    expect(result.current.text).toBe(signedMoney(5245));
    expect(result.current.phase).toBe("settled");
    expect(driver.pending()).toBe(0);
  });

  it("reads the OS media query when no override is given", () => {
    const driver = fakeDriver();
    const original = window.matchMedia;
    window.matchMedia = ((query: string): MediaQueryList => ({ matches: query.includes("reduce"), media: query }) as MediaQueryList) as typeof window.matchMedia;
    try {
      const { result } = renderHook(() => useCountTo({ target: 5245, format: signedMoney, active: true, driver }));
      expect(result.current.phase).toBe("settled");
      expect(result.current.text).toBe(signedMoney(5245));
    } finally {
      window.matchMedia = original;
    }
  });

  it("unmount cancels the pending frame", () => {
    const driver = fakeDriver();
    const { unmount } = renderHook(() => useCountTo({ target: 5245, format: signedMoney, active: true, driver, reducedMotion: false }));
    expect(driver.pending()).toBe(1);
    unmount();
    expect(driver.pending()).toBe(0);
  });

  it("a zero target settles immediately", () => {
    const driver = fakeDriver();
    const { result } = renderHook(() => useCountTo({ target: 0, format: formatCount, active: true, driver, reducedMotion: false }));
    expect(result.current.text).toBe("0");
    expect(result.current.phase).toBe("settled");
    expect(driver.pending()).toBe(0);
  });

  it("active turning true later starts from zero", () => {
    const driver = fakeDriver();
    const { result, rerender } = renderHook(
      ({ active }: { active: boolean }) => useCountTo({ target: 123_400, format: signedMoney, active, driver, reducedMotion: false }),
      { initialProps: { active: false } },
    );
    expect(result.current.text).toBe(signedMoney(123_400));
    rerender({ active: true });
    expect(result.current.text).toBe("+$0.0K");
    expect(result.current.phase).toBe("counting");
  });
});
