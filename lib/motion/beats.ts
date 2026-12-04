/**
 * The one timing source for the v2 story (docs/design/motion.md section 11.1).
 * Times named `...StartMs` are ms from T0 (the screen has landed). Durations are `...Ms`. Nothing else holds a
 * number from section 6: components read these constants. `tests/lib/motion/beats.test.ts` pins each to the spec.
 */
import { COUNT_DURATION_MS, COUNT_HOLD_MS } from "./count-curve";

/** Curves from section 4. All are inferred (I), not read from the clips. */
export const EASE = {
  io: "cubic-bezier(0.65, 0, 0.35, 1)",
  out: "cubic-bezier(0.16, 1, 0.3, 1)",
  in: "cubic-bezier(0.55, 0, 1, 0.45)",
  face: "cubic-bezier(0, 0.55, 0.45, 1)",
} as const;

/** Patterns that more than one screen uses (sections 2 to 5). */
export const SHARED = {
  /** @deprecated The 400 ms wipe is replaced by exit plus flood (floodTotalMs). Removed in Wave C. */
  wipeMs: 400,
  /** Wrapped direction section 6: outgoing content fades and moves exitPx out first. */
  exitMs: 280,
  exitPx: 16,
  /** Candle flood: 14 candles, stagger calc(abs(i - 7) * 30ms), 600 to 700 ms in all. */
  floodMs: 650,
  floodCandles: 14,
  floodStaggerMs: 30,
  /** Exit and flood back to back: the incoming screen's T0 is the end of this. */
  floodTotalMs: 930,
  /** Hold to pause (section 7). */
  holdPauseMs: 250,
  /** Reduced motion crossfade (section 6). Reduced motion currently cuts. */
  reducedFadeMs: 150,
  progressFillMs: 240,
  /** K: header label opacity at t 0. Exempt from the T0 gate in motion.css: motion.md 5 says the label is already there on arrival. */
  headerLabelFadeMs: 200,
  /** K: header rule scaleX 0 to 1 at t 60. */
  headerRuleStartMs: 60,
  headerRuleMs: 240,
  countHoldMs: COUNT_HOLD_MS,
  countLandMs: COUNT_DURATION_MS,
  /** Hero caption after a count (4.1). */
  captionStartMs: 2140,
  captionFadeMs: 400,
  /** Staged text (4.6): opacity plus translateY(12px). Captions use opacity only. */
  riseMs: 320,
  risePx: 12,
  captionPx: 0,
  listStepMs: 250,
  headlineFadeMs: 200,
  /** Rim hold (4.2). */
  rimBreatheMs: 4000,
  rimScaleTo: 1.03,
  /** Open in halves (4.5). */
  halvesMs: 700,
  halvesHoldMs: 900,
  /** Turn reveal (4.4). */
  turnHoldMs: 120,
  turnEdgeMs: 360,
  turnFaceMs: 480,
  turnFaceFadeMs: 600,
  turnLabelFadeMs: 240,
  /** Ripple (4.7). */
  rippleMs: 1000,
  rippleScaleTo: 2.4,
  /** Focus cycle (4.8). */
  focusStepMs: 2500,
  focusFadeMs: 300,
  focusRestOpacity: 0.7,
  focusStartAfterLastMs: 600,
  /** Ambient band (4.9). */
  bandDriftMs: 12000,
  bandDriftPx: 24,
  bandCrossfadeMs: 400,
  /** Section 3.2. */
  tapHintMs: 3000,
  moreCueFadeMs: 160,
} as const;

export const BEATS = {
  landing: {
    navFadeMs: 200,
    lineStartMs: 120,
    accentStartMs: 280,
    accentMs: 280,
    subStartMs: 560,
    formStartMs: 760,
    sampleStartMs: 1200,
    sampleFadeMs: 400,
  },
  loading: {
    noFlashMs: 300,
    rimFadeMs: 240,
    lineSwapMs: 240,
    lineSwapPx: 8,
    barStepMs: 300,
    stages: 5,
  },
  intro: {
    titleStartMs: 120,
    rowsStartMs: 520,
    rowStepMs: 250,
    teaserStartMs: 1100,
    deadClauseStartMs: 1500,
    deadAccentMs: 280,
    hintStartMs: 3000,
  },
  totals: {
    countStartMs: COUNT_HOLD_MS,
    countEndMs: COUNT_DURATION_MS,
    captionStartMs: 2140,
    captionFadeMs: 400,
    rowsStartMs: 2540,
    rowStepMs: 250,
    extraLinesStartMs: 3290,
  },
  trades: {
    bestCaptionStartMs: 0,
    countStartMs: COUNT_HOLD_MS,
    countEndMs: COUNT_DURATION_MS,
    toughestLabelStartMs: 2260,
    toughestLabelFadeMs: 240,
    toughestFigureStartMs: 2260,
    detailStartMs: 2900,
  },
  graveyard: {
    countStartMs: COUNT_HOLD_MS,
    countEndMs: COUNT_DURATION_MS,
    sentenceStartMs: 2140,
    sentenceFadeMs: 400,
    rowsStartMs: 2540,
    rowStepMs: 250,
    maxRows: 6,
    focusAfterLastMs: 600,
  },
  whatIf: {
    captionStartMs: 120,
    halvesOpenStartMs: 900,
    halvesMs: 700,
    sentenceStartMs: 1800,
    firstRowStartMs: 2050,
    solLabelStartMs: 2300,
    solRowStepMs: 250,
  },
  percentile: {
    barsStartMs: 300,
    barStepMs: 60,
    barMs: 320,
    countStartMs: COUNT_HOLD_MS,
    countEndMs: COUNT_DURATION_MS,
    markerStartMs: 1800,
    captionStartMs: 2140,
    captionFadeMs: 400,
  },
  card: {
    backHoldMs: 120,
    edgeStartMs: 120,
    edgeMs: 360,
    faceStartMs: 480,
    faceMs: 480,
    faceFadeMs: 600,
    labelStartMs: 720,
    labelFadeMs: 240,
    shareStartMs: 1800,
    shareFadeMs: 200,
    endRowStartMs: 2200,
    endRowFadeMs: 200,
  },
  share: {
    edgeStartMs: 200,
    edgeMs: 600,
    faceStartMs: 800,
    faceMs: 800,
    makeYoursStartMs: 2300,
    demoStartMs: 2500,
    fadeMs: 240,
  },
  notFound: {
    lineStartMs: 120,
    actionStartMs: 440,
  },
  /**
   * The Wave C screens share one four-step shape (docs/plans/wave-c.md 4.2: setup, beat, reveal, settled), built on the
   * same clock as the old screens: setup line first, the loud beat at the count hold, the reveal when a count caption
   * lands (SHARED.captionStartMs), everything settled when the first row of detail lands. A screen whose reveal is a tap
   * (QUIZ) uses the same table so a tap settles it before it advances.
   */
  story: {
    setupStartMs: 120,
    setupFadeMs: 200,
    beatStartMs: COUNT_HOLD_MS,
    beatEndMs: COUNT_DURATION_MS,
    revealStartMs: 2140,
    revealFadeMs: 400,
    settledStartMs: 2540,
    rowStepMs: 250,
  },
} as const;

/** Slide id (as in `Deck.tsx`) to its table. Unknown ids return null. */
export function beatsFor(slideId: string): (typeof BEATS)[keyof typeof BEATS] | null {
  switch (slideId) {
    case "intro":
      return BEATS.intro;
    case "totals":
      return BEATS.totals;
    case "trades":
      return BEATS.trades;
    case "graveyard":
      return BEATS.graveyard;
    case "what-if":
      return BEATS.whatIf;
    case "percentile":
      return BEATS.percentile;
    case "card":
      return BEATS.card;
    case "quiz":
    case "day1":
    case "busiest":
    case "rhythm":
    case "top5":
    case "held":
    case "ticker":
    case "fees":
    case "solyear":
    case "solmoments":
    case "longhold":
    case "doa":
    case "survivors":
    case "persona":
    case "narr":
    case "when":
      return BEATS.story;
    default:
      return null;
  }
}
