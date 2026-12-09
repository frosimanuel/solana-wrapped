import { describe, expect, it } from "vitest";
import { BEATS, EASE, SHARED, beatsFor } from "@/lib/motion/beats";
import { COUNT_DURATION_MS, COUNT_HOLD_MS } from "@/lib/motion/count-curve";
import { PHASE_START_MS } from "@/lib/motion/phases";

// Every value below is copied from docs/design/motion.md sections 4, 5 and 6, not from beats.ts.
describe("beats.ts pins motion.md", () => {
  it("shares the count constants with count-curve.ts", () => {
    expect(SHARED.countHoldMs).toBe(COUNT_HOLD_MS);
    expect(SHARED.countHoldMs).toBe(80);
    expect(SHARED.countLandMs).toBe(COUNT_DURATION_MS);
    expect(SHARED.countLandMs).toBe(1000);
  });

  it("pins the shared beats (sections 2, 3, 4, 5)", () => {
    expect(SHARED).toMatchObject({
      wipeMs: 400,
      progressFillMs: 240,
      headerLabelFadeMs: 200,
      headerRuleStartMs: 60,
      headerRuleMs: 240,
      captionStartMs: 900,
      captionFadeMs: 400,
      riseMs: 320,
      risePx: 12,
      captionPx: 0,
      listStepMs: 150,
      headlineFadeMs: 200,
      rimBreatheMs: 4000,
      rimScaleTo: 1.03,
      halvesMs: 700,
      halvesHoldMs: 900,
      turnHoldMs: 120,
      turnEdgeMs: 360,
      turnFaceMs: 480,
      turnFaceFadeMs: 600,
      turnLabelFadeMs: 240,
      rippleMs: 1000,
      rippleScaleTo: 2.4,
      focusStepMs: 2500,
      focusFadeMs: 300,
      focusRestOpacity: 0.7,
      focusStartAfterLastMs: 600,
      bandDriftMs: 12000,
      bandDriftPx: 24,
      bandCrossfadeMs: 400,
      tapHintMs: 3000,
      moreCueFadeMs: 160,
    });
  });

  it("pins the four curves", () => {
    expect(EASE).toEqual({
      io: "cubic-bezier(0.65, 0, 0.35, 1)",
      out: "cubic-bezier(0.16, 1, 0.3, 1)",
      in: "cubic-bezier(0.55, 0, 1, 0.45)",
      face: "cubic-bezier(0, 0.55, 0.45, 1)",
    });
  });

  it("pins landing", () => {
    expect(BEATS.landing).toEqual({
      navFadeMs: 200,
      lineStartMs: 120,
      accentStartMs: 280,
      accentMs: 280,
      subStartMs: 560,
      formStartMs: 760,
      sampleStartMs: 1200,
      sampleFadeMs: 400,
    });
  });

  it("pins loading", () => {
    expect(BEATS.loading).toEqual({
      noFlashMs: 300,
      rimFadeMs: 240,
      lineSwapMs: 240,
      lineSwapPx: 8,
      barStepMs: 300,
      stages: 5,
    });
  });

  it("pins intro", () => {
    expect(BEATS.intro).toEqual({
      titleStartMs: 120,
      rowsStartMs: 520,
      rowStepMs: 250,
      teaserStartMs: 1100,
      deadClauseStartMs: 1500,
      deadAccentMs: 280,
      hintStartMs: 3000,
    });
  });

  it("pins totals", () => {
    expect(BEATS.totals).toEqual({
      countStartMs: 80,
      countEndMs: 1000,
      captionStartMs: 900,
      captionFadeMs: 400,
      rowsStartMs: 1100,
      rowStepMs: 120,
      extraLinesStartMs: 1460,
    });
  });

  it("pins trades", () => {
    expect(BEATS.trades).toEqual({
      bestCaptionStartMs: 0,
      countStartMs: 80,
      countEndMs: 1000,
      toughestLabelStartMs: 1600,
      toughestLabelFadeMs: 240,
      toughestFigureStartMs: 1600,
      detailStartMs: 1750,
    });
  });

  it("trades: the best lands before it exits, the order holds, and the end frame is still by about 2 s", () => {
    expect(BEATS.trades.countEndMs).toBeLessThan(BEATS.trades.toughestLabelStartMs);
    expect(BEATS.trades.toughestLabelStartMs).toBeGreaterThanOrEqual(PHASE_START_MS.settled);
    expect(BEATS.trades.toughestFigureStartMs).toBe(BEATS.trades.toughestLabelStartMs);
    expect(BEATS.trades.detailStartMs).toBeGreaterThan(BEATS.trades.toughestFigureStartMs);
    // The halves enter 150 ms into the best's 300 ms exit, then slide for 300 ms.
    expect(BEATS.trades.detailStartMs + 300).toBeLessThanOrEqual(2100);
  });

  it("pins graveyard", () => {
    expect(BEATS.graveyard).toEqual({
      countStartMs: 80,
      countEndMs: 1000,
      sentenceStartMs: 900,
      sentenceFadeMs: 400,
      rowsStartMs: 1100,
      rowStepMs: 120,
      maxRows: 6,
      focusAfterLastMs: 600,
    });
  });

  it("pins what if", () => {
    expect(BEATS.whatIf).toEqual({
      captionStartMs: 120,
      halvesOpenStartMs: 900,
      halvesMs: 700,
      sentenceStartMs: 1800,
      firstRowStartMs: 2050,
      solLabelStartMs: 2300,
      solRowStepMs: 250,
    });
  });

  it("pins percentile", () => {
    expect(BEATS.percentile).toEqual({
      barsStartMs: 300,
      barStepMs: 60,
      barMs: 320,
      countStartMs: 80,
      countEndMs: 1000,
      markerStartMs: 900,
      captionStartMs: 700,
      captionFadeMs: 400,
    });
  });

  it("pins card", () => {
    expect(BEATS.card).toEqual({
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
    });
  });

  it("pins share page", () => {
    expect(BEATS.share).toEqual({
      edgeStartMs: 200,
      edgeMs: 600,
      faceStartMs: 800,
      faceMs: 800,
      makeYoursStartMs: 2300,
      demoStartMs: 2500,
      fadeMs: 240,
    });
  });

  it("pins not found", () => {
    expect(BEATS.notFound).toEqual({ lineStartMs: 120, actionStartMs: 440 });
  });

  it("keeps the count window inside the shared count constants", () => {
    for (const key of ["totals", "trades", "graveyard", "percentile"] as const) {
      expect(BEATS[key].countStartMs).toBe(SHARED.countHoldMs);
      expect(BEATS[key].countEndMs).toBe(SHARED.countLandMs);
    }
  });

  it("beatsFor maps a slide id to its table, or null", () => {
    expect(beatsFor("totals")).toBe(BEATS.totals);
    expect(beatsFor("what-if")).toBe(BEATS.whatIf);
    expect(beatsFor("nope")).toBeNull();
  });
});
