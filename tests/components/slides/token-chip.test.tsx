// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TokenChip, fallbackHue, fallbackLetters } from "@/components/slides/TokenChip";

afterEach(cleanup);

describe("TokenChip fallback", () => {
  it("is seeded by the mint: same mint, same hue; different mints differ", () => {
    expect(fallbackHue("MintA")).toBe(fallbackHue("MintA"));
    expect(fallbackHue("MintA")).not.toBe(fallbackHue("MintB"));
    expect(fallbackHue("MintA")).toBeGreaterThanOrEqual(0);
    expect(fallbackHue("MintA")).toBeLessThan(360);
  });
  it("uses the first one or two letters of the symbol", () => {
    expect(fallbackLetters("BONK")).toBe("BO");
    expect(fallbackLetters("x")).toBe("X");
    expect(fallbackLetters("")).toBe("?");
  });
  it("shows letters when there is no logo", () => {
    render(<TokenChip symbol="WIF" mint="m1" logoUrl={null} />);
    expect(screen.getByText("WI")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });
  it("sets the fallback letters at label size (12px), not a one-off size", () => {
    const { container } = render(<TokenChip symbol="WIF" mint="m1" logoUrl={null} />);
    const letters = container.querySelector("[aria-hidden='true']");
    expect(letters?.className).toContain("text-label");
    expect(container.innerHTML).not.toContain("text-[10px]");
  });
  it("falls back to letters when the logo fails to load", () => {
    const { container } = render(<TokenChip symbol="WIF" mint="m1" logoUrl="https://example.invalid/x.png" />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("WI")).toBeTruthy();
  });
  it("always shows the symbol and marks dead tokens in words", () => {
    render(<TokenChip symbol="RUGGY" mint="m2" dead />);
    expect(screen.getByText("RUGGY")).toBeTruthy();
    expect(screen.getByText("Dead")).toBeTruthy();
  });
});

describe("TokenChip trading card (direction sections 3 and 5)", () => {
  it("is a small card: ink face, field-colored text, hard accent offset, only field variables", () => {
    const { container } = render(<TokenChip symbol="WIF" mint="m1" logoUrl={null} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain("bg-[var(--ink)]");
    expect(card.className).toContain("text-[var(--field)]");
    expect(card.className).toContain("shadow-[3px_3px_0_var(--accent)]");
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
  it("puts the monogram on an accent block with the on-accent text color, the only text allowed there", () => {
    const { container } = render(<TokenChip symbol="WIF" mint="m1" logoUrl={null} />);
    const letters = container.querySelector("[aria-hidden='true']") as HTMLElement;
    expect(letters.className).toContain("bg-[var(--accent)]");
    expect(letters.className).toContain("text-[var(--on-accent)]");
  });
  it("sets the logo on an accent frame with an explicit size", () => {
    const { container } = render(<TokenChip symbol="WIF" mint="m1" logoUrl="https://example.invalid/x.png" />);
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("width")).toBe("32");
    expect(img.className).toContain("border-[var(--accent)]");
  });
  it("keeps the old props working: className merges and dead stays a word", () => {
    const { container } = render(<TokenChip symbol="OLD" className="ml-2" dead />);
    expect((container.firstElementChild as HTMLElement).className).toContain("ml-2");
    expect(screen.getByText("Dead")).toBeTruthy();
  });
});

