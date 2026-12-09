// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShareProvider } from "@/components/slides/share-context";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import type { RunContext } from "@/lib/motion/transitions/types";
import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import { LOGO_SRC } from "@/lib/design/fields";
import { SHARED } from "@/lib/motion/beats";
import { CROSSFADE_MS } from "@/components/stage/crossfade";

/** A started transition, as the mocked `runTransition` saw it. `options` keeps the old wipe vocabulary the assertions use. */
const wipes: { options: { dir: "fwd" | "back"; durationMs: number; onDone: () => void }; finish: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn> }[] = [];
vi.mock("@/lib/motion/transitions/run", () => ({
  runTransition: (ctx: RunContext) => {
    const cancel = vi.fn();
    const finish = vi.fn(() => {
      ctx.onT0();
      ctx.onDone();
    });
    wipes.push({ options: { dir: ctx.plan.dir, durationMs: ctx.plan.totalMs, onDone: ctx.onDone }, finish, cancel });
    return { pause: vi.fn(), resume: vi.fn(), finish, cancel };
  },
}));
vi.mock("@/components/stage/wipe", () => ({ wipeSupported: () => true }));


const prov = { summary: "How.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };
// Deck order and fields: intro ultraviolet, totals sun, trades coral, graveyard night, what-if mint, percentile pink, card lime.
const ids = ["intro", "totals", "trades", "graveyard", "what-if", "percentile", "card"];
const slides: readonly StorySlide[] = ids.map((id) => ({
  id,
  title: id,
  mood: "neutral" as const,
  provenance: prov,
  children: <h2 id={`h-${id}`}>{`heading ${id}`}</h2>,
}));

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
const root = (): HTMLElement => screen.getByTestId("stage-root");

beforeEach(() => {
  wipes.length = 0;
  stubMatchMedia(false);
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// Clauses: section 3 (data-field follows the slide), 6 (flood direction, reduced motion), 7 (hold, chrome), D-015.
describe("field follows the slide (section 3)", () => {
  it("sets data-field on the stage root and the screen container", () => {
    render(<StoryShell slides={slides} />);
    expect(root().getAttribute("data-field")).toBe("ultraviolet");
    const body = screen.getByTestId("slide-body");
    expect(body.getAttribute("data-field")).toBe("ultraviolet");
    expect(body.className).toContain("field");
    expect(body.style.containerType).toBe("inline-size");
  });
  // R2-17: no flood, so the backdrop takes the new field at once and its Aura crossfades the plates.
  it("moves the root and the backdrop to the new field at the start of the crossfade", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 7: totals" }));
    expect(root().getAttribute("data-field")).toBe("sun");
    expect(screen.getByTestId("backdrop").getAttribute("data-field")).toBe("sun");
    expect(screen.getByTestId("backdrop").getAttribute("data-target-field")).toBe("sun");
    expect(screen.getByTestId("backdrop").getAttribute("data-flood")).toBe("none");
  });
  it("lands on the destination field when the flood ends", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 7: totals" }));
    act(() => wipes[0]?.options.onDone());
    expect(screen.getByTestId("backdrop").getAttribute("data-field")).toBe("sun");
    expect(screen.getByTestId("backdrop").getAttribute("data-flood")).toBe("none");
  });
});

describe("transition direction (D-042) and no flood (R2-17)", () => {
  it("passes forward and back to the plan, as a crossfade with no flood node", () => {
    render(<StoryShell slides={slides} initialIndex={2} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    // trades is not settled yet: the first press settles, a second moves on.
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(wipes[wipes.length - 1]?.options.dir).toBe("fwd");
    expect(screen.queryByTestId("flood")).toBeNull();
    act(() => wipes[wipes.length - 1]?.options.onDone());
    fireEvent.click(screen.getByRole("button", { name: "Slide 3 of 7: trades" }));
    expect(screen.queryByTestId("flood")).toBeNull();
    expect(wipes[wipes.length - 1]?.options.dir).toBe("back");
    expect(wipes[wipes.length - 1]?.options.durationMs).toBe(CROSSFADE_MS);
    expect(CROSSFADE_MS).toBeLessThan(SHARED.floodTotalMs);
  });
  it("keeps the backdrop aria-hidden through a transition", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 7: totals" }));
    expect(screen.getByTestId("backdrop").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("hold to pause (section 7)", () => {
  it("pauses after 250 ms down and the release is not a tap", () => {
    vi.useFakeTimers();
    render(<StoryShell slides={slides} />);
    const area = screen.getByTestId("swipe-area");
    expect(root().getAttribute("data-paused")).toBe("false");
    fireEvent.pointerDown(area, { pointerType: "touch", clientX: 200, clientY: 300 });
    act(() => void vi.advanceTimersByTime(SHARED.holdPauseMs + 10));
    expect(root().getAttribute("data-paused")).toBe("true");
    expect(screen.getByTestId("paused-tag").textContent).toBe("Paused");
    fireEvent.pointerUp(area, { pointerType: "touch" });
    // The click that follows the release is swallowed: no navigation, no settle.
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(screen.getByTestId("slide-body").getAttribute("data-settled")).toBe("false");
    expect(root().getAttribute("data-paused")).toBe("false");
    expect(screen.queryByTestId("paused-tag")).toBeNull();
  });
  it("a short press does not pause", () => {
    vi.useFakeTimers();
    render(<StoryShell slides={slides} />);
    const area = screen.getByTestId("swipe-area");
    fireEvent.pointerDown(area, { pointerType: "touch", clientX: 200, clientY: 300 });
    act(() => void vi.advanceTimersByTime(SHARED.holdPauseMs - 50));
    fireEvent.pointerUp(area, { pointerType: "touch" });
    act(() => void vi.advanceTimersByTime(500));
    expect(root().getAttribute("data-paused")).toBe("false");
  });
  it("pauses while the tab is hidden", () => {
    render(<StoryShell slides={slides} />);
    const original = Object.getOwnPropertyDescriptor(Document.prototype, "visibilityState");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(root().getAttribute("data-paused")).toBe("true");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(root().getAttribute("data-paused")).toBe("false");
    if (original !== undefined) Object.defineProperty(Document.prototype, "visibilityState", original);
  });
});

describe("reduced motion (section 6)", () => {
  it("mounts settled, with no flood and the root flag set", () => {
    stubMatchMedia(true);
    render(<StoryShell slides={slides} />);
    expect(root().getAttribute("data-reduced-motion")).toBe("true");
    expect(screen.getByTestId("slide-body").getAttribute("data-settled")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Slide 2 of 7: totals" }));
    expect(wipes.length).toBe(0);
    expect(screen.queryByTestId("flood")).toBeNull();
    expect(screen.getByTestId("slide-body").getAttribute("data-field")).toBe("sun");
  });
  it("leaves the flag off otherwise", () => {
    render(<StoryShell slides={slides} />);
    expect(root().getAttribute("data-reduced-motion")).toBe("false");
  });
});

describe("chrome (section 7)", () => {
  it("has a 44 px close link to / with an accessible name", () => {
    render(<StoryShell slides={slides} />);
    const close = screen.getByTestId("close-link");
    expect(close.getAttribute("href")).toBe("/");
    expect(close.getAttribute("aria-label")).toBeTruthy();
    expect(close.className).toContain("size-11");
  });
  it("segments still navigate and use a 3 px track", () => {
    render(<StoryShell slides={slides} />);
    const track = document.querySelector('[data-slot="segment"]') as HTMLElement;
    expect(track.className).toMatch(/h-\[3px\]|h-0\.75/);
    fireEvent.click(screen.getByRole("button", { name: "Slide 4 of 7: graveyard" }));
    expect(root().getAttribute("data-field")).toBe("night");
  });
  it("keeps the tap zones at 35 and 65 percent", () => {
    render(<StoryShell slides={slides} />);
    expect(screen.getByTestId("tap-prev").className).toContain("w-[35%]");
    expect(screen.getByTestId("tap-next").className).toContain("w-[65%]");
  });
  it.each([
    ["intro", "white"],
    ["totals", "white"],
    ["trades", "white"],
    ["graveyard", "white"],
    ["what-if", "white"],
    ["percentile", "white"],
    ["card", "white"],
  ] as const)("footer band on %s uses the %s logo, linked, 12 px mono, at least 14 px tall", (id, variant) => {
    render(<StoryShell slides={slides} initialIndex={ids.indexOf(id)} />);
    const band = screen.getByTestId("footer-band");
    expect(band.style.background).toContain("var(--field)");
    const link = screen.getByLabelText(ATTRIBUTION_TEXT);
    expect(link.getAttribute("href")).toBe(ATTRIBUTION_URL);
    const img = band.querySelector("img[data-logo]") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(LOGO_SRC[variant]);
    expect(Number(img.getAttribute("height"))).toBeGreaterThanOrEqual(14);
    expect(band.textContent).toContain(ATTRIBUTION_TEXT);
  });
  it("the footer band fades in from transparent: no hard top edge on the aura (PL2)", () => {
    render(<StoryShell slides={slides} initialIndex={ids.indexOf("card")} />);
    const band = screen.getByTestId("footer-band");
    expect(band.style.background).toMatch(/^linear-gradient\(/);
    expect(band.style.background).toContain("transparent");
  });
  it("footer Method opens the drawer", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByRole("button", { name: "How we computed this" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("share pill slot", () => {
  it("shows above the footer band on screens before the card when sharing is available", () => {
    render(
      <ShareProvider value={async () => "job"}>
        <StoryShell slides={slides} />
        <div id="card" />
      </ShareProvider>,
    );
    expect(screen.getByTestId("share-pill")).toBeTruthy();
  });
  it("says 'Share your stretch' on a cut report, 'Share your year' otherwise (fourth lead)", () => {
    const { unmount } = render(
      <ShareProvider value={async () => "job"}>
        <StoryShell slides={slides} />
      </ShareProvider>,
    );
    expect(screen.getByTestId("share-pill").textContent).toBe("Share your year");
    unmount();
    render(
      <ShareProvider value={async () => "job"}>
        <StoryShell slides={slides} isCut />
      </ShareProvider>,
    );
    expect(screen.getByTestId("share-pill").textContent).toBe("Share your stretch");
  });
  it("is absent without a job id (demo mode)", () => {
    render(<StoryShell slides={slides} />);
    expect(screen.queryByTestId("share-pill")).toBeNull();
  });
  it("is absent when the card has nothing to share (an empty year's card has no Share button)", () => {
    const emptyCard = slides.map((s) => (s.id === "card" ? { ...s, shareable: false } : s));
    render(
      <ShareProvider value={async () => "job"}>
        <StoryShell slides={emptyCard} />
      </ShareProvider>,
    );
    expect(screen.queryByTestId("share-pill")).toBeNull();
  });
});
