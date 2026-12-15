// @vitest-environment jsdom
// Wave 2 one-tap (supersedes D-040, motion.md 5.1 "first tap settles"): one tap, Space, Enter or ArrowRight marks the
// current screen settled and moves on in the same gesture. The quiz keeps its gate: an unanswered quiz reveals first.
// The slide body carries data-slide-key and data-settled for the recorder and these tests.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import { SETTLE_GRACE_MS, useBeat } from "@/components/stage/use-beat";
import type { RunContext } from "@/lib/motion/transitions/types";
import { PHASE_START_MS } from "@/lib/motion/phases";

const runs: RunContext[] = [];
vi.mock("@/lib/motion/transitions/run", () => ({
  runTransition: (ctx: RunContext) => {
    runs.push(ctx);
    const finish = vi.fn(() => {
      ctx.onT0();
      ctx.onDone();
    });
    return { pause: vi.fn(), resume: vi.fn(), finish, cancel: vi.fn() };
  },
}));
vi.mock("@/components/stage/wipe", () => ({ wipeSupported: () => true }));

const prov = { summary: "How.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };

/** A screen that reads the beat clock, like every real screen does. */
function Beat(): null {
  useBeat();
  return null;
}

function deck(ids: readonly string[]): readonly StorySlide[] {
  return ids.map((id) => ({
    id,
    title: id,
    mood: "neutral" as const,
    provenance: prov,
    children: (
      <>
        <h2>{`heading ${id}`}</h2>
        <Beat />
      </>
    ),
  }));
}

function stubMatchMedia(reduce: boolean): void {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

function body(): HTMLElement {
  return screen.getByTestId("slide-body");
}

/** Ends the running transition the way the real runner does: T0, then done. */
function finishTransition(): void {
  const run = runs[runs.length - 1];
  if (run === undefined) throw new Error("no transition");
  act(() => {
    run.onT0();
    run.onDone();
  });
}

beforeEach(() => {
  runs.length = 0;
  stubMatchMedia(false);
  window.localStorage.clear();
});
afterEach(cleanup);

describe("one tap moves on", () => {
  // Every one of these screens has beats (beats.ts), so under D-040 the first press only settled them.
  for (const key of ["ArrowRight", " ", "Enter"]) {
    it(`one ${JSON.stringify(key)} press on an unsettled screen with beats moves to the next one`, () => {
      render(<StoryShell slides={deck(["totals", "busiest", "rhythm"])} />);
      expect(body().getAttribute("data-slide-key")).toBe("totals");
      expect(body().getAttribute("data-settled")).toBe("false");
      fireEvent.keyDown(window, { key });
      finishTransition();
      expect(body().getAttribute("data-slide-key")).toBe("busiest");
    });
  }

  it("one tap on the forward zone moves on, and the screen left behind is settled when it comes back", () => {
    render(<StoryShell slides={deck(["totals", "busiest", "rhythm"])} />);
    fireEvent.click(screen.getByTestId("tap-next"));
    finishTransition();
    expect(body().getAttribute("data-slide-key")).toBe("busiest");
    fireEvent.click(screen.getByTestId("tap-prev"));
    finishTransition();
    expect(body().getAttribute("data-slide-key")).toBe("totals");
    expect(body().getAttribute("data-settled")).toBe("true");
  });

  it("walks a whole deck with exactly one press per screen", () => {
    const ids = ["intro", "totals", "busiest", "rhythm", "top5", "graveyard", "persona", "card"];
    render(<StoryShell slides={deck(ids)} />);
    for (let i = 1; i < ids.length; i++) {
      fireEvent.keyDown(window, { key: "ArrowRight" });
      finishTransition();
      expect(body().getAttribute("data-slide-key")).toBe(ids[i]);
    }
    expect(runs).toHaveLength(ids.length - 1);
  });

  it("a press during a running transition is queued and moves once that transition ends", () => {
    render(<StoryShell slides={deck(["totals", "busiest", "rhythm"])} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    finishTransition();
    finishTransition();
    expect(body().getAttribute("data-slide-key")).toBe("rhythm");
  });

  it("the quiz keeps its gate: an unanswered quiz reveals on the first press, the next press moves on", () => {
    render(<StoryShell slides={deck(["quiz", "totals"])} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(runs).toHaveLength(0);
    expect(body().getAttribute("data-slide-key")).toBe("quiz");
    expect(body().getAttribute("data-settled")).toBe("true");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    finishTransition();
    expect(body().getAttribute("data-slide-key")).toBe("totals");
  });

  it("on the last screen a press settles it and stays", () => {
    render(<StoryShell slides={deck(["totals", "card"])} initialIndex={1} />);
    expect(body().getAttribute("data-settled")).toBe("false");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(runs).toHaveLength(0);
    expect(body().getAttribute("data-slide-key")).toBe("card");
    expect(body().getAttribute("data-settled")).toBe("true");
  });
});

describe("recorder hooks on the slide body", () => {
  it("data-slide-key names the live screen and data-settled is false on a first visit", () => {
    render(<StoryShell slides={deck(["intro", "totals"])} />);
    expect(body().getAttribute("data-slide-key")).toBe("intro");
    expect(body().getAttribute("data-settled")).toBe("false");
  });

  it("data-settled turns true when the beat clock finishes, without a tap", () => {
    vi.useFakeTimers();
    try {
      render(<StoryShell slides={deck(["busiest", "rhythm"])} />);
      expect(body().getAttribute("data-settled")).toBe("false");
      act(() => void vi.advanceTimersByTime(PHASE_START_MS.settled));
      expect(body().getAttribute("data-settled")).toBe("false");
      // The screen reads the clock through useBeat; the shell is told SETTLE_GRACE_MS after the clock settles.
      act(() => void vi.advanceTimersByTime(SETTLE_GRACE_MS));
      expect(body().getAttribute("data-settled")).toBe("true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("data-settled is true from the first frame under reduced motion", () => {
    stubMatchMedia(true);
    render(<StoryShell slides={deck(["intro", "totals"])} />);
    expect(body().getAttribute("data-settled")).toBe("true");
  });
});

describe("?still=1 (captures)", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("takes the reduced-motion path for this page view: every screen is settled at first paint", () => {
    window.history.replaceState(null, "", "/w/abc?still=1");
    render(<StoryShell slides={deck(["intro", "totals"])} />);
    expect(body().getAttribute("data-settled")).toBe("true");
    expect(window.localStorage.getItem("sw:reduce-motion")).toBeNull();
  });

  it("has no effect without the parameter, or with another value", () => {
    window.history.replaceState(null, "", "/w/abc?still=0");
    render(<StoryShell slides={deck(["intro", "totals"])} />);
    expect(body().getAttribute("data-settled")).toBe("false");
  });
});
