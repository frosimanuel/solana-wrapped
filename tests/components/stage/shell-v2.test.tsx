// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useScreenActive, useSettled, useSettleSignal } from "@/components/stage/use-settle";
import { StoryShell, type StorySlide } from "@/components/slides/StoryShell";
import type { RunContext } from "@/lib/motion/transitions/types";
import { SHARED } from "@/lib/motion/beats";
import { CROSSFADE_MS } from "@/components/stage/crossfade";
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

  // Section 6 kept the exit-then-flood constants; R2-17 replaced the flood in the shell with an overlapping crossfade.
  it("keeps the section 6 constants, and the shell runs the crossfade instead of the flood (R2-17)", () => {
    expect(SHARED.exitMs).toBeGreaterThanOrEqual(250);
    expect(SHARED.exitMs).toBeLessThanOrEqual(300);
    expect(SHARED.floodMs).toBeGreaterThanOrEqual(600);
    expect(SHARED.floodMs).toBeLessThanOrEqual(700);
    expect(SHARED.floodTotalMs).toBe(SHARED.exitMs + SHARED.floodMs);
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    expect(wipes[0]?.options.durationMs).toBe(CROSSFADE_MS);
    expect(CROSSFADE_MS).toBeLessThan(SHARED.floodTotalMs);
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

  it("a tap during a wipe does not cut it short: the next screen waits behind it", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.click(screen.getByTestId("tap-next"));
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(wipes).toHaveLength(1);
    fireEvent.click(screen.getByTestId("tap-next"));
    expect(wipes[0]?.finish).not.toHaveBeenCalled();
    expect(screen.getByTestId("slide-body-out").textContent).toContain("heading intro");
    expect(wipes).toHaveLength(1);
    finishWipe();
    expect(wipes).toHaveLength(2);
    expect(wipes[1]?.options.dir).toBe("fwd");
    expect(screen.getByTestId("slide-body").textContent).toContain("heading card");
    expect(screen.getByTestId("slide-body-out").textContent).toContain("heading totals");
  });

  it("Space and Enter follow the same rule as a tap", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: " " });
    expect(probe("intro")).toBe("true|true|1");
    expect(wipes).toHaveLength(0);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(wipes).toHaveLength(1);
  });

  it("End, Home, Next, segments and swipes always move; during a wipe the newest one waits for it", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    fireEvent.keyDown(window, { key: "Home" });
    expect(wipes[0]?.finish).not.toHaveBeenCalled();
    expect(wipes).toHaveLength(1);
    finishWipe();
    expect(wipes).toHaveLength(2);
    expect(wipes[1]?.options.dir).toBe("back");
    expect(screen.getAllByTestId("slide-body-out")).toHaveLength(1);
    expect(screen.getByTestId("slide-body").textContent).toContain("heading intro");
  });

  it("the leaving screen is the same node the reader was on, not a fresh copy", () => {
    render(<StoryShell slides={slides} />);
    const live = screen.getByTestId("slide-body");
    fireEvent.keyDown(window, { key: "End" });
    expect(screen.getByTestId("slide-body-out")).toBe(live);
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

  it("going back lands on a segment that stays full: it does not empty and fill again", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    expect(screen.getByTestId("progress-fill").getAttribute("data-m")).toBe("rule");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByTestId("progress-fill").getAttribute("data-m")).toBeNull();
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

  it("the More cue fades from transparent and has no solid fill, so no dark strip shows behind it (PL2)", () => {
    render(<StoryShell slides={slides} />);
    const cue = screen.getByTestId("more-cue");
    expect(cue.className).not.toContain("bg-[color:var(--field)]");
    expect(cue.className).not.toContain("bg-gradient-to-t");
    // A soft pill that fades on every side (radial), not a band with a flat bottom edge.
    expect(cue.style.background).toContain("radial-gradient");
    expect(cue.style.background).toContain("transparent");
    expect(cue.className).toContain("h-8");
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

  // Clause (K0b): EndRow owns Replay, so the outside nav shows no Replay of its own on the last slide.
  it("the outside nav renders no Replay on the last slide (no duplicate)", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    const frame = screen.getByTestId("stage");
    const outside = screen.getAllByRole("button", { name: "Replay" }).filter((b) => !frame.contains(b));
    expect(outside.length).toBe(0);
    expect(screen.queryByRole("button", { name: "Next slide" })).toBeNull();
  });

  // Jitter lane (2026-12-09): the outside nav is a centered row, so dropping Next on the last slide slid Previous sideways
  // by 30 px at 1280. An invisible, aria-hidden "Next" keeps the row's width.
  it("on the last slide an invisible placeholder keeps Next's place, so Previous does not move", () => {
    render(<StoryShell slides={slides} />);
    const outside = screen.getByTestId("stage-outside");
    expect(outside.children).toHaveLength(2);
    fireEvent.keyDown(window, { key: "End" });
    finishWipe();
    expect(outside.children).toHaveLength(2);
    const placeholder = outside.children[1] as HTMLElement;
    expect(placeholder.tagName).not.toBe("BUTTON");
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    expect(placeholder.className).toContain("invisible");
    expect(placeholder.textContent).toBe("Next");
  });

  // Clause (K0b, handoff item 1): the slide body spans the whole stage, behind the chrome, and pads past it with CSS vars.
  it("the screen layer is absolute edge to edge and pads past the chrome by CSS variables", () => {
    render(<StoryShell slides={slides} />);
    const layer = screen.getByTestId("screen-layer");
    expect(layer.className).toContain("absolute");
    expect(layer.className).toContain("inset-0");
    expect(screen.getByTestId("slide-body").className).toContain("var(--chrome-top");
    expect(screen.getByTestId("slide-body").className).toContain("var(--chrome-bottom");
  });

  // Clause (K0b, coordinator): a scrolling body stops above the footer controls (SharePill, EndRow, band) instead of
  // running under them, so a footnote can never overlap the pill. Text is not shrunk: the box is clipped and scrolls.
  it("a body whose text runs under the footer reserves the footer height; a short one does not", () => {
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const bottom = this.tagName === "P" ? 700 : 0;
      return { top: 0, bottom, left: 0, right: 0, width: 0, height: bottom, x: 0, y: 0, toJSON: () => ({}) };
    });
    try {
      render(<StoryShell slides={slides} />);
      const body = screen.getByTestId("slide-body");
      expect(body.getAttribute("data-reserve-foot")).toBe("true");
      expect(body.style.bottom).toContain("var(--chrome-bottom");
      // PL2: the scroll area pads its bottom by the More cue height (3rem), so the cue never covers the last line.
      expect(body.className).toContain("pb-12");
    } finally {
      rect.mockRestore();
      ch.mockRestore();
    }
    cleanup();
    render(<StoryShell slides={slides} />);
    const short = screen.getByTestId("slide-body");
    expect(short.getAttribute("data-reserve-foot")).toBe("false");
    expect(short.style.bottom).toBe("");
  });

  // Fallback-video capture (2026-12-15): on the card screen, scrolled to the handoff block, the card's "THE ONE THAT GOT
  // AWAY / 12x" slid under the segment bar and the close link. A scrolling body starts below the top chrome too, with a
  // 1rem pad, so at scroll 0 its first line sits where the free body's padding put it and scrolled text is clipped at the
  // bar's edge (a 12 px fade in stage.css). A body that fits still spans the stage behind the chrome.
  it("a body that scrolls starts below the top chrome; one that fits still spans the whole stage", () => {
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const bottom = this.tagName === "P" ? 700 : 0;
      return { top: 0, bottom, left: 0, right: 0, width: 0, height: bottom, x: 0, y: 0, toJSON: () => ({}) };
    });
    try {
      render(<StoryShell slides={slides} />);
      const body = screen.getByTestId("slide-body");
      expect(body.getAttribute("data-reserve-foot")).toBe("true");
      expect(body.style.top).toContain("var(--chrome-top");
      expect(body.className).toContain("pt-4");
      expect(body.className).not.toContain("var(--chrome-top");
    } finally {
      rect.mockRestore();
      ch.mockRestore();
    }
    cleanup();
    render(<StoryShell slides={slides} />);
    const short = screen.getByTestId("slide-body");
    expect(short.style.top).toBe("");
    expect(short.className).toContain("pt-[calc(var(--chrome-top,0px)+1rem)]");
    const css = readFileSync(join(process.cwd(), "components/stage/stage.css"), "utf8");
    expect(css).toMatch(/\[data-testid="slide-body"\]\[data-reserve-foot="true"\]\s*\{\s*mask-image: linear-gradient\(to bottom, transparent, #000 12px\)/);
  });

  // The measure reads content from the layer's top: once a reserving body moves down by the chrome height, a measure from
  // the body's own top read the content that much shorter, dropped the reservation, and the two states flipped forever.
  it("keeps the reservation once the body has moved below the top chrome", () => {
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const reservedBody = this.getAttribute("data-testid") === "slide-body" && this.getAttribute("data-reserve-foot") === "true";
      const top = reservedBody ? 52 : 0;
      const bottom = this.tagName === "P" ? 640 : top;
      return { top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) };
    });
    try {
      render(<StoryShell slides={slides} />);
      const body = screen.getByTestId("slide-body");
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      expect(body.getAttribute("data-reserve-foot")).toBe("true");
    } finally {
      rect.mockRestore();
      ch.mockRestore();
    }
  });

  // Layout lane (2026-12-09): the quiz reserves its answer in an invisible, aria-hidden copy, and the receipt's torn edge is
  // padding under its last row. Both ran under the share pill and the footer at 1280x800 and 375x812 because the measure
  // skipped aria-hidden text and only read text boxes. `data-keep-clear` marks a box that must never sit under the footer.
  it("a data-keep-clear box counts as content even when aria-hidden or textless", () => {
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const bottom = this.hasAttribute("data-keep-clear") ? 700 : 0;
      return { top: 0, bottom, left: 0, right: 0, width: 0, height: bottom, x: 0, y: 0, toJSON: () => ({}) };
    });
    const reserved: StorySlide = {
      ...(slides[0] as StorySlide),
      children: (
        <>
          <h2>heading</h2>
          <div aria-hidden="true" data-keep-clear="" className="invisible">
            <p>hidden answer</p>
          </div>
        </>
      ),
    };
    try {
      render(<StoryShell slides={[reserved]} />);
      expect(screen.getByTestId("slide-body").getAttribute("data-reserve-foot")).toBe("true");
    } finally {
      rect.mockRestore();
      ch.mockRestore();
    }
  });

  // Review 5 (375x667): text a few px under the footer did not scroll until the footer space was reserved; the measure
  // before that said "at the end" and nothing measured again, so MORE never showed.
  it("a small overflow under the footer shows MORE once the footer space is reserved", () => {
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const sh = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.getAttribute("data-reserve-foot") === "true" ? 640 : 600;
    });
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const bottom = this.tagName === "P" ? 620 : 0;
      return { top: 0, bottom, left: 0, right: 0, width: 0, height: bottom, x: 0, y: 0, toJSON: () => ({}) };
    });
    try {
      render(<StoryShell slides={slides} />);
      expect(screen.getByTestId("slide-body").getAttribute("data-reserve-foot")).toBe("true");
      expect(screen.getByTestId("more-cue").getAttribute("data-visible")).toBe("true");
    } finally {
      rect.mockRestore();
      sh.mockRestore();
      ch.mockRestore();
    }
  });

  // Layout lane: the measure ran once, when the index changed, while the incoming screen was still under the flood. On the
  // quiz at 1280x800 the body overflowed by 85 px and the More cue never showed. It measures again when the transition ends.
  it("measures the More cue again when the transition ends", () => {
    render(<StoryShell slides={slides} />);
    fireEvent.keyDown(window, { key: "End" });
    const body = screen.getByTestId("slide-body");
    Object.defineProperty(body, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(body, "clientHeight", { value: 500, configurable: true });
    Object.defineProperty(body, "scrollTop", { value: 0, configurable: true, writable: true });
    expect(screen.getByTestId("more-cue").getAttribute("data-visible")).toBe("false");
    finishWipe();
    expect(screen.getByTestId("more-cue").getAttribute("data-visible")).toBe("true");
  });

  // Layout lane (2026-12-09): the More cue was drawn over the What-if footnote at 1280x800. While it shows over a body that
  // stops above the footer, the body's last strip fades out under it (a static mask, nothing animates), so the word never
  // sits on readable text. At the end of the scroll the fade goes and pb-12 keeps the last line clear.
  it("while More shows over a reserved body, the body fades out under the cue; at the end it does not", () => {
    const ch = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const bottom = this.tagName === "P" ? 700 : 0;
      return { top: 0, bottom, left: 0, right: 0, width: 0, height: bottom, x: 0, y: 0, toJSON: () => ({}) };
    });
    try {
      render(<StoryShell slides={slides} />);
      const body = screen.getByTestId("slide-body");
      Object.defineProperty(body, "scrollHeight", { value: 1000, configurable: true });
      Object.defineProperty(body, "scrollTop", { value: 0, configurable: true, writable: true });
      fireEvent.scroll(body);
      expect(screen.getByTestId("more-cue").getAttribute("data-visible")).toBe("true");
      expect(body.getAttribute("data-fade-foot")).toBe("true");
      body.scrollTop = 400;
      fireEvent.scroll(body);
      expect(body.getAttribute("data-fade-foot")).toBe("false");
    } finally {
      rect.mockRestore();
      ch.mockRestore();
    }
    const css = readFileSync(join(process.cwd(), "components/stage/stage.css"), "utf8");
    expect(css).toMatch(/\[data-fade-foot="true"\]\s*\{[^}]*mask-image:\s*linear-gradient/);
  });

  // Clause (K0b): StoryShell passes the next slide's field to Backdrop so its plates are preloaded.
  it("preloads the next slide's aura plates through nextField", () => {
    const made: string[] = [];
    class FakeImage {
      set src(value: string) {
        made.push(value);
      }
    }
    vi.stubGlobal("Image", FakeImage);
    try {
      render(<StoryShell slides={[{ ...(slides[0] as StorySlide), field: "night" }, { ...(slides[1] as StorySlide), field: "sky" }]} />);
      expect(made.some((src) => src.includes("sky-"))).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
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
  it("the end row comes in with the card and has no separate staging delay", () => {
    render(<StoryShell slides={slides} />);
    for (let i = 0; i < 2; i += 1) {
      fireEvent.keyDown(window, { key: "ArrowRight" }); // settles the screen
      fireEvent.keyDown(window, { key: "ArrowRight" }); // advances
      if (i === 0) finishWipe();
    }
    // The footer is already rendered during the existing transition to the card.
    expect(screen.getByTestId("slide-body-out")).toBeTruthy();
    const row = screen.getByTestId("end-actions");
    expect(row.hasAttribute("data-run")).toBe(false);
    expect(row.textContent).toContain("Replay");
    finishWipe();
    expect(screen.getByTestId("end-actions")).toBe(row);
  });
});
