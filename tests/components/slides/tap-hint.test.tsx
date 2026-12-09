// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DESKTOP_HINT_CLASS, TAP_HINT_KEY, TOUCH_HINT_CLASS, TapHint, resetTapHintMemory } from "@/components/slides/TapHint";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { BEATS } from "@/lib/motion";

beforeEach(() => {
  resetTapHintMemory();
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function hint(container: HTMLElement): HTMLElement | null {
  return container.querySelector("[data-testid=tap-hint]");
}

describe("TapHint (lane F8, motion.md 3.2)", () => {
  it("renders staged at hintStartMs from beats.ts, not a literal", () => {
    const { container } = render(<TapHint />);
    const el = hint(container);
    expect(el).not.toBeNull();
    expect(el?.getAttribute("data-m")).toBe("fade");
    expect(el?.style.getPropertyValue("--d")).toBe(String(BEATS.intro.hintStartMs));
    expect(BEATS.intro.hintStartMs).toBe(3000);
  });

  it("carries touch copy and desktop copy in two spans, no JS switch", () => {
    const { container } = render(<TapHint />);
    expect(container.textContent).toContain("Tap to continue");
    expect(container.textContent).toContain("Click or press → to continue");
    expect(container.textContent).not.toMatch(/spotify/i);
  });

  // R2-18: a 375 px screen said "Click or press" because its browser reported a fine pointer. The desktop line now also
  // needs a desktop-width screen; a coarse pointer, no hover or a phone width all read "Tap to continue".
  it("says Tap on touch and on phone widths; Click only with hover, a fine pointer and 768 px or more", () => {
    const query = "[@media(hover:hover)_and_(pointer:fine)_and_(min-width:768px)]";
    expect(TOUCH_HINT_CLASS).toBe(`inline ${query}:hidden`);
    expect(DESKTOP_HINT_CLASS).toBe(`hidden ${query}:inline`);
    const { container } = render(<TapHint />);
    const touch = container.querySelector('[data-hint="touch"]');
    const desktop = container.querySelector('[data-hint="desktop"]');
    expect(touch?.textContent).toBe("Tap to continue");
    expect(touch?.className).toBe(TOUCH_HINT_CLASS);
    expect(desktop?.textContent).toBe("Click or press → to continue");
    expect(desktop?.className).toBe(DESKTOP_HINT_CLASS);
    // Shown by default (touch first): the desktop line is hidden unless the whole desktop query matches.
    expect(touch?.className.startsWith("inline ")).toBe(true);
    expect(desktop?.className.startsWith("hidden ")).toBe(true);
  });

  it("renders nothing when the flag is already set", () => {
    window.localStorage.setItem(TAP_HINT_KEY, "1");
    const { container } = render(<TapHint />);
    expect(hint(container)).toBeNull();
  });

  it("sets the flag when the screen goes inactive after being active", () => {
    const ui = (active: boolean): React.JSX.Element => (
      <SettleProvider active={active}>
        <TapHint />
      </SettleProvider>
    );
    const { container, rerender } = render(ui(true));
    expect(window.localStorage.getItem(TAP_HINT_KEY)).toBeNull();
    rerender(ui(false));
    expect(window.localStorage.getItem(TAP_HINT_KEY)).toBe("1");
    expect(hint(container)).toBeNull();
  });

  it("sets the flag when it mounts as the outgoing copy (already inactive)", () => {
    render(
      <SettleProvider active={false} settled>
        <TapHint />
      </SettleProvider>,
    );
    expect(window.localStorage.getItem(TAP_HINT_KEY)).toBe("1");
  });

  it("survives throwing storage and still shows the hint", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const ui = (active: boolean): React.JSX.Element => (
      <SettleProvider active={active}>
        <TapHint />
      </SettleProvider>
    );
    const { container, rerender } = render(ui(true));
    expect(hint(container)).not.toBeNull();
    expect(() => act(() => rerender(ui(false)))).not.toThrow();
  });

  it("settled and first visit: visible at once, no fade", () => {
    const { container } = render(
      <SettleProvider settled>
        <TapHint />
      </SettleProvider>,
    );
    const el = hint(container);
    expect(el).not.toBeNull();
    expect(el?.hasAttribute("data-m")).toBe(false);
  });
});

// Lane RS1b: the hint is absolute at the bottom of the Intro column, so a column that ends in a body line (the teaser)
// put "Tap to continue" on top of it at 375 (28K7). The column keeps its own strip free for the hint, and the art is
// masked clear across the middle (D-059).
describe("Intro keeps the hint strip and the calm middle (RS1b)", () => {
  it("reserves the hint strip under the last line when the CTA is empty, and not when the CTA is shown", async () => {
    const { IntroSlide, HINT_RESERVE_CLASS } = await import("@/components/slides/IntroSlide");
    const { toSlideViewModel } = await import("@/lib/slides/view-model");
    const { reportSchema } = await import("@/lib/report/types");
    const fx = (await import("@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json")).default;
    const report = reportSchema.parse(fx);
    const base = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "intro") as import("@/lib/slides/view-model").IntroSlide;
    if (base.data === null) throw new Error("fixture has no intro data");
    const noCta = { ...base, data: { ...base.data, hook: null } };
    const a = render(<IntroSlide view={noCta} />);
    expect(a.container.firstElementChild?.className).toContain(HINT_RESERVE_CLASS);
    expect(hint(a.container)).not.toBeNull();
    cleanup();
    const withCta = render(<IntroSlide view={base} />);
    expect(withCta.container.firstElementChild?.className).not.toContain(HINT_RESERVE_CLASS);
  });

  it("masks the intro art clear across the middle", async () => {
    const { ART_EDGE_MASK } = await import("@/components/slides/art-edge");
    expect(ART_EDGE_MASK).toMatch(/transparent 6\d%/);
  });
});

describe("Trades and Totals art stays off the text (RS1b)", () => {
  it("masks every hero art layer with the shared edge style", async () => {
    const { ART_EDGE_STYLE } = await import("@/components/slides/art-edge");
    expect(String(ART_EDGE_STYLE.maskImage)).toContain("transparent 62%");
    expect(ART_EDGE_STYLE.maskComposite).toBe("intersect");
  });
});
