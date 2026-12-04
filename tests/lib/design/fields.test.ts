import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ACCENT_TEXT_ON_FIELD, FIELDS, PAPER, LOADING_FIELD, SLIDE_FIELD, SLIDE_ORDER, type FieldName, type SlideFieldKey } from "@/lib/design/fields";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { contrast } from "./wcag";

const NAMES = Object.keys(FIELDS) as FieldName[];

// docs/design/wrapped-direction.md section 3, "Ink on field" column.
const INK_RATIO: Readonly<Record<FieldName, number>> = {
  night: 16.52,
  ultraviolet: 8.41,
  sun: 13.16,
  coral: 6.32,
  mint: 9.07,
  pink: 9.15,
  lime: 16.34,
};

// Section 3, "Text allowed on accent" column (only where text may sit on the accent).
const ON_ACCENT_RATIO: Readonly<Partial<Record<FieldName, number>>> = {
  night: 9.32, // the field color as a cutout on lilac (orchestrator addition, 2026-12-04)
  ultraviolet: 8.2, // the field color as a cutout on lime
  sun: 5.29,
  coral: 17.59,
  mint: 5.16,
  pink: 8.41,
  lime: 8.41,
};

const ACCENT_TEXT_RATIO: Readonly<Partial<Record<FieldName, number>>> = { night: 9.32, ultraviolet: 8.2 };

describe("field contrast (WCAG 2.x, section 3)", () => {
  it.each(NAMES)("ink on %s is at least 4.5 and matches the table", (name) => {
    const f = FIELDS[name];
    const ratio = contrast(f.ink, f.field);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio.toFixed(2)).toBe(INK_RATIO[name].toFixed(2));
  });

  it.each(NAMES)("onAccent on accent for %s is at least 4.5 where non-null", (name) => {
    const f = FIELDS[name];
    const expected = ON_ACCENT_RATIO[name];
    if (f.onAccent === null) {
      expect(expected).toBeUndefined();
      return;
    }
    const ratio = contrast(f.onAccent, f.accent);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio.toFixed(2)).toBe((expected as number).toFixed(2));
  });

  it("accent text on its field passes 4.5 and matches the table", () => {
    const keys = Object.keys(ACCENT_TEXT_ON_FIELD) as FieldName[];
    expect(keys.sort()).toEqual(Object.keys(ACCENT_TEXT_RATIO).sort());
    for (const name of keys) {
      const ratio = contrast(ACCENT_TEXT_ON_FIELD[name] as string, FIELDS[name].field);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio.toFixed(2)).toBe((ACCENT_TEXT_RATIO[name] as number).toFixed(2));
    }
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
  it("every order-preserving subset of the deck has different adjacent fields", () => {
    const n = SLIDE_ORDER.length;
    expect(n).toBe(7);
    for (let mask = 1; mask < 1 << n; mask += 1) {
      const subset = SLIDE_ORDER.filter((_, i) => (mask & (1 << i)) !== 0);
      for (let i = 1; i < subset.length; i += 1) {
        const prev = subset[i - 1] as SlideFieldKey;
        const cur = subset[i] as SlideFieldKey;
        expect(SLIDE_FIELD[cur]).not.toBe(SLIDE_FIELD[prev]);
      }
    }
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
