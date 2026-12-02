import { describe, expect, it } from "vitest";
import { selectDeck, selectForSlide } from "@/lib/content/select";
import { rankText } from "@/lib/slides/copy";
import type { PunchlineContext, Tone } from "@/lib/content/types";

// Synthetic contexts only: nothing here reads the baked fixtures (lane 6 re-bakes them).
function pctCtx(bestTopPct: number, extra: Partial<PunchlineContext> = {}): PunchlineContext {
  return {
    address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
    period: "2026",
    metrics: { "totals.swaps": 40, "percentile.bestTopPct": bestTopPct },
    fields: {},
    slideFields: { percentile: { topPct: bestTopPct, metricLabel: "trading volume", sampleSize: 300 } },
    ...extra,
  };
}

// A wallet whose what-if slide opens warm (cf-none), then a percentile slide.
function warmWhatIfCtx(bestTopPct: number): PunchlineContext {
  return pctCtx(bestTopPct, {
    metrics: {
      "totals.swaps": 40,
      "counterfactual.sellCount": 3,
      "counterfactual.missedUsd": 10,
      "percentile.bestTopPct": bestTopPct,
    },
  });
}

const BANDS = [0.5, 1, 3, 10, 12, 18, 25, 26, 30, 39, 40, 50, 60, 61, 70, 74, 75, 90, 100] as const;
const PREVIOUS_TONES: readonly Tone[] = ["warm", "roast"];

describe("percentile pool covers every rank band and tone (D-032)", () => {
  it("gets a line after a warm what-if slide at Top 3% and Top 18% (was empty)", () => {
    for (const topPct of [3, 18]) {
      const deck = selectDeck(warmWhatIfCtx(topPct));
      expect(deck["what-if"]?.[0]?.tone).toBe("warm");
      expect(deck.percentile?.length, `bestTopPct ${topPct}`).toBe(1);
      expect(deck.percentile?.[0]?.tone).not.toBe("warm");
    }
  });

  for (const topPct of BANDS) {
    for (const previous of PREVIOUS_TONES) {
      it(`bestTopPct ${topPct} after a ${previous} slide gets a different-tone line`, () => {
        const lines = selectForSlide("percentile", pctCtx(topPct), { avoidTone: previous });
        expect(lines).toHaveLength(1);
        expect(lines[0]?.tone).not.toBe(previous);
      });
    }

    it(`bestTopPct ${topPct}: any figure in the line matches the slide's rank text`, () => {
      for (const previous of [null, ...PREVIOUS_TONES]) {
        const text = selectForSlide("percentile", pctCtx(topPct), { avoidTone: previous })[0]?.text ?? "";
        expect(text).toContain("wallets we sampled");
        expect(text).toContain("300");
        const phrases = text.match(/(Top \d+%|Ahead of (?:under )?\d+%)/g) ?? [];
        const shown = Math.max(1, Math.round(topPct));
        for (const phrase of phrases) expect(phrase).toBe(rankText(shown));
        // "Lower half" is only true from the 75th rank on.
        if (text.includes("Lower half")) expect(topPct).toBeGreaterThanOrEqual(75);
        // A "Top" claim never appears above the phrase limit.
        if (topPct > 25) expect(text).not.toMatch(/Top \d+%/);
      }
    });
  }

  it("rounds a fractional rank the way the slide does (2.7 reads Top 3%)", () => {
    const text = selectForSlide("percentile", pctCtx(2.7), { avoidTone: null })[0]?.text ?? "";
    expect(text).toContain("Top 3%");
    expect(text).not.toContain("2.7");
  });

  it("the fallback is neutral and only appears when a real rank exists", () => {
    const withRank = selectForSlide("percentile", pctCtx(18), { catalog: { templates: [], fallbacks: [1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-percentile-${i}`, pool: "percentile", text: "FB" })) } });
    expect(withRank[0]).toMatchObject({ isFallback: true, tone: "neutral" });
    const noRank: PunchlineContext = { address: "x", period: "2026", metrics: { "totals.swaps": 40 }, fields: {} };
    expect(selectForSlide("percentile", noRank)).toEqual([]);
    expect(selectDeck(noRank).percentile).toBeUndefined();
  });

  it("the card slide has a closing line in the content layer (the view model decides to show it)", () => {
    const deck = selectDeck(warmWhatIfCtx(18));
    expect(deck.card?.length).toBe(1);
  });
});
