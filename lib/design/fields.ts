/**
 * The Wrapped field palette (docs/design/wrapped-direction.md section 3, D-047). This file is the contract the
 * Wave A lanes share: A1 mirrors it into CSS variables under `[data-field="…"]` and pins it with contrast and
 * neighbor tests, A3 sets `data-field` from `SLIDE_FIELD`, B lanes read colors only through the CSS variables.
 *
 * Text uses `ink` only. `accent` goes on shapes and slabs. `onAccent` is the only text color allowed on the accent
 * (section 3, "Text allowed on accent"), or null where no text may sit on it.
 */

/**
 * The unified palette (Wave C U1, D-052): night, ultraviolet, sun, coral, pink and one F6 slot (`sky`). No green field
 * anywhere the deck can resolve; lime `#D8FF3D` survives only as a small accent on night and ultraviolet.
 *
 * `mint` and `lime` are DEPRECATED ALIASES. They stay in the union only so exhaustive `Record<FieldName, …>` maps in
 * other lanes keep compiling; they resolve to non-green unified fields (`mint` is `sky`, `lime` is `sun`). Nothing may
 * add a new use. Step 2 deletes them once a grep shows zero users.
 */
export type FieldName = "night" | "ultraviolet" | "sun" | "coral" | "pink" | "sky" | "mint" | "lime";

export type LogoVariant = "white" | "moonnight";

export interface FieldSpec {
  readonly field: string;
  readonly ink: string;
  readonly accent: string;
  /** A second accent for shapes only (landing and loading use lime next to lilac). Null when the field has one. */
  readonly accent2: string | null;
  /** The text color allowed on the accent, or null when no text may sit on the accent. */
  readonly onAccent: string | null;
  readonly logo: LogoVariant;
  readonly dark: boolean;
}

/**
 * F6 is provisional (the art pick, Wave C, may retune it): the o1 value is the default. One token, one place: change
 * the hex here and in the `[data-field="sky"]` block of app/globals.css; the tests recompute every contrast from it.
 */
const SKY: FieldSpec = { field: "#6EC6F5", ink: "#0A1220", accent: "#2B1BD6", accent2: null, onAccent: "#F4F0FF", logo: "moonnight", dark: false };
const SUN: FieldSpec = { field: "#FFD400", ink: "#14110A", accent: "#FF3B1F", accent2: null, onAccent: "#14110A", logo: "moonnight", dark: false };

export const FIELDS: Readonly<Record<FieldName, FieldSpec>> = {
  night: { field: "#0E0B14", ink: "#EFEAF7", accent: "#B9A7FF", accent2: "#D8FF3D", onAccent: "#0E0B14", logo: "white", dark: true },
  ultraviolet: { field: "#2B1BD6", ink: "#F4F0FF", accent: "#D8FF3D", accent2: null, onAccent: "#2B1BD6", logo: "white", dark: true },
  sun: SUN,
  coral: { field: "#FF5A3C", ink: "#120A08", accent: "#FFF3C4", accent2: null, onAccent: "#120A08", logo: "moonnight", dark: false },
  pink: { field: "#FF8FC7", ink: "#1B0620", accent: "#2B1BD6", accent2: null, onAccent: "#F4F0FF", logo: "moonnight", dark: false },
  sky: SKY,
  /** @deprecated alias of `sky`. Removed in step 2. */
  mint: SKY,
  /** @deprecated alias of `sun`. Removed in step 2. */
  lime: SUN,
};

/** The fields the deck is designed around. The deprecated aliases are not in it. */
export const UNIFIED_FIELDS = ["night", "ultraviolet", "sun", "coral", "pink", "sky"] as const satisfies readonly FieldName[];

/** Deprecated alias to the unified field it resolves to. Step 2 deletes this with the aliases. */
export const DEPRECATED_ALIASES = { mint: "sky", lime: "sun" } as const satisfies Partial<Record<FieldName, FieldName>>;

/**
 * Accent-colored text allowed on the field itself (section 3): lilac on night 9.32, lime on ultraviolet 8.20.
 * Only these two; every other field keeps text in ink.
 */
export const ACCENT_TEXT_ON_FIELD: Readonly<Partial<Record<FieldName, string>>> = {
  night: "#B9A7FF",
  ultraviolet: "#D8FF3D",
};

/**
 * The field each slide prefers (provisional until the art pick, wave-c.md 2.2). The deck then re-runs the neighbor
 * rule after skips (V1's `assignFields`): the only real deck where two neighbors share a preference is intro, totals,
 * card with every middle screen skipped (totals and card are both sun), which that pass resolves.
 */
export const PREFERRED_FIELD = {
  intro: "ultraviolet",
  totals: "sun",
  trades: "coral",
  graveyard: "night",
  "what-if": "sky",
  percentile: "pink",
  card: "sun",
} as const satisfies Readonly<Record<string, FieldName>>;

/** Same table under the name the stage already imports. */
export const SLIDE_FIELD = PREFERRED_FIELD;

export type SlideFieldKey = keyof typeof SLIDE_FIELD;

/** Deck order, matching the view model. A thin wallet skips some of these; neighbors still differ. */
export const SLIDE_ORDER: readonly SlideFieldKey[] = ["intro", "totals", "trades", "graveyard", "what-if", "percentile", "card"];

/** Screens outside the deck. */
export const LANDING_FIELD: FieldName = "night";
export const LOADING_FIELD: FieldName = "night";
export const END_FIELD: FieldName = "night";

/** Logo files per variant (public/brand/README.md). Never recolored, never on a plate. */
export const LOGO_SRC: Readonly<Record<LogoVariant, string>> = {
  white: "/brand/coingecko-api-lockup.svg",
  moonnight: "/brand/coingecko-api-lockup-light.svg",
};

/** The receipt's cream (A2 kit). Field inks that sit on the receipt must pass 4.5 on it (sun's ink does). */
export const PAPER = "#FFF3C4";

/**
 * Backdrop glow colors (D-051, lane B9). Each field gets two tonal shades of its own hue for the grainy forms behind
 * the screen: `a` the lighter or hotter one, `b` the deeper or shifted one. The ink stays at 4.5 to 1 or better on
 * both (and any accent text on the field at 3 to 1), pinned by tests/components/stage/backdrop-texture.test.tsx.
 * Mirrored as `--glow-a` and `--glow-b` in the `[data-field]` blocks of app/globals.css.
 */
export interface GlowSpec {
  readonly a: string;
  readonly b: string;
}

export const GLOWS: Readonly<Record<FieldName, GlowSpec>> = {
  night: { a: "#3A2672", b: "#241552" },
  ultraviolet: { a: "#6A4DFF", b: "#1B0FA0" },
  sun: { a: "#FFEC8A", b: "#F5A300" },
  coral: { a: "#FF8E64", b: "#E8452B" },
  pink: { a: "#FFC0E0", b: "#F26BB0" },
  sky: { a: "#B4E2FA", b: "#3FA3E0" },
  mint: { a: "#B4E2FA", b: "#3FA3E0" },
  lime: { a: "#FFEC8A", b: "#F5A300" },
};
