/**
 * The Wrapped field palette (docs/design/wrapped-direction.md section 3, D-047). This file is the contract the
 * Wave A lanes share: A1 mirrors it into CSS variables under `[data-field="…"]` and pins it with contrast and
 * neighbor tests, A3 sets `data-field` from `SLIDE_FIELD`, B lanes read colors only through the CSS variables.
 *
 * Text uses `ink` only. `accent` goes on shapes and slabs. `onAccent` is the only text color allowed on the accent
 * (section 3, "Text allowed on accent"), or null where no text may sit on it.
 */

export type FieldName = "night" | "ultraviolet" | "sun" | "coral" | "mint" | "pink" | "lime";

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

export const FIELDS: Readonly<Record<FieldName, FieldSpec>> = {
  night: { field: "#0E0B14", ink: "#EFEAF7", accent: "#B9A7FF", accent2: "#D8FF3D", onAccent: "#0E0B14", logo: "white", dark: true },
  ultraviolet: { field: "#2B1BD6", ink: "#F4F0FF", accent: "#D8FF3D", accent2: null, onAccent: "#2B1BD6", logo: "white", dark: true },
  sun: { field: "#FFD400", ink: "#14110A", accent: "#FF3B1F", accent2: null, onAccent: "#14110A", logo: "moonnight", dark: false },
  coral: { field: "#FF5A3C", ink: "#120A08", accent: "#FFF3C4", accent2: null, onAccent: "#120A08", logo: "moonnight", dark: false },
  mint: { field: "#14D9A0", ink: "#06231B", accent: "#7A2CFF", accent2: null, onAccent: "#F4F0FF", logo: "moonnight", dark: false },
  pink: { field: "#FF8FC7", ink: "#1B0620", accent: "#2B1BD6", accent2: null, onAccent: "#F4F0FF", logo: "moonnight", dark: false },
  lime: { field: "#D8FF3D", ink: "#10130A", accent: "#2B1BD6", accent2: null, onAccent: "#F4F0FF", logo: "moonnight", dark: false },
};

/**
 * Accent-colored text allowed on the field itself (section 3): lilac on night 9.32, lime on ultraviolet 8.20.
 * Only these two; every other field keeps text in ink.
 */
export const ACCENT_TEXT_ON_FIELD: Readonly<Partial<Record<FieldName, string>>> = {
  night: "#B9A7FF",
  ultraviolet: "#D8FF3D",
};

/** View-model slide keys (lib/slides/view-model.ts `SlideView["key"]`) in deck order, with their field. */
export const SLIDE_FIELD = {
  intro: "ultraviolet",
  totals: "sun",
  trades: "coral",
  graveyard: "night",
  "what-if": "mint",
  percentile: "pink",
  card: "lime",
} as const satisfies Readonly<Record<string, FieldName>>;

export type SlideFieldKey = keyof typeof SLIDE_FIELD;

/** Deck order, matching the view model. A thin wallet skips some of these; neighbors still differ. */
export const SLIDE_ORDER: readonly SlideFieldKey[] = ["intro", "totals", "trades", "graveyard", "what-if", "percentile", "card"];

/** Screens outside the deck. */
export const LANDING_FIELD: FieldName = "night";
export const LOADING_FIELD: FieldName = "night";
export const END_FIELD: FieldName = "lime";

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
  mint: { a: "#6BF2C6", b: "#0FB887" },
  pink: { a: "#FFC0E0", b: "#F26BB0" },
  lime: { a: "#EDFF8C", b: "#B5E61A" },
};
