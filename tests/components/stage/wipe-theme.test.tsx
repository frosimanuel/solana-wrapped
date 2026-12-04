// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import type { RunContext } from "@/lib/motion/transitions/types";

/**
 * Lane F3, finding m7, rewritten for wrapped-direction.md section 3 (one field per screen, D-047). The theme (`dark`
 * or paper) now follows the screen's field: night and ultraviolet are dark, the rest are paper. Stage picks it from the
 * slide that is current, so during the transition the outgoing layer must carry the theme of its own field.
 * "totals" is sun (paper), "trades" is coral (paper), "graveyard" is night (dark).
 */
const wipes: { dir: "fwd" | "back"; durationMs: number; onDone: () => void }[] = [];
vi.mock("@/lib/motion/transitions/run", () => ({
  runTransition: (ctx: RunContext) => {
    wipes.push({ dir: ctx.plan.dir, durationMs: ctx.plan.totalMs, onDone: ctx.onDone });
    return { pause: vi.fn(), resume: vi.fn(), finish: vi.fn(), cancel: vi.fn() };
  },
}));
vi.mock("@/components/stage/wipe", () => ({ wipeSupported: () => true }));


const prov = { summary: "How.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };
const ids = ["totals", "trades", "graveyard"];
const slides: readonly StorySlide[] = ids.map((id) => ({
  id,
  title: id,
  mood: "neutral" as const,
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
  it("replay from the night graveyard: the outgoing layer keeps the dark theme while the first screen is paper", () => {
    render(<StoryShell slides={slides} initialIndex={2} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Replay" })[0] as HTMLElement);
    expect(wipes).toHaveLength(1);
    expect(screen.getByTestId("slide-body-out").textContent).toContain("share graveyard");
    expect(themeOf("slide-body-out")).toBe("dark");
    expect(themeOf("slide-body")).toBe("none");
    finishWipe();
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
  });

  it("trades to the night graveyard: the outgoing paper layer keeps the paper theme", () => {
    render(<StoryShell slides={slides} initialIndex={1} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 3 of 3: graveyard" }));
    expect(screen.getByTestId("slide-body-out").textContent).toContain("share trades");
    expect(themeOf("slide-body-out")).toBe("paper");
  });

  it("back from the night graveyard to a paper slide: the outgoing layer stays dark", () => {
    render(<StoryShell slides={slides} initialIndex={2} />);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(themeOf("slide-body-out")).toBe("dark");
  });

  it("two paper fields: the outgoing layer adds a paper reset only, no dark", () => {
    render(<StoryShell slides={slides} initialIndex={0} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 3: trades" }));
    expect(screen.getByTestId("slide-body-out").classList.contains("dark")).toBe(false);
  });
});

describe("StoryShell staged entrances start at T0 (lane F7)", () => {
  it("the incoming body is not running mid-wipe, runs after the wipe, and the outgoing layer is settled", () => {
    render(<StoryShell slides={slides} initialIndex={0} />);
    expect(screen.getByTestId("slide-body").getAttribute("data-run")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 3: trades" }));
    expect(wipes).toHaveLength(1);
    expect(screen.getByTestId("slide-body").getAttribute("data-run")).toBe("false");
    expect(screen.getByTestId("slide-body-out").getAttribute("data-settled")).toBe("true");
    finishWipe();
    expect(screen.getByTestId("slide-body").getAttribute("data-run")).toBe("true");
  });
});
