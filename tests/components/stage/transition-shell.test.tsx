// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import { CROSSFADE_MS, CROSSFADE_T0_MS } from "@/components/stage/crossfade";
import { CROSSFADE_IN_DELAY_MS, CROSSFADE_IN_MS, CROSSFADE_OUT_MS } from "@/lib/motion/transitions/crossfade-timing";
import { EASE } from "@/lib/motion/beats";
import { installFakeWaapi, type FakeWaapi } from "../../helpers/fake-waapi";

// Clauses (S3 sections 2.3, 2.8, 2.9, 4): the real runner behind the shell. T0 (the incoming screen's `run`) flips at
// CROSSFADE_T0_MS and not before (R2-17: the crossfade replaced the 930 ms flood); a hold pauses the exit, the clock and the candles as one, so T0 cannot fire during it (the pause-gap
// bug); reduced motion cuts with no overlay node; a tap on `data-no-advance` never turns the slide; a slide's own field
// wins over the id lookup; the shell asks the art preloader for the next screen.
const artSpy = vi.fn();
vi.mock("@/components/art", () => ({
  useArtPreload: (...args: unknown[]) => artSpy(...args),
}));

const prov = { summary: "How.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };
const ids = ["intro", "totals", "card"] as const;
const slides: readonly StorySlide[] = ids.map((id) => ({
  id,
  title: id,
  mood: "neutral" as const,
  provenance: prov,
  children: (
    <>
      <h2>{`heading ${id}`}</h2>
      <button type="button" data-no-advance="">
        {`quiz-option ${id}`}
      </button>
      <span data-testid={`no-advance-${id}`} data-no-advance="">
        answer
      </span>
    </>
  ),
}));

let fake: FakeWaapi;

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

beforeEach(() => {
  fake = installFakeWaapi();
  stubMatchMedia(false);
  window.localStorage.clear();
  artSpy.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  fake.uninstall();
});

describe("StoryShell with the real transition runner", () => {
  // R2-17: the flood held the next screen back until 930 ms and showed ~650 ms of bare field. The crossfade overlaps the two.
  it("crossfades: both screens on stage at once, the arriving one runs at T0 early in the fade, then everything is removed", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    expect(document.querySelector("[data-transition]")?.getAttribute("data-kind")).toBe("fade");
    expect(body().getAttribute("data-run")).toBe("false");
    expect(screen.getByTestId("slide-body-out").textContent).toContain("heading intro");
    expect(body().textContent).toContain("heading card");
    act(() => fake.advance(CROSSFADE_T0_MS - 1));
    expect(body().getAttribute("data-run")).toBe("false");
    act(() => fake.advance(1));
    expect(body().getAttribute("data-run")).toBe("true");
    // The leaving screen is still there after T0: the arriving setup starts while the old words fade.
    expect(screen.queryByTestId("slide-body-out")).not.toBeNull();
    act(() => fake.advance(CROSSFADE_MS - CROSSFADE_T0_MS));
    expect(document.querySelector("[data-transition]")).toBeNull();
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
  });

  it("crossfade in sequence: the leaving words clear fast, the arriving screen rises in before they are gone", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    const out = screen.getByTestId("slide-body-out");
    const fades = fake.animateCalls.filter((c) => c.target === out || c.target === body());
    expect(fades).toHaveLength(2);
    const outFade = fades.find((c) => c.target === out)!;
    const inFade = fades.find((c) => c.target === body())!;
    expect(outFade.keyframes.map((k) => k.opacity)).toEqual([1, 0]);
    expect(inFade.keyframes.map((k) => k.opacity)).toEqual([0, 1]);
    expect(outFade.options.duration).toBe(CROSSFADE_OUT_MS);
    expect(outFade.options.delay ?? 0).toBe(0);
    expect(inFade.options.delay).toBe(CROSSFADE_IN_DELAY_MS);
    expect(inFade.options.duration).toBe(CROSSFADE_IN_MS);
    expect(outFade.options.easing).toBe(EASE.out);
    expect(inFade.options.easing).toBe(EASE.out);
    // Never a blank frame: the arriving screen starts before the leaving one has finished.
    expect(CROSSFADE_IN_DELAY_MS).toBeLessThan(CROSSFADE_OUT_MS);
    expect(CROSSFADE_IN_DELAY_MS + CROSSFADE_IN_MS).toBe(CROSSFADE_MS);
    // No Backdrop flood: the near-black bloom was the blank frame.
    expect(screen.queryByTestId("flood")).toBeNull();
    expect(screen.getByTestId("backdrop").getAttribute("data-flood")).toBe("none");
  });

  it("pause gap: a hold during the crossfade stops T0; releasing lets the rest play", () => {
    vi.useFakeTimers();
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    act(() => fake.advance(30));
    fireEvent.pointerDown(screen.getByTestId("swipe-area"), { clientX: 100, clientY: 100, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId("stage-root").getAttribute("data-paused")).toBe("true");
    act(() => fake.advance(60_000));
    expect(body().getAttribute("data-run")).toBe("false");
    expect(screen.queryByTestId("slide-body-out")).not.toBeNull();
    fireEvent.pointerUp(screen.getByTestId("swipe-area"));
    act(() => fake.advance(CROSSFADE_T0_MS - 30 - 1));
    expect(body().getAttribute("data-run")).toBe("false");
    act(() => fake.advance(1));
    expect(body().getAttribute("data-run")).toBe("true");
  });

  it("marks the stage as transitioning only while a transition runs", () => {
    render(<StoryShell slides={slides} />);
    expect(screen.getByTestId("stage-root").getAttribute("data-transitioning")).toBe("false");
    fireEvent.keyDown(window, { key: "End" });
    expect(screen.getByTestId("stage-root").getAttribute("data-transitioning")).toBe("true");
    act(() => fake.advance(CROSSFADE_MS));
    expect(screen.getByTestId("stage-root").getAttribute("data-transitioning")).toBe("false");
  });
});

describe("StoryShell reduced motion", () => {
  it("cuts: no overlay node, no outgoing layer, the incoming screen runs at once", () => {
    stubMatchMedia(true);
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    expect(document.querySelector("[data-transition]")).toBeNull();
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
    expect(body().getAttribute("data-run")).toBe("true");
    expect(body().textContent).toContain("heading card");
    expect(fake.animateCalls).toHaveLength(0);
  });
});

describe("StoryShell tap hook (data-no-advance)", () => {
  it("a tap on a marked element does not settle or advance, an unmarked tap on the body does", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByTestId("no-advance-intro"));
    expect(body().getAttribute("data-settled")).toBe("false");
    expect(body().textContent).toContain("heading intro");
    fireEvent.click(body(), { clientX: 300 });
    expect(body().getAttribute("data-settled")).toBe("true");
  });
});

// R4a: once the quiz is answered its options cover most of the screen, and a tap on one did nothing. A spent control
// marks itself `data-advance-tap`: the shell then reads the tap like a tap on bare body space.
describe("StoryShell tap hook (data-advance-tap)", () => {
  it("a tap on a button marked data-advance-tap settles, then advances, like the body", () => {
    const spent: readonly StorySlide[] = slides.map((s) => ({
      ...s,
      children: (
        <>
          <h2>{`heading ${s.id}`}</h2>
          <button type="button" data-testid={`spent-${s.id}`} data-advance-tap="">
            spent option
          </button>
        </>
      ),
    }));
    render(<StoryShell slides={spent} />);
    fireEvent.click(screen.getByTestId("spent-intro"), { clientX: 300 });
    expect(body().getAttribute("data-settled")).toBe("true");
    fireEvent.click(screen.getByTestId("spent-intro"), { clientX: 300 });
    expect(body().textContent).toContain("heading totals");
  });
});

describe("StoryShell per-slide field", () => {
  it("a slide's own field wins over the id lookup", () => {
    const withField: readonly StorySlide[] = slides.map((s, i) => ({ ...s, field: i === 0 ? "sun" : "night" }));
    render(<StoryShell slides={withField} />);
    expect(body().getAttribute("data-field")).toBe("sun");
    fireEvent.keyDown(window, { key: "End" });
    expect(screen.getByTestId("slide-body-out").getAttribute("data-field")).toBe("sun");
    expect(body().getAttribute("data-field")).toBe("night");
  });
});

describe("StoryShell art preload hook-up", () => {
  it("asks the preloader for the next screen while the current one is on show", () => {
    render(<StoryShell slides={slides} />);
    expect(artSpy).toHaveBeenCalledWith("intro", ["totals"], true);
  });
});

describe("StoryShell Method drawer extras", () => {
  it("passes archetypeWhy and profitLabels through to the drawer", () => {
    const profitLabels = { realized: { label: "Realized", meaning: "locked-in meaning" } } as never;
    render(<StoryShell slides={slides} archetypeWhy="Because you sold early." profitLabels={profitLabels} />);
    fireEvent.click(screen.getByRole("button", { name: "How we computed this" }));
    expect(screen.getByText("Because you sold early.")).toBeTruthy();
  });
});
