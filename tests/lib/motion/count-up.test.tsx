// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { countDurationMs, countFrameText, parseCountText, shouldCount } from "@/lib/motion/count-format";
import { CountUp } from "@/lib/motion/count-up";

afterEach(cleanup);

/** Fake clock + raf: `advance(ms)` moves time and runs the pending frame. */
function fakeClock(): { now: () => number; raf: (cb: (t: number) => void) => number; caf: (h: number) => void; advance: (ms: number) => void; pending: () => number } {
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

function liveText(container: HTMLElement): string {
  return container.querySelector("[data-count-live]")?.textContent ?? "";
}

describe("count-format", () => {
  it("picks the duration from magnitude", () => {
    expect(countDurationMs(5)).toBe(400);
    expect(countDurationMs(63)).toBe(500);
    expect(countDurationMs(1284)).toBe(600);
    expect(countDurationMs(100_000)).toBe(700);
    expect(countDurationMs(parseCountText("$4.2K")?.magnitude ?? 0)).toBe(600);
    expect(countDurationMs(parseCountText("$340")?.magnitude ?? 0)).toBe(500);
    expect(countDurationMs(parseCountText("$120K")?.magnitude ?? 0)).toBe(700);
  });
  it("does not count 2 or less, or null", () => {
    expect(shouldCount(parseCountText("2"))).toBe(false);
    expect(shouldCount(parseCountText("0"))).toBe(false);
    expect(shouldCount(parseCountText("Top"))).toBe(false);
    expect(shouldCount(parseCountText("37"))).toBe(true);
  });
  it("locks decimals, unit, sign and separators on every frame and never overshoots", () => {
    const text = "+$4.2K";
    const parts = parseCountText(text);
    if (parts === null) throw new Error("parse");
    expect(countFrameText(text, parts, 0)).toBe("+$0.0K");
    let previous = -1;
    for (let i = 0; i <= 100; i += 1) {
      const frame = countFrameText(text, parts, i / 100);
      expect(frame).toMatch(/^\+\$\d\.\dK$/);
      const value = Number(frame.slice(2, -1));
      expect(value).toBeLessThanOrEqual(4.2);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
    expect(countFrameText(text, parts, 1)).toBe(text);
    expect(countFrameText(text, parts, 5)).toBe(text);
    const big = parseCountText("1,284");
    if (big === null) throw new Error("parse");
    expect(countFrameText("1,284", big, 0.5)).toMatch(/^\d{1},\d{3}$|^\d{3}$/);
    expect(countFrameText("1,284", big, 0)).toBe("0");
  });
});

describe("CountUp", () => {
  it("starts at zero, rises monotonically, ends on the exact string", () => {
    const clock = fakeClock();
    const { container } = render(<CountUp value="1,284" delayMs={0} now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion={false} />);
    expect(liveText(container)).toBe("0");
    let previous = 0;
    for (let i = 0; i < 20; i += 1) {
      clock.advance(40);
      const text = liveText(container);
      const n = Number(text.replaceAll(",", ""));
      expect(n).toBeLessThanOrEqual(1284);
      expect(n).toBeGreaterThanOrEqual(previous);
      previous = n;
    }
    expect(liveText(container)).toBe("1,284");
    expect(clock.pending()).toBe(0);
  });
  it("waits for the delay before moving", () => {
    const clock = fakeClock();
    const { container } = render(<CountUp value="63" delayMs={120} now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion={false} />);
    clock.advance(100);
    expect(liveText(container)).toBe("0");
    clock.advance(600);
    expect(liveText(container)).toBe("63");
  });
  it("locks unit and decimals", () => {
    const clock = fakeClock();
    const { container } = render(<CountUp value="$4.2K" delayMs={0} now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion={false} />);
    clock.advance(200);
    expect(liveText(container)).toMatch(/^\$\d\.\dK$/);
    clock.advance(1000);
    expect(liveText(container)).toBe("$4.2K");
  });
  it("renders the final value immediately under reduced motion, with no frame requested", () => {
    const clock = fakeClock();
    const { container } = render(<CountUp value="+$4.2K" now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion />);
    expect(liveText(container)).toBe("+$4.2K");
    expect(clock.pending()).toBe(0);
  });
  it("reads matchMedia when reducedMotion is not injected", () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: true, media: query }) as MediaQueryList) as typeof window.matchMedia;
    try {
      const clock = fakeClock();
      const { container } = render(<CountUp value="500" now={clock.now} raf={clock.raf} caf={clock.caf} />);
      expect(liveText(container)).toBe("500");
      expect(clock.pending()).toBe(0);
    } finally {
      window.matchMedia = original;
    }
  });
  it("does not count tiny values, and disabled renders final", () => {
    const clock = fakeClock();
    const { container } = render(<CountUp value="2" now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion={false} />);
    expect(liveText(container)).toBe("2");
    expect(clock.pending()).toBe(0);
  });
  it("reserves width and exposes the final value to screen readers from frame 0", () => {
    const clock = fakeClock();
    const { container } = render(<CountUp value="1,284" now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion={false} />);
    expect(container.querySelector("[data-count-sizer]")?.textContent).toBe("1,284");
    expect(container.querySelector("[data-count-sizer]")?.className).toContain("invisible");
    expect(container.querySelector(".sr-only")?.textContent).toBe("1,284");
    expect(container.querySelector("[data-count-live]")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("1,284", { selector: ".sr-only" })).toBeTruthy();
  });
  it("cancels the frame on unmount", () => {
    const clock = fakeClock();
    const { unmount } = render(<CountUp value="1,284" now={clock.now} raf={clock.raf} caf={clock.caf} reducedMotion={false} />);
    expect(clock.pending()).toBe(1);
    unmount();
    expect(clock.pending()).toBe(0);
  });
});
