// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HeroNumber, heroSizeFor } from "@/components/slides/HeroNumber";

afterEach(cleanup);

describe("heroSizeFor", () => {
  it("keeps 72 up to 6 characters", () => {
    expect(heroSizeFor("$182K")).toBe(72);
    expect(heroSizeFor("1,284")).toBe(72);
    expect(heroSizeFor("$1,284")).toBe(72);
  });
  it("steps down to 56 then 44, never below", () => {
    expect(heroSizeFor("$12,840")).toBe(56);
    expect(heroSizeFor("$128,400")).toBe(44);
    expect(heroSizeFor("$1,284,000,000")).toBe(44);
  });
});

describe("HeroNumber", () => {
  it("hides the visual number and exposes the sentence to screen readers", () => {
    render(<HeroNumber value="+$1.4K" a11yLabel="You made 1,400 dollars on BONK" tone="gain" signed />);
    expect(screen.getByText("You made 1,400 dollars on BONK").className).toContain("sr-only");
    const visual = screen.getByText(/1\.4K/);
    expect(visual.closest("[aria-hidden='true']")).not.toBeNull();
  });
  it("adds a triangle glyph for gains and losses so color is never the only signal", () => {
    const { container, rerender } = render(<HeroNumber value="$900" a11yLabel="x" tone="gain" signed />);
    expect(container.textContent).toContain("▲");
    rerender(<HeroNumber value="$900" a11yLabel="x" tone="loss" signed />);
    expect(container.textContent).toContain("▼");
  });
});
