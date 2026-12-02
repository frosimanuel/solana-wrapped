import { describe, expect, it } from "vitest";
import {
  buttonHeightPx,
  colors,
  displayMaxPx,
  fontFamily,
  fontWeights,
  gutter,
  invertedColors,
  radius,
  ruleWidthPx,
  spacingSteps,
  typeScale,
} from "@/lib/design/tokens";

describe("design tokens (docs/design/style.md)", () => {
  it("pins the five colors", () => {
    expect(colors).toEqual({ paper: "#F4F1EA", ink: "#111111", ink2: "#6B6862", rule: "#D8D3C8", accent: "#FF4F00" });
  });

  it("pins the inverted set", () => {
    expect(invertedColors).toEqual({ background: "#111111", text: "#F4F1EA", rule: "#3A3834", accent: "#FF4F00" });
  });

  it("uses one family with three weights", () => {
    expect(fontFamily).toBe("Bricolage Grotesque");
    expect(fontWeights).toEqual({ regular: 400, semibold: 600, extrabold: 800 });
  });

  it("pins the type scale", () => {
    expect(typeScale.display).toEqual({ sizePx: 96, lineHeight: 0.9, trackingEm: -0.03, weight: 800, uppercase: false });
    expect(typeScale.headline).toEqual({ sizePx: 40, lineHeight: 1.0, trackingEm: -0.02, weight: 800, uppercase: false });
    expect(typeScale.body).toEqual({ sizePx: 17, lineHeight: 1.5, trackingEm: 0, weight: 400, uppercase: false });
    expect(typeScale.label).toEqual({ sizePx: 12, lineHeight: 1.2, trackingEm: 0.08, weight: 600, uppercase: true });
    expect(typeScale.meta).toEqual({ sizePx: 13, lineHeight: 1.4, trackingEm: 0, weight: 400, uppercase: false });
    expect(displayMaxPx).toBe(128);
  });

  it("pins spacing, gutter, radius, rule and button height", () => {
    expect(spacingSteps).toEqual([4, 8, 12, 16, 24, 32, 48, 64, 96, 128]);
    expect(gutter).toEqual({ mobilePx: 24, fromTabletPx: 48, tabletBreakpointPx: 768 });
    expect(radius).toBe(0);
    expect(ruleWidthPx).toBe(1);
    expect(buttonHeightPx).toBe(48);
  });

  it("keeps every spacing step on the 4px grid", () => {
    for (const step of spacingSteps) expect(step % 4).toBe(0);
  });
});
