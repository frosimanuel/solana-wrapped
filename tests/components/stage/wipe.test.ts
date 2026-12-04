// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runWipe, wipeSupported } from "@/components/stage/wipe";
import { SHARED } from "@/lib/motion/beats";

// Rewritten from the bezierPoints helper test (motion@14 is gone). Clause: section 6, exit 250 to 300 ms plus 16 px
// before the flood, opacity and transform only, and the incoming screen stays hidden until the end.
interface FakeAnimation {
  onfinish: (() => void) | null;
  cancel: ReturnType<typeof vi.fn>;
}
let animation: FakeAnimation;
let animate: ReturnType<typeof vi.fn>;

beforeEach(() => {
  animation = { onfinish: null, cancel: vi.fn() };
  animate = vi.fn(() => animation);
  (Element.prototype as unknown as { animate: unknown }).animate = animate;
});
afterEach(() => {
  delete (Element.prototype as unknown as { animate?: unknown }).animate;
});

function pair(): { outgoing: HTMLElement; incoming: HTMLElement } {
  return { outgoing: document.createElement("div"), incoming: document.createElement("div") };
}

describe("runWipe", () => {
  it("reports support from Element.animate", () => {
    expect(wipeSupported()).toBe(true);
    delete (Element.prototype as unknown as { animate?: unknown }).animate;
    expect(wipeSupported()).toBe(false);
  });
  it("exits up 16 px on fwd, then holds hidden for the flood", () => {
    const { outgoing, incoming } = pair();
    runWipe({ outgoing, incoming, dir: "fwd", onDone: () => {} });
    const [frames, options] = animate.mock.calls[0] as [Keyframe[], KeyframeAnimationOptions];
    expect(options.duration).toBe(SHARED.floodTotalMs);
    expect(frames[0]).toMatchObject({ opacity: 1, offset: 0 });
    expect(frames[1]).toMatchObject({ opacity: 0, transform: "translateY(-16px)" });
    expect(frames[1]?.offset).toBeCloseTo(SHARED.exitMs / SHARED.floodTotalMs, 5);
    expect(frames[2]).toMatchObject({ opacity: 0, offset: 1 });
    for (const frame of frames) {
      expect(Object.keys(frame).filter((k) => !["offset", "easing", "opacity", "transform"].includes(k))).toEqual([]);
    }
  });
  it("exits down on back", () => {
    const { outgoing, incoming } = pair();
    runWipe({ outgoing, incoming, dir: "back", onDone: () => {} });
    const [frames] = animate.mock.calls[0] as [Keyframe[]];
    expect(frames[1]).toMatchObject({ transform: "translateY(16px)" });
  });
  it("hides the incoming layer until the end, then clears and calls onDone once", () => {
    const { outgoing, incoming } = pair();
    const onDone = vi.fn();
    runWipe({ outgoing, incoming, dir: "fwd", onDone });
    expect(incoming.style.opacity).toBe("0");
    animation.onfinish?.();
    animation.onfinish?.();
    expect(incoming.style.opacity).toBe("");
    expect(onDone).toHaveBeenCalledTimes(1);
  });
  it("cancel clears the styles and never calls onDone", () => {
    const { outgoing, incoming } = pair();
    const onDone = vi.fn();
    const handle = runWipe({ outgoing, incoming, dir: "fwd", onDone });
    handle.cancel();
    animation.onfinish?.();
    expect(animation.cancel).toHaveBeenCalled();
    expect(incoming.style.opacity).toBe("");
    expect(onDone).not.toHaveBeenCalled();
  });
});
