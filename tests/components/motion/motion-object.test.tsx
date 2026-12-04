// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionObject } from "@/components/motion/MotionObject";
import { findAsset, type MotionAsset } from "@/components/motion/motion-assets";
import manifestJson from "@/scripts/motion/manifest.json";

const asset: MotionAsset = { id: "intro-gift", mp4: "motion/intro-gift.mp4", webm: "motion/intro-gift.webm", poster: "motion/intro-gift.webp", width: 540, height: 960 };

let play: ReturnType<typeof vi.fn>;
let pause: ReturnType<typeof vi.fn>;
let load: ReturnType<typeof vi.fn>;
let reduced = false;

beforeEach(() => {
  reduced = false;
  play = vi.fn(() => Promise.resolve());
  pause = vi.fn();
  load = vi.fn();
  Object.defineProperty(HTMLMediaElement.prototype, "play", { configurable: true, value: play });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: pause });
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: load });
  window.matchMedia = ((q: string) => ({ matches: reduced && q.includes("reduce"), media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("committed manifest", () => {
  it("holds no stand-in entries: every asset comes from a real generation", () => {
    const text = JSON.stringify(manifestJson).toLowerCase();
    expect(text).not.toMatch(/placeholder|standin|stand-in/);
  });
  it("findAsset returns null for an id with no real entry", () => {
    expect(findAsset(manifestJson as never, "no-such-screen")).toBeNull();
  });
});

describe("MotionObject", () => {
  it("renders nothing when there is no asset, so the screen shows only the aura", () => {
    const { container } = render(<MotionObject asset={null} active />);
    expect(container.firstChild).toBeNull();
  });

  it("plays once when active, never loops, and holds the last frame", () => {
    const { container } = render(<MotionObject asset={asset} active />);
    const video = container.querySelector("video") as HTMLVideoElement;
    expect(video).not.toBeNull();
    expect(video.loop).toBe(false);
    expect(video.muted).toBe(true);
    expect(video.getAttribute("playsinline")).not.toBeNull();
    expect(play).toHaveBeenCalledTimes(1);
    act(() => {
      video.dispatchEvent(new Event("ended"));
    });
    expect(pause).not.toHaveBeenCalled();
    expect(container.querySelector("[data-motion-state]")?.getAttribute("data-motion-state")).toBe("held");
  });

  it("does not play while inactive and plays when it becomes active", () => {
    const { rerender } = render(<MotionObject asset={asset} active={false} />);
    expect(play).not.toHaveBeenCalled();
    rerender(<MotionObject asset={asset} active />);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("shows the poster and no video under reduced motion", () => {
    reduced = true;
    const { container } = render(<MotionObject asset={asset} active />);
    expect(container.querySelector("video")).toBeNull();
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/motion/intro-gift.webp");
    expect(play).not.toHaveBeenCalled();
  });

  it("pauses when stage-root is paused and resumes when it is released", async () => {
    const root = document.createElement("div");
    root.setAttribute("data-testid", "stage-root");
    root.setAttribute("data-paused", "false");
    document.body.appendChild(root);
    const { container } = render(<MotionObject asset={asset} active />, { container: root.appendChild(document.createElement("div")) });
    expect(container.querySelector("video")).not.toBeNull();
    play.mockClear();
    await act(async () => {
      root.setAttribute("data-paused", "true");
      await Promise.resolve();
    });
    expect(pause).toHaveBeenCalled();
    await act(async () => {
      root.setAttribute("data-paused", "false");
      await Promise.resolve();
    });
    expect(play).toHaveBeenCalled();
  });

  it("does not resume a clip that already ended when the pause is released", async () => {
    const root = document.createElement("div");
    root.setAttribute("data-testid", "stage-root");
    root.setAttribute("data-paused", "false");
    document.body.appendChild(root);
    const { container } = render(<MotionObject asset={asset} active />, { container: root.appendChild(document.createElement("div")) });
    const video = container.querySelector("video") as HTMLVideoElement;
    act(() => {
      video.dispatchEvent(new Event("ended"));
    });
    play.mockClear();
    await act(async () => {
      root.setAttribute("data-paused", "true");
      await Promise.resolve();
      root.setAttribute("data-paused", "false");
      await Promise.resolve();
    });
    expect(play).not.toHaveBeenCalled();
  });

  it("preloads metadata only when idle and the whole clip when the next slide uses it", () => {
    const { container, rerender } = render(<MotionObject asset={asset} active={false} />);
    const video = container.querySelector("video") as HTMLVideoElement;
    expect(video.getAttribute("preload")).toBe("none");
    rerender(<MotionObject asset={asset} active={false} preloadNext />);
    expect(video.getAttribute("preload")).toBe("auto");
    expect(load).toHaveBeenCalled();
  });

  it("blends into the base with screen so no rectangle edge shows, and is decorative", () => {
    const { container } = render(<MotionObject asset={asset} active />);
    const video = container.querySelector("video") as HTMLVideoElement;
    expect(video.style.mixBlendMode).toBe("screen");
    expect(container.querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});
