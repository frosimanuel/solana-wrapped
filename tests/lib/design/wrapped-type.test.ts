import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { heroFit, heroSizePx, wrappedChrome, wrappedType } from "@/lib/design/tokens";

// docs/design/wrapped-direction.md section 4.
describe("wrapped type tokens", () => {
  it("pins the section 4 table", () => {
    expect(wrappedType.hero).toMatchObject({ family: "anton", lineHeight: 0.85, maxPx: 240, floorPx: 96, floorShortPx: 88, charWidthEm: 0.47, gutterPx: 48, maxSvh: 30, padBottomEm: 0.14 });
    expect(wrappedType.headline).toMatchObject({ family: "bricolage", weight: 800, sizePx: 36, sizeShortPx: 32, sizeFromTabletPx: 44, lineHeight: 1, trackingEm: -0.02 });
    expect(wrappedType.displayWord).toMatchObject({ family: "anton", uppercase: true, minPx: 56, maxPx: 72 });
    expect(wrappedType.row).toMatchObject({ weight: 600, sizePx: 22, numeralFamily: "space-mono", numeralWeight: 700, numeralSizePx: 28, ruleWidthPx: 2, ruleOpacity: 0.2 });
    expect(wrappedType.sentence).toMatchObject({ weight: 400, sizePx: 17, lineHeight: 1.3 });
    expect(wrappedType.tag).toMatchObject({ family: "space-mono", weight: 700, sizePx: 11, uppercase: true, trackingEm: 0.08 });
    expect(wrappedType.body).toMatchObject({ weight: 400, sizePx: 16, minPx: 14 });
    expect(wrappedType.footer).toMatchObject({ family: "space-mono", weight: 400, sizePx: 11, minPx: 11 });
  });

  it("heroFit builds the section 4 expression", () => {
    expect(heroFit(3)).toBe("min(240px, 30svh, max(var(--hero-floor, 96px), (100cqi - 48px) / (3 * 0.47)))");
    expect(heroFit(9)).toBe("min(240px, 30svh, max(var(--hero-floor, 96px), (100cqi - 48px) / (9 * 0.47)))");
  });

  it("pins the chrome contract: one 24px margin, tag top-left, attribution at the bottom", () => {
    expect(wrappedChrome).toEqual({ marginPx: 24, tag: "top-left", attribution: "bottom" });
    expect(wrappedType.hero.gutterPx).toBe(2 * wrappedChrome.marginPx);
  });

  it("a short hero fits 375x667 and 375x812 inside the margins and under the height cap", () => {
    for (const [vw, vh] of [[375, 667], [375, 812]] as const) {
      const px = heroSizePx(2, vw, vh);
      expect(px).toBeLessThanOrEqual(0.3 * vh);
      // Anton glyphs are about 0.47em wide: "14" plus both margins stays inside the viewport.
      expect(2 * 0.47 * px + 2 * wrappedChrome.marginPx).toBeLessThanOrEqual(vw);
    }
    expect(heroSizePx(2, 375, 667)).toBeLessThan(heroSizePx(2, 375, 812));
  });

  it("a long number still takes the floor (never below 88 on a short screen, 96 otherwise)", () => {
    expect(heroSizePx(9, 375, 812)).toBe(96);
    expect(heroSizePx(9, 375, 667)).toBe(88);
  });

  it("heroFit rejects a non-positive count", () => {
    expect(() => heroFit(0)).toThrow();
  });
});

describe("globals.css type utilities", () => {
  const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
  it.each(["type-hero", "type-headline", "type-display-word", "type-row", "type-row-num", "type-sentence", "type-tag", "type-body", "type-footer"])(
    ".%s exists",
    (name) => {
      expect(css).toContain(`.${name}`);
    },
  );
  it("type-hero reads --hero-chars with the heroFit formula and the short-screen floor", () => {
    expect(css).toMatch(/\.type-hero\s*\{[^}]*30svh[^}]*100cqi - 48px[^}]*var\(--hero-chars[^}]*0\.47/);
    expect(css).toContain("--hero-floor: 88px");
    expect(css).toContain("max-height: 699.98px");
  });
  // Rewritten by lane B9: the old pin required the feTurbulence data URI. Replaced by D-051 item 4 (the grain is the
  // generated tileable texture); the z-index 0 and no-input parts are kept, the rest is in backdrop-texture.test.tsx.
  it("grain is the generated tileable texture at z-index 0 and never intercepts input", () => {
    expect(css).toMatch(/\.field::after\s*\{[^}]*url\("\/textures\/grain-fine\.webp"\)/);
    expect(css).toMatch(/\.field::after\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.field::after\s*\{[^}]*z-index:\s*0/);
  });
});
