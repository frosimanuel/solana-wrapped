// Single source for the look in docs/design/style.md. app/globals.css mirrors these values; the share image
// (Satori) imports this file. tests/lib/design/tokens.test.ts pins every value so a drift fails.

export const colors = {
  paper: "#F4F1EA",
  ink: "#111111",
  ink2: "#6B6862",
  rule: "#D8D3C8",
  accent: "#FF4F00",
} as const;

/** Inverted spread (graveyard slide and final card only): background ink, text paper. */
export const invertedColors = {
  background: colors.ink,
  text: colors.paper,
  rule: "#3A3834",
  accent: colors.accent,
} as const;

export const fontFamily = "Bricolage Grotesque" as const;

export const fontWeights = { regular: 400, semibold: 600, extrabold: 800 } as const;

export interface TypeStyle {
  readonly sizePx: number;
  readonly lineHeight: number;
  readonly trackingEm: number;
  readonly weight: number;
  readonly uppercase: boolean;
}

export const typeScale = {
  display: { sizePx: 96, lineHeight: 0.9, trackingEm: -0.03, weight: 800, uppercase: false },
  headline: { sizePx: 40, lineHeight: 1.0, trackingEm: -0.02, weight: 800, uppercase: false },
  body: { sizePx: 17, lineHeight: 1.5, trackingEm: 0, weight: 400, uppercase: false },
  label: { sizePx: 12, lineHeight: 1.2, trackingEm: 0.08, weight: 600, uppercase: true },
  meta: { sizePx: 13, lineHeight: 1.4, trackingEm: 0, weight: 400, uppercase: false },
} as const satisfies Record<string, TypeStyle>;

/** The display size may grow to 128px when the figure is short. */
export const displayMaxPx = 128;

export const spacingSteps = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128] as const;

export const gutter = { mobilePx: 24, fromTabletPx: 48, tabletBreakpointPx: 768 } as const;

export const radius = 0;
export const ruleWidthPx = 1;
export const buttonHeightPx = 48;
export const buttonPaddingXPx = 24;

// ---------------------------------------------------------------------------------------------------------------
// The Wrapped type tokens (docs/design/wrapped-direction.md section 4, D-047). They sit beside the old exports,
// which stay until Wave C. app/globals.css mirrors these as `.type-*` utilities.

export type WrappedFamily = "anton" | "bricolage" | "space-mono";

export const wrappedType = {
  /** Anton. Size comes from `heroFit(chars)`; nothing measures the DOM. */
  hero: { family: "anton", lineHeight: 0.85, maxPx: 240, floorPx: 96, floorShortPx: 88, charWidthEm: 0.47, gutterPx: 48, maxSvh: 30, padBottomEm: 0.14 },
  headline: { family: "bricolage", weight: 800, sizePx: 36, sizeShortPx: 32, sizeFromTabletPx: 44, lineHeight: 1, trackingEm: -0.02 },
  displayWord: { family: "anton", uppercase: true, minPx: 56, maxPx: 72 },
  row: {
    family: "bricolage",
    weight: 600,
    sizePx: 22,
    numeralFamily: "space-mono",
    numeralWeight: 700,
    numeralSizePx: 28,
    ruleWidthPx: 2,
    ruleOpacity: 0.2,
  },
  sentence: { family: "bricolage", weight: 400, sizePx: 17, lineHeight: 1.3 },
  tag: { family: "space-mono", weight: 700, sizePx: 11, uppercase: true, trackingEm: 0.08 },
  body: { family: "bricolage", weight: 400, sizePx: 16, minPx: 14 },
  footer: { family: "space-mono", weight: 400, sizePx: 11, minPx: 11 },
} as const;

/**
 * The Wrapped chrome contract (U1). One screen margin at 375, the tag top-left, the attribution at the bottom. Screens
 * and Chrome read these; the direction file section 7 documents them.
 */
export const wrappedChrome = { marginPx: 24, tag: "top-left", attribution: "bottom" } as const;

/** Viewport height below which the 375x667 rule applies (hero floor 88, headline 32). */
export const shortViewportPx = 700;

/**
 * CSS size for the hero: `min(240px, 30svh, max(<floor>, (100cqi - 48px) / (chars * 0.47)))`. The 48px is two 24px
 * margins; the 30svh cap keeps a short number from filling a 667px screen. The floor reads `--hero-floor` (96px, or
 * 88px below 700px of viewport height; app/globals.css sets it). Needs an ancestor with `container-type: inline-size`
 * so `cqi` resolves.
 */
export function heroFit(chars: number): string {
  if (!Number.isFinite(chars) || chars <= 0) throw new Error("heroFit: chars must be a positive number");
  const h = wrappedType.hero;
  return `min(${h.maxPx}px, ${h.maxSvh}svh, max(var(--hero-floor, ${h.floorPx}px), (100cqi - ${h.gutterPx}px) / (${chars} * ${h.charWidthEm})))`;
}

/** The same number in pixels for a given container width and viewport height (tests; the CSS above is the truth). */
export function heroSizePx(chars: number, containerPx: number, viewportPx: number): number {
  if (!Number.isFinite(chars) || chars <= 0) throw new Error("heroSizePx: chars must be a positive number");
  const h = wrappedType.hero;
  const floor = viewportPx < shortViewportPx ? h.floorShortPx : h.floorPx;
  const widthFit = (containerPx - h.gutterPx) / (chars * h.charWidthEm);
  return Math.min(h.maxPx, (h.maxSvh / 100) * viewportPx, Math.max(floor, widthFit));
}
