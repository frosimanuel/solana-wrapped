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
    const visuals = screen.getAllByText(/1\.4K/).filter((el) => !el.closest(".sr-only"));
    expect(visuals.length).toBeGreaterThan(0);
    for (const visual of visuals) expect(visual.closest("[aria-hidden='true']")).not.toBeNull();
  });
  it("adds a triangle glyph for gains and losses so color is never the only signal", () => {
    const { container, rerender } = render(<HeroNumber value="$900" a11yLabel="x" tone="gain" signed />);
    expect(container.textContent).toContain("▲");
    rerender(<HeroNumber value="$900" a11yLabel="x" tone="loss" signed />);
    expect(container.textContent).toContain("▼");
  });
  it("drops the typed sign when the triangle glyph carries it, so a loss never reads as a doubled sign", () => {
    const { container } = render(<HeroNumber value="-$59" a11yLabel="Loss of $59" tone="loss" signed count={false} />);
    expect(container.textContent).toContain("▼");
    expect(container.textContent).not.toContain("-$59");
  });
  it("puts the accent block behind the figure only when asked", () => {
    const { container, rerender } = render(<HeroNumber value="$900" a11yLabel="x" count={false} />);
    expect(container.querySelector(".bg-accent")).toBeNull();
    rerender(<HeroNumber value="$900" a11yLabel="x" count={false} accent />);
    expect(container.querySelector(".bg-accent")).not.toBeNull();
  });
  it("wraps a sentence at headline size instead of cropping it", () => {
    const { container } = render(<HeroNumber value="$238 behind holding SOL" a11yLabel="x" />);
    expect(container.querySelector("p")?.className).toContain("text-[40px]");
    expect(container.querySelector("p")?.className).not.toContain("whitespace-nowrap");
  });
  it("renders at display size by default and at headline size (40px) when size is headline", () => {
    const { container, rerender } = render(<HeroNumber value="$238" a11yLabel="x" />);
    expect(container.querySelector("p")?.className).toContain("text-[84px]");
    rerender(<HeroNumber value="$238" a11yLabel="x" size="headline" />);
    const cls = container.querySelector("p")?.className ?? "";
    expect(cls).toContain("text-[40px]");
    expect(cls).not.toContain("text-[84px]");
    expect(cls).toContain("font-extrabold");
    expect(cls).toContain("tabular-nums");
  });
});
