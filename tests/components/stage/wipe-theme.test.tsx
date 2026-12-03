// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import type { WipeOptions } from "@/components/stage/wipe";

/**
 * Lane F3, finding m7. Stage picks the theme (`dark` or paper) from the slide that is current, so during a wipe the
 * outgoing layer is repainted in the incoming slide's tokens. Replay from the card (ink) to the Intro (paper) showed
 * the card's Share button as ink-on-paper at the seam. Each layer must carry the theme of its own slide.
 */
const wipes: WipeOptions[] = [];
vi.mock("@/components/stage/wipe", () => ({
  wipeSupported: () => true,
  runWipe: (options: WipeOptions) => {
    wipes.push(options);
    return { cancel: vi.fn() };
  },
}));

const prov = { summary: "How.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };
const ids = ["intro", "whatif", "card"];
const slides: readonly StorySlide[] = ids.map((id) => ({
  id,
  title: id,
  mood: "neutral" as const,
  inverted: id === "card",
  provenance: prov,
  children: <button type="button">{`share ${id}`}</button>,
}));

function stubMatchMedia(): void {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

function finishWipe(): void {
  const last = wipes[wipes.length - 1];
  if (last === undefined) throw new Error("no wipe");
  act(() => last.onDone());
}

function themeOf(testId: string): "dark" | "paper" | "none" {
  const classes = screen.getByTestId(testId).classList;
  if (classes.contains("dark")) return "dark";
  if (classes.contains("paper")) return "paper";
  return "none";
}

beforeEach(() => {
  wipes.length = 0;
  stubMatchMedia();
  window.localStorage.clear();
});
afterEach(cleanup);

describe("StoryShell wipe themes (m7)", () => {
  it("replay from the ink card: the outgoing layer keeps the ink theme while the Intro is paper", () => {
    render(<StoryShell slides={slides} initialIndex={2} />);
    fireEvent.click(screen.getByRole("button", { name: "Watch again" }));
    expect(wipes).toHaveLength(1);
    expect(screen.getByTestId("slide-body-out").textContent).toContain("share card");
    expect(themeOf("slide-body-out")).toBe("dark");
    expect(themeOf("slide-body")).toBe("none");
    finishWipe();
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
  });

  it("What if to the ink card: the outgoing paper layer keeps the paper theme", () => {
    render(<StoryShell slides={slides} initialIndex={1} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 3 of 3: card" }));
    expect(screen.getByTestId("slide-body-out").textContent).toContain("share whatif");
    expect(themeOf("slide-body-out")).toBe("paper");
  });

  it("back from the ink card to a paper slide: the outgoing layer stays ink", () => {
    render(<StoryShell slides={slides} initialIndex={2} />);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(themeOf("slide-body-out")).toBe("dark");
  });

  it("two paper slides: the outgoing layer adds a paper reset only, no dark", () => {
    render(<StoryShell slides={slides} initialIndex={0} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 3: whatif" }));
    expect(screen.getByTestId("slide-body-out").classList.contains("dark")).toBe(false);
  });
});

describe("StoryShell staged entrances start at T0 (lane F7)", () => {
  it("the incoming body is not running mid-wipe, runs after the wipe, and the outgoing layer is settled", () => {
    render(<StoryShell slides={slides} initialIndex={0} />);
    expect(screen.getByTestId("slide-body").getAttribute("data-run")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 3: whatif" }));
    expect(wipes).toHaveLength(1);
    expect(screen.getByTestId("slide-body").getAttribute("data-run")).toBe("false");
    expect(screen.getByTestId("slide-body-out").getAttribute("data-settled")).toBe("true");
    finishWipe();
    expect(screen.getByTestId("slide-body").getAttribute("data-run")).toBe("true");
  });
});
