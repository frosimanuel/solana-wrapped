// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TAP_HINT_KEY, TapHint, resetTapHintMemory } from "@/components/slides/TapHint";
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
