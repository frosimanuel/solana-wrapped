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
