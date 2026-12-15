// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { afterEach, describe, expect, it } from "vitest";
import { HeroNumber, heroSizeFor } from "@/components/slides/HeroNumber";

afterEach(cleanup);

describe("heroSizeFor", () => {
  it("keeps display size (96px) up to 6 characters", () => {
    expect(heroSizeFor("$182K")).toBe("display");
    expect(heroSizeFor("1,284")).toBe("display");
    expect(heroSizeFor("$1,284")).toBe("display");
  });
  it("counts the triangle glyph and a percent sign as extra width, so none of them overflows 327px", () => {
    expect(heroSizeFor("$5.7K", true)).toBe("display");
    expect(heroSizeFor("$12.5K", true)).toBe("headline");
    expect(heroSizeFor("3%")).toBe("display");
    expect(heroSizeFor("Top 3%")).toBe("headline");
    expect(heroSizeFor("Top 18%")).toBe("headline");
  });
  it("steps straight down to headline (40px), with no size in between", () => {
    expect(heroSizeFor("$237.66")).toBe("headline");
    expect(heroSizeFor("$128,400")).toBe("headline");
    expect(heroSizeFor("$1,284,000,000")).toBe("headline");
  });
  it("renders a long figure on one line at headline size, never wrapped", () => {
    const { container } = render(<HeroNumber value="$237.66" a11yLabel="x" count={false} />);
    const cls = container.querySelector("p")?.className ?? "";
    expect(cls).toContain("text-headline");
    expect(cls).toContain("whitespace-nowrap");
    expect(cls).not.toMatch(/text-\[\d+px\]/);
  });
});

describe("HeroNumber", () => {
  it("hides the visual number and exposes the sentence to screen readers", () => {
    render(<HeroNumber value="+$1.4K" a11yLabel="You made 1,400 dollars on BONK" tone="gain" signed count={false} />);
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
    expect(container.querySelector("p")?.className).toContain("text-headline");
    expect(container.querySelector("p")?.className).not.toContain("whitespace-nowrap");
  });
  it("renders at display size by default and at headline size (40px) when size is headline", () => {
    const { container, rerender } = render(<HeroNumber value="$238" a11yLabel="x" />);
    expect(container.querySelector("p")?.className).toContain("text-display");
    rerender(<HeroNumber value="$238" a11yLabel="x" size="headline" />);
    const cls = container.querySelector("p")?.className ?? "";
    expect(cls).toContain("text-headline");
    expect(cls).not.toContain("text-display");
    expect(cls).toContain("font-extrabold");
    expect(cls).toContain("tabular-nums");
  });
  it("gives the accent block room for the glyphs, so the figure never overshoots it (finding 7)", () => {
    const { container } = render(<HeroNumber value="$5.7K" a11yLabel="x" count={false} accent />);
    const block = container.querySelector(".bg-accent");
    expect(block?.className).toMatch(/\bpy-\[/);
    expect(block?.className).toMatch(/\bleading-\[/);
  });
  it("keeps the sign glyph attached to the figure: sized with the number and centered on it, not floated at the baseline", () => {
    const { container } = render(<HeroNumber value="+$5.7K" a11yLabel="x" tone="gain" signed accent count={false} />);
    const glyph = Array.from(container.querySelectorAll("span")).find((el) => el.textContent === "▲");
    expect(glyph).toBeDefined();
    expect(glyph?.className).toContain("text-[0.6em]");
    expect(glyph?.className).toContain("self-center");
    expect(glyph?.className).not.toMatch(/align-\[/);
  });
});

// Wave 2 one-tap: the figure never counts up; it is the final string from the frame the screen becomes active.
describe("HeroNumber on a live screen", () => {
  it("shows the final figure, not a count, the moment the screen is active", () => {
    const { container } = render(
      <SettleProvider active>
        <HeroNumber value="Top 3%" a11yLabel="x" />
      </SettleProvider>,
    );
    const slot = container.querySelector<HTMLElement>("[aria-hidden='true']");
    expect(container.querySelector("[data-count-live]")?.textContent).toBe("Top 3%");
    expect(slot?.style.opacity).toBe("");
  });
});
