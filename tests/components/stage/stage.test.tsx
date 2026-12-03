// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Band } from "@/components/stage/Band";
import { Stage } from "@/components/stage/Stage";

afterEach(cleanup);

describe("Stage", () => {
  it("renders children inside the stage frame with a Band behind by default", () => {
    render(
      <Stage>
        <p>inside</p>
      </Stage>,
    );
    const frame = screen.getByTestId("stage");
    expect(frame.textContent).toContain("inside");
    expect(screen.getByTestId("stage-root").querySelector('[data-testid="band"]')).not.toBeNull();
    expect(screen.getByTestId("stage-root").getAttribute("data-tone")).toBe("paper");
    expect(frame.getAttribute("data-inverted")).toBe("false");
  });
  it("inverted switches the tone and the dark class", () => {
    render(<Stage inverted>x</Stage>);
    expect(screen.getByTestId("stage-root").getAttribute("data-tone")).toBe("ink");
    expect(screen.getByTestId("stage").getAttribute("data-inverted")).toBe("true");
    expect(screen.getByTestId("stage-root").className).toContain("dark");
  });
  it("band={false} omits the Band", () => {
    render(<Stage band={false}>x</Stage>);
    expect(screen.queryByTestId("band")).toBeNull();
  });
});

describe("Band", () => {
  it("is decorative, static, and has three stripes", () => {
    render(<Band />);
    const band = screen.getByTestId("band");
    expect(band.getAttribute("aria-hidden")).toBe("true");
    expect(band.querySelectorAll("[data-stripe]").length).toBe(3);
    expect(band.getAttribute("data-tone")).toBe("paper");
  });
  it("takes a tone", () => {
    render(<Band tone="ink" />);
    expect(screen.getByTestId("band").getAttribute("data-tone")).toBe("ink");
  });
});
