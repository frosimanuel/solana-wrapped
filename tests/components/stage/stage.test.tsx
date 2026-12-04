// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Backdrop } from "@/components/stage/Backdrop";
import { Stage } from "@/components/stage/Stage";
import { DEPRECATED_ALIASES, FIELDS } from "@/lib/design/fields";

afterEach(cleanup);

// Rewritten from the old Band tests. Clauses: wrapped-direction.md invariant 1 (the field owns the viewport, no side
// band), section 3 (data-field, one field per screen) and section 6 (flood).
describe("Stage", () => {
  it("renders children in the frame over a Backdrop, with no Band (invariant 1)", () => {
    render(
      <Stage>
        <p>inside</p>
      </Stage>,
    );
    expect(screen.getByTestId("stage").textContent).toContain("inside");
    const root = screen.getByTestId("stage-root");
    expect(root.querySelector('[data-testid="backdrop"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="band"]')).toBeNull();
  });
  it("carries data-field and the tone of that field (D-059: every field is dark)", () => {
    render(<Stage field="sun">x</Stage>);
    const root = screen.getByTestId("stage-root");
    expect(root.getAttribute("data-field")).toBe("sun");
    expect(root.getAttribute("data-tone")).toBe("ink");
    expect(root.className).toContain("dark");
  });
  it("puts the dark scope on the root for night", () => {
    render(<Stage field="night">x</Stage>);
    expect(screen.getByTestId("stage-root").getAttribute("data-tone")).toBe("ink");
    expect(screen.getByTestId("stage-root").className).toContain("dark");
  });
  it("sets data-paused and data-reduced-motion on the root (section 7)", () => {
    render(
      <Stage paused reducedMotion>
        x
      </Stage>,
    );
    const root = screen.getByTestId("stage-root");
    expect(root.getAttribute("data-paused")).toBe("true");
    expect(root.getAttribute("data-reduced-motion")).toBe("true");
  });
  it("accepts the deprecated inverted and band props and ignores them", () => {
    render(
      <Stage field="sun" inverted band={false}>
        x
      </Stage>,
    );
    expect(screen.getByTestId("stage-root").getAttribute("data-tone")).toBe("ink");
    expect(screen.getByTestId("backdrop")).not.toBeNull();
  });
});

describe("Backdrop", () => {
  it("is decorative, owns the field and renders no candles at rest", () => {
    render(<Backdrop field="coral" />);
    const el = screen.getByTestId("backdrop");
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.getAttribute("data-field")).toBe("coral");
    expect(el.getAttribute("data-flood")).toBe("none");
    expect(el.className).toContain("field");
    expect(screen.queryByTestId("flood")).toBeNull();
  });
  it("floods with an aura bloom in the destination's base, at most 40 layers (D-059, section 6)", () => {
    render(<Backdrop field="mint" flood={{ dir: "fwd", from: "coral", id: 1 }} />);
    const backdrop = screen.getByTestId("backdrop");
    expect(backdrop.querySelectorAll("[data-candle]").length).toBe(0);
    expect(backdrop.querySelector('[data-testid="bloom"]')).not.toBeNull();
    expect(backdrop.querySelectorAll("*").length).toBeLessThanOrEqual(40);
    expect(backdrop.getAttribute("data-field")).toBe("coral");
    expect(backdrop.getAttribute("data-target-field")).toBe("mint");
    // D-052: mint is a deprecated alias, so the flood base is whatever the unified field it aliases says (no pinned hex).
    const hex = FIELDS[DEPRECATED_ALIASES.mint].field;
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");
    const flood = screen.getByTestId("flood") as HTMLElement;
    expect(flood.style.background.toLowerCase()).toMatch(new RegExp(`${hex.toLowerCase()}|rgb\\(${rgb}\\)`));
  });
  it("marks the flood direction, down from the top on back (D-042)", () => {
    render(<Backdrop field="sun" flood={{ dir: "back", from: "coral", id: 2 }} />);
    expect(screen.getByTestId("backdrop").getAttribute("data-flood")).toBe("back");
    expect(screen.getByTestId("flood").getAttribute("data-dir")).toBe("back");
  });
  it("renders the same bloom plates for the same destination", () => {
    const plates = (): string[] => {
      const { unmount } = render(<Backdrop field="pink" flood={{ dir: "fwd", from: "mint", id: 3 }} />);
      const out = Array.from(screen.getByTestId("bloom").querySelectorAll("img")).map((img) => img.getAttribute("src") ?? "");
      unmount();
      return out;
    };
    expect(plates()).toEqual(plates());
    expect(plates().length).toBe(2);
  });
});
