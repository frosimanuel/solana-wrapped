// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useScreenActive, useSettled, useSettleSignal } from "@/components/stage/use-settle";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import type { RunContext } from "@/lib/motion/transitions/types";
import { SHARED } from "@/lib/motion/beats";
import { FIELDS, type FieldName } from "@/lib/design/fields";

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


function Probe({ name }: { readonly name: string }): React.JSX.Element {
  return (
    <p data-testid={`probe-${name}`}>
      {String(useSettled())}|{String(useScreenActive())}|{useSettleSignal()}
    </p>
  );
}

const prov = { summary: "How.", entries: [{ source: "coingecko" as const, endpoint: "/x", method: "m", window: "w" }] };
// "intro", "totals" and "card" have beats in beats.ts, so a first visit has something to settle.
const ids = ["intro", "totals", "card"];
const slides: readonly StorySlide[] = ids.map((id) => ({
  id,
  title: id,
  mood: "neutral" as const,
  inverted: id === "card",
  provenance: prov,
  children: (
    <>
      <h2>{`heading ${id}`}</h2>
      <Probe name={id} />
    </>
  ),
}));

function probe(id: string): string {
  return screen.getByTestId(`probe-${id}`).textContent ?? "";
}
function finishWipe(): void {
  const last = wipes[wipes.length - 1];
  if (last === undefined) throw new Error("no wipe");
  act(() => last.options.onDone());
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

beforeEach(() => {
  wipes.length = 0;
  stubMatchMedia(false);
  window.localStorage.clear();
});
afterEach(cleanup);

describe("StoryShell v2: wipe", () => {
  it("wipes up going forward: outgoing screen stays mounted, settled, until the wipe ends", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "ArrowRight" }); // settles intro
    fireEvent.keyDown(window, { key: "ArrowRight" }); // advances
    expect(wipes).toHaveLength(1);
    expect(wipes[0]?.options.dir).toBe("fwd");
    const out = screen.getByTestId("slide-body-out");
    expect(out.textContent).toContain("heading intro");
    expect(out.getAttribute("data-settled")).toBe("true");
    expect(probe("totals")).toBe("false|false|1");
    finishWipe();
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
    expect(probe("totals")).toBe("false|true|1");
  });

  it("wipes down going back", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(wipes[1]?.options.dir).toBe("back");
  });

  it("a progress segment two away wipes once, in the direction of travel", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByRole("button", { name: "Slide 3 of 3: card" }));
    expect(wipes).toHaveLength(1);
    expect(wipes[0]?.options.dir).toBe("fwd");
    expect(screen.getByTestId("slide-body").textContent).toContain("heading card");
  });

  // Section 6: exit 250 to 300 ms first, then a 600 to 700 ms flood; the next screen's T0 is the end of both.
  it("runs exit then flood: 250 to 300 ms plus 600 to 700 ms", () => {
    expect(SHARED.exitMs).toBeGreaterThanOrEqual(250);
    expect(SHARED.exitMs).toBeLessThanOrEqual(300);
    expect(SHARED.floodMs).toBeGreaterThanOrEqual(600);
    expect(SHARED.floodMs).toBeLessThanOrEqual(700);
    expect(SHARED.floodTotalMs).toBe(SHARED.exitMs + SHARED.floodMs);
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    expect(wipes[0]?.options.durationMs).toBe(SHARED.floodTotalMs);
  });
});

describe("StoryShell v2: interrupts (motion.md 5.1)", () => {
  it("a tap while beats run settles the screen and does not advance; the next tap advances", () => {
    render(<StoryShell slides={slides} />);
    expect(probe("intro")).toBe("false|true|0");
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(screen.getByTestId("slide-body").textContent).toContain("heading intro");
    expect(probe("intro")).toBe("true|true|1");
    expect(screen.getByTestId("slide-body").getAttribute("data-settled")).toBe("true");
    expect(wipes).toHaveLength(0);
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(wipes).toHaveLength(1);
  });

  it("a tap during a wipe finishes it, settles the new screen, and does not advance", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    expect(screen.getByTestId("slide-body-out")).toBeTruthy();
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(wipes[0]?.finish).toHaveBeenCalled();
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
    expect(probe("card")).toBe("true|true|1");
    expect(wipes).toHaveLength(1);
  });

  it("Space and Enter follow the same rule as a tap", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: " " });
    expect(probe("intro")).toBe("true|true|1");
    expect(wipes).toHaveLength(0);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(wipes).toHaveLength(1);
  });

  it("End, Home, Next, segments and swipes always move, and finish a running wipe first", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    fireEvent.keyDown(window, { key: "Home" });
    expect(wipes[0]?.finish).toHaveBeenCalled();
    expect(wipes).toHaveLength(2);
    expect(wipes[1]?.options.dir).toBe("back");
    expect(screen.getAllByTestId("slide-body-out")).toHaveLength(1);
    expect(screen.getByTestId("slide-body").textContent).toContain("heading intro");
  });

  it("the signal increments on every settle tap, never goes down across screens", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByTestId("tap-next"));
    fireEvent.click(screen.getByTestId("tap-next"));
    finishWipe();
    expect(probe("totals")).toBe("false|true|1");
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(probe("totals")).toBe("true|true|2");
  });
});

describe("StoryShell v2: seen set and Replay", () => {
  it("a screen already seen mounts settled", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    finishWipe();
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    finishWipe();
    expect(screen.getByTestId("slide-body").textContent).toContain("heading intro");
    expect(probe("intro")).toBe("true|true|1");
  });

  it("Replay wipes up to slide 1 with a fresh seen set", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    finishWipe();
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    fireEvent.click(screen.getAllByRole("button", { name: "Replay" })[0] as HTMLElement);
    const last = wipes[wipes.length - 1];
    expect(last?.options.dir).toBe("fwd");
    expect(screen.getByTestId("slide-body").textContent).toContain("heading intro");
    expect(probe("intro").startsWith("false")).toBe(true);
  });
});

describe("StoryShell v2: reduced motion", () => {
  it("the OS setting cuts: no wipe, every screen mounts settled", () => {
    stubMatchMedia(true);
    render(<StoryShell slides={slides} />);
    expect(probe("intro")).toBe("true|true|0");
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(wipes).toHaveLength(0);
    expect(screen.getByTestId("slide-body").textContent).toContain("heading totals");
    expect(probe("totals")).toBe("true|true|0");
    expect(screen.queryByTestId("slide-body-out")).toBeNull();
  });

  it("the Method toggle stores sw:reduce-motion and cuts", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "i" });
    fireEvent.click(screen.getByRole("button", { name: /Motion: On/ }));
    expect(window.localStorage.getItem("sw:reduce-motion")).toBe("1");
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(wipes).toHaveLength(0);
  });

  it("when the OS says reduce the toggle reads Off by your device and is disabled", () => {
    stubMatchMedia(true);
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "i" });
    const toggle = screen.getByRole("button", { name: /Off by your device/ }) as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
  });
});

describe("StoryShell v2: chrome", () => {
  it("the current progress segment fills over 240 ms on arrival", () => {
    render(<StoryShell slides={slides} />);
    const fill = screen.getByTestId("progress-fill");
    expect(fill.getAttribute("data-m")).toBe("rule");
    expect(fill.getAttribute("style")).toContain("--dur: 240ms");
    expect(SHARED.progressFillMs).toBe(240);
  });

  it("the body can shrink (min-h-0) so the footer is never pushed off the stage, and the footer sits outside it", () => {
    render(<StoryShell slides={slides} />);
    const body = screen.getByTestId("slide-body");
    expect(body.className).toContain("min-h-0");
    expect(body.contains(screen.getByTestId("shell-footer"))).toBe(false);
  });

  it("shows the More cue only when the body overflows and is not at its end", () => {
    render(<StoryShell slides={slides} />);
    const body = screen.getByTestId("slide-body");
    const cue = screen.getByTestId("more-cue");
    expect(cue.getAttribute("data-visible")).toBe("false");
    Object.defineProperty(body, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(body, "clientHeight", { value: 500, configurable: true });
    Object.defineProperty(body, "scrollTop", { value: 0, configurable: true, writable: true });
    fireEvent.scroll(body);
    expect(cue.getAttribute("data-visible")).toBe("true");
    (body as HTMLElement).scrollTop = 500;
    fireEvent.scroll(body);
    expect(cue.getAttribute("data-visible")).toBe("false");
  });

  it("moves focus to the screen heading after a wipe ends", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    expect((document.activeElement as HTMLElement).textContent).toBe("heading card");
  });

  it("Previous and Next sit outside the stage frame; the last slide reads Replay", () => {
    render(<StoryShell slides={slides} />);
    const frame = screen.getByTestId("stage");
    const next = screen.getByRole("button", { name: "Next slide" });
    expect(frame.contains(next)).toBe(false);
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    expect(screen.getAllByRole("button", { name: "Replay" }).length).toBeGreaterThan(0);
  });

  // Rewritten for section 3: the tone follows the field. Read from FIELDS so a palette change (D-059 made every set dark)
  // cannot make this assertion stale: the tone is the incoming screen's `dark` flag, flipped at the start of the flood.
  it("the stage tone follows the incoming screen's field at the start of the flood", () => {
    const toneOf = (field: FieldName): string => (FIELDS[field].dark ? "ink" : "paper");
    render(<StoryShell slides={slides} />);
    const root = screen.getByTestId("stage-root");
    expect(root.getAttribute("data-tone")).toBe(toneOf(root.getAttribute("data-field") as FieldName));
    fireEvent.keyDown(window, { key: "End" });
    expect(root.getAttribute("data-tone")).toBe(toneOf(root.getAttribute("data-field") as FieldName));
  });
});

describe("StoryShell v2: end row on the last slide", () => {
  it("the end row follows the screen: not running during the wipe, running once it ends", () => {
    render(<StoryShell slides={slides} />);
    for (let i = 0; i < 2; i += 1) {
      fireEvent.keyDown(window, { key: "ArrowRight" }); // settles the screen
      fireEvent.keyDown(window, { key: "ArrowRight" }); // advances
      if (i === 0) finishWipe();
    }
    // Now on "card" with the wipe in progress: the end row must wait for T0, not count from its mount.
    expect(screen.getByTestId("slide-body-out")).toBeTruthy();
    const row = screen.getByTestId("end-actions");
    expect(row.getAttribute("data-run")).toBe("false");
    expect(row.getAttribute("data-settled")).toBe("false");
    finishWipe();
    expect(screen.getByTestId("end-actions").getAttribute("data-run")).toBe("true");
  });
});
