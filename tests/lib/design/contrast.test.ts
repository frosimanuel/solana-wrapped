import { describe, expect, it } from "vitest";
import { colors, invertedColors } from "@/lib/design/tokens";

// WCAG 2.1 relative luminance and contrast ratio (https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio).
function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT = 4.5; // normal text (under 24px, or under 18.66px bold)
const LARGE_TEXT = 3; // 24px+ or 18.66px+ bold
const NON_TEXT = 3; // UI boundaries and focus indicators

describe("contrast helper", () => {
  it("matches the WCAG reference values", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
  });
});

describe("token contrast (WCAG 2.1)", () => {
  it("ink on paper, body text", () => {
    expect(contrast(colors.ink, colors.paper)).toBeGreaterThanOrEqual(TEXT);
  });

  it("ink-2 on paper, 13px meta text", () => {
    expect(contrast(colors.ink2, colors.paper)).toBeGreaterThanOrEqual(TEXT);
  });

  it("paper on ink, inverted spread text", () => {
    expect(contrast(invertedColors.text, invertedColors.background)).toBeGreaterThanOrEqual(TEXT);
  });

  // KNOWN FAILURE (3.40): ink-2 text on ink. `it.fails` passes while the token is wrong and goes red when D-020
  // fixes it, which is the cue to turn it into a plain `it`. Proposal in docs/design/a11y.md: #84807A on ink (4.81).
  it.fails("ink-2 on ink, meta text inside the inverted spread", () => {
    expect(contrast(colors.ink2, colors.ink)).toBeGreaterThanOrEqual(TEXT);
  });

  it("ink text on an accent block", () => {
    expect(contrast(colors.ink, colors.accent)).toBeGreaterThanOrEqual(TEXT);
  });

  // KNOWN FAILURE (2.92): accent block on paper. Proposal: #F84B00 (3.10 on paper, 5.39 under ink text).
  it.fails("accent block against paper, non-text boundary", () => {
    expect(contrast(colors.accent, colors.paper)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it("accent against ink in the inverted spread, non-text boundary", () => {
    expect(contrast(invertedColors.accent, invertedColors.background)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it("ink focus outline against paper, non-text", () => {
    expect(contrast(colors.ink, colors.paper)).toBeGreaterThanOrEqual(NON_TEXT);
  });

  it("paper text on accent is a forbidden pairing (fails text and large-text thresholds)", () => {
    const ratio = contrast(colors.paper, colors.accent);
    expect(ratio).toBeLessThan(TEXT);
    expect(ratio).toBeLessThan(LARGE_TEXT); // not even large text

  });

  it("rule is decorative: no requirement, ratio recorded", () => {
    expect(contrast(colors.rule, colors.paper)).toBeGreaterThan(1);
  });
});
