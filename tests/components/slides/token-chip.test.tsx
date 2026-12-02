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
