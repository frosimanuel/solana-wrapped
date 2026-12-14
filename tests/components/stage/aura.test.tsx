// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AURA_FADE_MS, AURA_FOLLOW_PCT, Aura, plateSrc, preloadAura } from "@/components/stage/Aura";
import { Backdrop } from "@/components/stage/Backdrop";

function stubMotion(reduced: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    (query: string) => ({ matches: reduced && query.includes("reduce"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  stubMotion(false);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 16));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => window.clearTimeout(id));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Aura (D-059)", () => {
  it("mounts a live aura with two plates for the field and a grain layer", () => {
    render(<Aura field="night" />);
    expect(screen.getByTestId("aura").getAttribute("data-motion")).toBe("live");
    const imgs = screen.getByTestId("aura").querySelectorAll("img");
    expect(imgs.length).toBe(2);
    expect(imgs[0]?.getAttribute("src")).toBe(plateSrc("night", "portrait"));
    expect(screen.getByTestId("aura").querySelector("picture source")?.getAttribute("srcset")).toBe(plateSrc("night", "landscape"));
    expect(screen.getByTestId("grain")).not.toBeNull();
  });

  it("the deprecated aliases borrow their target's plates", () => {
    expect(plateSrc("mint", "portrait")).toBe(plateSrc("sky", "portrait"));
    expect(plateSrc("lime", "landscape")).toBe(plateSrc("sun", "landscape"));
  });

  it("under reduced motion it is a still plate: no motion flag, no follow translate", () => {
    stubMotion(true);
    render(<Aura field="sun" />);
    expect(screen.getByTestId("aura").getAttribute("data-motion")).toBe("still");
    act(() => {
      fireEvent.pointerMove(window, { clientX: 10, clientY: 10 });
    });
    expect((screen.getByTestId("aura-follow") as HTMLElement).style.transform).toBe("");
  });

  it("the in-app motion toggle (localStorage) also makes it still", () => {
    window.localStorage.setItem("sw:reduce-motion", "1");
    render(<Aura field="sun" />);
    expect(screen.getByTestId("aura").getAttribute("data-motion")).toBe("still");
  });

  it("pointermove translates the follow wrapper toward the pointer, up to 2.5 percent, and leave eases it back", () => {
    Object.defineProperty(window, "innerWidth", { value: 1000, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 1000, configurable: true });
    render(<Aura field="coral" />);
    const follow = screen.getByTestId("aura-follow") as HTMLElement;
    expect(follow.style.transform).toBe("");
    act(() => {
      fireEvent.pointerMove(window, { clientX: 1000, clientY: 500, pointerType: "mouse" });
      vi.advanceTimersByTime(20);
    });
    // Toward the pointer = the glow slides the other way under it; the magnitude is capped at AURA_FOLLOW_PCT.
    const match = follow.style.transform.match(/translate3d\((-?[\d.]+)%, (-?[\d.]+)%/);
    expect(match).not.toBeNull();
    expect(Math.abs(Number(match?.[1]))).toBeCloseTo(AURA_FOLLOW_PCT, 1);
    expect(Math.abs(Number(match?.[1]))).toBeLessThanOrEqual(2.5);
    expect(Number(match?.[2])).toBeCloseTo(0, 5);
    act(() => {
      document.documentElement.dispatchEvent(new Event("pointerleave"));
      vi.advanceTimersByTime(20);
    });
    expect(follow.style.transform).toMatch(/translate3d\(0(\.00)?%, 0(\.00)?%/);
  });

  it("a touch or pen move leaves the glow where it is (every tap on a phone is a pointer move)", () => {
    render(<Aura field="coral" />);
    const follow = screen.getByTestId("aura-follow") as HTMLElement;
    act(() => {
      fireEvent.pointerMove(window, { clientX: 900, clientY: 100, pointerType: "touch" });
      vi.advanceTimersByTime(20);
    });
    expect(follow.style.transform).toBe("");
  });

  it("throttles to one write per animation frame", () => {
    const callbacks: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      callbacks.push(cb);
      return callbacks.length;
    });
    render(<Aura field="coral" />);
    act(() => {
      fireEvent.pointerMove(window, { clientX: 100, clientY: 100, pointerType: "mouse" });
      fireEvent.pointerMove(window, { clientX: 200, clientY: 200, pointerType: "mouse" });
      fireEvent.pointerMove(window, { clientX: 300, clientY: 300, pointerType: "mouse" });
    });
    expect(callbacks.length).toBe(1);
  });

  it("a field change mounts the crossfade: the old layer leaves, the new one enters, then only the new one remains", () => {
    const { rerender } = render(<Aura field="night" />);
    expect(screen.getAllByTestId("aura-layer").length).toBe(1);
    rerender(<Aura field="sky" />);
    const layers = screen.getAllByTestId("aura-layer");
    expect(layers.map((l) => [l.getAttribute("data-aura-field"), l.getAttribute("data-state")])).toEqual([
      ["night", "leaving"],
      ["sky", "entering"],
    ]);
    act(() => {
      vi.advanceTimersByTime(AURA_FADE_MS + 60);
    });
    const after = screen.getAllByTestId("aura-layer");
    expect(after.length).toBe(1);
    expect(after[0]?.getAttribute("data-aura-field")).toBe("sky");
  });

  it("the crossfade lasts 600 to 800 ms", () => {
    expect(AURA_FADE_MS).toBeGreaterThanOrEqual(600);
    expect(AURA_FADE_MS).toBeLessThanOrEqual(800);
  });

  it("preloads the next set's plates once", () => {
    const made: string[] = [];
    class FakeImage {
      set src(value: string) {
        made.push(value);
      }
      decode(): Promise<void> {
        return Promise.resolve();
      }
    }
    vi.stubGlobal("Image", FakeImage);
    preloadAura("pink");
    preloadAura("pink");
    expect(made).toEqual([plateSrc("pink", "portrait"), plateSrc("pink", "landscape")]);
  });

  it("Backdrop passes nextField through to the preloader", () => {
    const made: string[] = [];
    class FakeImage {
      set src(value: string) {
        made.push(value);
      }
    }
    vi.stubGlobal("Image", FakeImage);
    render(<Backdrop field="night" nextField="ultraviolet" />);
    expect(made).toContain(plateSrc("ultraviolet", "portrait"));
  });

  it("sets no inline animation or filter anywhere: motion lives in stage.css (transform and opacity only)", () => {
    render(<Aura field="night" />);
    screen.getByTestId("aura").querySelectorAll<HTMLElement>("*").forEach((el) => {
      expect(el.style.animation).toBe("");
      expect(el.style.filter).toBe("");
    });
  });
});
