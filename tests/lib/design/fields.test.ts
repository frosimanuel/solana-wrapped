import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ACCENT_TEXT_ON_FIELD,
  DEPRECATED_ALIASES,
  END_FIELD,
  FIELDS,
  GLOWS,
  LANDING_FIELD,
  LOADING_FIELD,
  PAPER,
  PREFERRED_FIELD,
  SLIDE_FIELD,
  SLIDE_ORDER,
  UNIFIED_FIELDS,
  type FieldName,
  type SlideFieldKey,
} from "@/lib/design/fields";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { contrast } from "./wcag";

// Every ratio below is computed from the tokens in lib/design/fields.ts (no hard-coded hexes or ratios), so the art
// pick can retune a color, F6 included, without touching this file. Only the pass/fail floor is pinned.
const NAMES = Object.keys(FIELDS) as FieldName[];

function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  if (max === r) return (60 * (((g - b) / d) % 6) + 360) % 360;
  if (max === g) return 60 * ((b - r) / d + 2);
  return 60 * ((r - g) / d + 4);
}
function saturation(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
}
/** Green or yellow-green (lime included) with real color: hue 65 to 170 degrees. */
function isGreen(hex: string): boolean {
  const h = hue(hex);
  return saturation(hex) > 0.25 && h >= 65 && h <= 170;
}

describe("field contrast (WCAG 2.x), computed from the tokens", () => {
  it.each(NAMES)("ink on %s is at least 4.5", (name) => {
    const f = FIELDS[name];
    expect(contrast(f.ink, f.field)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NAMES)("onAccent on accent for %s is at least 4.5 where non-null", (name) => {
    const f = FIELDS[name];
    if (f.onAccent === null) return;
    expect(contrast(f.onAccent, f.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NAMES)("ink on both glow shades of %s is at least 4.5", (name) => {
    const f = FIELDS[name];
    expect(contrast(f.ink, GLOWS[name].a)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(f.ink, GLOWS[name].b)).toBeGreaterThanOrEqual(4.5);
  });

  it("accent text on its field passes 4.5 and only night and ultraviolet have it", () => {
    expect(Object.keys(ACCENT_TEXT_ON_FIELD).sort()).toEqual(["night", "ultraviolet"]);
    for (const name of Object.keys(ACCENT_TEXT_ON_FIELD) as FieldName[]) {
      expect(contrast(ACCENT_TEXT_ON_FIELD[name] as string, FIELDS[name].field)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("no green anywhere the deck can resolve (D-052)", () => {
  it("the detector flags the old mint and the lime, and passes the F6 default", () => {
    expect(isGreen("#14D9A0")).toBe(true);
    expect(isGreen("#D8FF3D")).toBe(true);
    expect(isGreen("#6EC6F5")).toBe(false);
  });

  it.each(NAMES)("%s has no green field and no green glow, deprecated aliases included", (name) => {
    expect(isGreen(FIELDS[name].field)).toBe(false);
    expect(isGreen(GLOWS[name].a)).toBe(false);
    expect(isGreen(GLOWS[name].b)).toBe(false);
  });

  it("lime survives only as an accent on night and ultraviolet, never as a field", () => {
    const limes = NAMES.filter((n) => [FIELDS[n].field, FIELDS[n].accent, FIELDS[n].accent2].includes("#D8FF3D"));
    expect(limes.sort()).toEqual(["night", "ultraviolet"]);
  });

  it("every slot of PREFERRED_FIELD and the screens outside the deck resolve to a unified field", () => {
    const unified: readonly string[] = UNIFIED_FIELDS;
    for (const field of [...Object.values(PREFERRED_FIELD), LANDING_FIELD, LOADING_FIELD, END_FIELD]) {
      expect(unified).toContain(field);
    }
  });

  it("the deprecated aliases resolve to the unified fields they name", () => {
    expect(FIELDS.mint).toBe(FIELDS[DEPRECATED_ALIASES.mint]);
    expect(FIELDS.lime).toBe(FIELDS[DEPRECATED_ALIASES.lime]);
  });

  it("F6 is one token: the sky field and the mint alias share it", () => {
    expect(FIELDS.sky.field).toBe(FIELDS.mint.field);
  });
});

describe("receipt paper", () => {
  it("is the cream and the sun ink on it passes 4.5", () => {
    expect(PAPER).toBe("#FFF3C4");
    expect(contrast(FIELDS.sun.ink, PAPER)).toBeGreaterThanOrEqual(4.5);
  });
  it("--receipt-paper in globals.css equals PAPER (--paper is taken by the old look)", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    expect(css).toMatch(new RegExp(`:root\\s*\\{[^}]*--receipt-paper:\\s*${PAPER};`, "i"));
  });
});

describe("neighbor fields (section 2, invariant 10)", () => {
  it("SLIDE_FIELD is PREFERRED_FIELD", () => {
    expect(SLIDE_FIELD).toBe(PREFERRED_FIELD);
  });

  // Totals and card both prefer sun (wave-c.md 2.2, card provisional). Every real deck has intro, totals and card, so
  // the only subset where they touch is intro, totals, card with every middle screen skipped; V1's assignFields
  // re-runs the neighbor rule after skips. Every other order-preserving subset must already differ.
  it("every order-preserving subset of the deck has different adjacent preferred fields, except the bare deck", () => {
    const n = SLIDE_ORDER.length;
    expect(n).toBe(7);
    const conflicts: string[] = [];
    for (let mask = 1; mask < 1 << n; mask += 1) {
      const subset = SLIDE_ORDER.filter((_, i) => (mask & (1 << i)) !== 0);
      for (let i = 1; i < subset.length; i += 1) {
        const prev = subset[i - 1] as SlideFieldKey;
        const cur = subset[i] as SlideFieldKey;
        if (PREFERRED_FIELD[cur] === PREFERRED_FIELD[prev]) conflicts.push(`${prev}>${cur}`);
      }
    }
    expect([...new Set(conflicts)]).toEqual(["totals>card"]);
  });

  // Loading and the graveyard are both night. They never meet because the view model always opens the deck with
  // intro then totals and always ends with the card (lib/slides/view-model.ts, the `slides` list); only the four
  // middle screens are skipped. The next two tests pin both halves of that argument.
  it("loading differs from the first slide of every deck a wallet can reach", () => {
    const optional: readonly SlideFieldKey[] = ["trades", "graveyard", "what-if", "percentile"];
    for (let mask = 0; mask < 1 << optional.length; mask += 1) {
      const middle = optional.filter((_, i) => (mask & (1 << i)) !== 0);
      const deck: readonly SlideFieldKey[] = ["intro", "totals", ...middle, "card"];
      expect(LOADING_FIELD).not.toBe(SLIDE_FIELD[deck[0] as SlideFieldKey]);
      // The bare deck (every middle screen skipped) is resolved by V1's assignFields, see the subset test above.
      if (middle.length === 0) continue;
      for (let i = 1; i < deck.length; i += 1) {
        expect(SLIDE_FIELD[deck[i] as SlideFieldKey]).not.toBe(SLIDE_FIELD[deck[i - 1] as SlideFieldKey]);
      }
    }
  });

  it.each([
    ["28K7", wallet28Json],
    ["5FZf", mihaoJson],
    ["FKey", fkeyJson],
  ])("the real deck for %s opens with intro then totals and ends with the card", (_name, json) => {
    const keys = toSlideViewModel(reportSchema.parse(json)).slides.map((s) => s.key);
    expect(keys.slice(0, 2)).toEqual(["intro", "totals"]);
    expect(keys[keys.length - 1]).toBe("card");
  });
});

describe("globals.css mirrors fields.ts", () => {
  const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

  function block(name: FieldName): string {
    const m = css.match(new RegExp(`\\[data-field="${name}"\\]\\s*\\{([^}]*)\\}`));
    expect(m, `missing [data-field="${name}"] block`).not.toBeNull();
    return (m as RegExpMatchArray)[1] as string;
  }

  function value(body: string, prop: string): string | null {
    const m = body.match(new RegExp(`${prop}:\\s*([^;]+);`));
    return m && m[1] ? m[1].trim().toUpperCase() : null;
  }

  it.each(NAMES)("%s block equals the contract", (name) => {
    const f = FIELDS[name];
    const body = block(name);
    expect(value(body, "--field")).toBe(f.field);
    expect(value(body, "--ink")).toBe(f.ink);
    expect(value(body, "--accent")).toBe(f.accent);
    expect(value(body, "--accent-2")).toBe(f.accent2 ?? f.accent);
    expect(value(body, "--on-accent")).toBe(f.onAccent);
    expect(value(body, "--accent-text")).toBe(ACCENT_TEXT_ON_FIELD[name] ?? null);
    const expectedGrain = f.dark ? "screen" : "multiply";
    expect(body).toContain(`--grain-blend: ${expectedGrain}`);
    expect(body).toContain(`--grain-opacity: ${f.dark ? "0.10" : "0.14"}`);
  });
});
