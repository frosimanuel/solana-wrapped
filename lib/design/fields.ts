/**
 * The Wrapped field palette (docs/design/wrapped-direction.md section 3, D-047). This file is the contract the
 * Wave A lanes share: A1 mirrors it into CSS variables under `[data-field="…"]` and pins it with contrast and
 * neighbor tests, A3 sets `data-field` from `SLIDE_FIELD`, B lanes read colors only through the CSS variables.
 *
 * Text uses `ink` only. `accent` goes on shapes and slabs. `onAccent` is the only text color allowed on the accent
 * (section 3, "Text allowed on accent"), or null where no text may sit on it.
 */

/**
 * The unified palette (Wave C U1, D-052): night, ultraviolet, sun, coral, pink and one F6 slot (`sky`). No green
 * anywhere the deck can resolve (D-059 also retired the old lime accent).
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
  /** A second accent for shapes only (coral next to the pastel numeral). Null when the field has one. */
  readonly accent2: string | null;
  /** The text color allowed on the accent, or null when no text may sit on the accent. */
  readonly onAccent: string | null;
  readonly logo: LogoVariant;
  readonly dark: boolean;
}

/**
 * D-059 (the look returns to the 2026 reference): one dark warm near-black base under film grain, light ink, a pastel
 * accent per set, and an iridescent aura at the screen edges (see GLOWS and docs/design/aura.md). The six sets differ
 * by their tint (under 3% luminance apart) and by their aura hues, not by a bright field. No green anywhere.
 */
const INK = "#F3EAD7";
const BASE = "#0D0A0E";
const CORAL = "#FF7A66";
const dark = (field: string, accent: string, accent2: string | null): FieldSpec => ({
  field,
  ink: INK,
  accent,
  accent2,
  onAccent: BASE,
  logo: "white",
  dark: true,
});
const SKY: FieldSpec = dark("#0B0B10", "#A9DDFF", CORAL);
const SUN: FieldSpec = dark("#0E0A0C", "#FFC8A0", CORAL);

export const FIELDS: Readonly<Record<FieldName, FieldSpec>> = {
  night: dark("#0D0A0E", "#C9B8FF", CORAL),
  ultraviolet: dark("#0C0A12", "#B7B4FF", CORAL),
  sun: SUN,
  coral: dark("#0F0A0B", "#FF8F7A", null),
  pink: dark("#0E0A0E", "#FFB3DA", CORAL),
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
 * Accent-colored text allowed on the field itself (D-059): the pastel numeral color, at 4.5 or better on the base for
 * every set (the tests recompute it). Pastels on the dark base are the look, so every set has one.
 */
export const ACCENT_TEXT_ON_FIELD: Readonly<Partial<Record<FieldName, string>>> = {
  night: FIELDS.night.accent,
  ultraviolet: FIELDS.ultraviolet.accent,
  sun: FIELDS.sun.accent,
  coral: FIELDS.coral.accent,
  pink: FIELDS.pink.accent,
  sky: FIELDS.sky.accent,
  mint: FIELDS.mint.accent,
  lime: FIELDS.lime.accent,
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

/** The receipt's cream (A2 kit). Text on the receipt uses RECEIPT_INK (4.5 or better on it). */
export const PAPER = "#FFF3C4";
/** D-059: field ink is cream now, which is invisible on the cream receipt. Text on the receipt uses this dark ink. */
export const RECEIPT_INK = "#14110A";

/**
 * Aura stops per set (D-059). The aura is a blurred iridescent glow at the screen edges, baked into the plates under
 * public/aura (scripts/art/make-aura-plates.mjs reads these hexes). `a` and `b` are the two lead hues (kept under
 * their old names so old callers compile), `stops` is the full ordered list of 3 or 4: the two leads, then the touches
 * (coral, pink, amber) that make the arcs read iridescent. Mirrored as `--glow-a` and `--glow-b` in app/globals.css.
 * Aura stops are light, not text backgrounds: ink never sits on them. The plate's calm center is what text sits on
 * (tests/components/stage/aura-plates.test.ts).
 */
export interface GlowSpec {
  readonly a: string;
  readonly b: string;
  readonly stops: readonly string[];
}

function glow(stops: readonly [string, string, ...string[]]): GlowSpec {
  return { a: stops[0], b: stops[1], stops };
}

const AURA_NIGHT = glow(["#7B4DFF", "#3C6BFF", "#FF6B8A", "#FFB86B"]);
const AURA_SUN = glow(["#FFB224", "#FF5A4A", "#FF6FB5", "#7B4DFF"]);

export const GLOWS: Readonly<Record<FieldName, GlowSpec>> = {
  night: AURA_NIGHT,
  ultraviolet: glow(["#8A5CFF", "#27D3D0", "#3C6BFF", "#FF6FB5"]),
  sun: AURA_SUN,
  coral: glow(["#FF6B57", "#FF5FA8", "#FFB224", "#7B4DFF"]),
  pink: glow(["#FF6FB5", "#9B6BFF", "#FF6B57", "#2FD0D8"]),
  sky: glow(["#2FD0D8", "#3D8BFF", "#9B6BFF", "#FF7A66"]),
  mint: glow(["#2FD0D8", "#3D8BFF", "#9B6BFF", "#FF7A66"]),
  lime: AURA_SUN,
};
