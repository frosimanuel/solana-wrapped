import { describe, expect, it } from "vitest";
import { reconcileReport } from "@/lib/report/consistency";
import { buildDoa, deadAfterText } from "@/lib/slides/beats/doa";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { FKEY, W28K, W5FZF, TARD_A, TARD_B, PLAGUE, XMART, SATOSHI, deadTokensOf, extrasOf, withWaveC } from "./beat-fixtures";

// Dead tokens and lived days are the real fixtures' (FKey: Art 1 day, ÜBERCAT 0, AI 0; 28K7: all 0), except where a
// test patches `graveyardDetails` (marked).
describe("buildDoa", () => {
  it("FKey: shortest life is the same day, longest is Art at 1 day", () => {
    const beat = buildDoa({ dead: deadTokensOf(FKEY), checkedCount: 6, extras: extrasOf(FKEY) });
    expect(beat?.hero).toBe("SAME DAY");
    expect(beat?.setup).toBe("Dead on arrival.");
    expect(beat?.sentence).toBe("Quickest: ÜBERCAT and AI, quiet from the day you first traded it. Slowest: ART, dead 1 day after your first trade.");
    expect(beat?.context).toBe("3 of the 6 tokens we checked have stopped trading.");
  });

  it("28K7: all five stopped trading the day they were first traded", () => {
    const beat = buildDoa({ dead: deadTokensOf(W28K), checkedCount: 12, extras: extrasOf(W28K) });
    expect(beat?.hero).toBe("SAME DAY");
    expect(beat?.sentence).toBe("All 5 had no $100 day after the day you first traded them.");
    expect(beat?.context).toBe("5 of the 12 tokens we checked have stopped trading.");
  });

  it("28K7 with different lives (SYNTHETIC lived days): the two TARD mints are labelled apart", () => {
    const extras = withWaveC(W28K, {
      graveyardDetails: [
        { mint: TARD_A.mint, firstTradedAt: "2026-10-06", livedDays: 0 },
        { mint: TARD_B.mint, firstTradedAt: "2026-10-06", livedDays: 3 },
        { mint: PLAGUE.mint, firstTradedAt: "2026-10-06", livedDays: 1 },
        { mint: XMART.mint, firstTradedAt: "2026-10-15", livedDays: 2 },
        { mint: SATOSHI.mint, firstTradedAt: "2026-10-15", livedDays: 2 },
      ],
    });
    const beat = buildDoa({ dead: deadTokensOf(W28K), checkedCount: 12, extras });
    expect(beat?.sentence).toBe("Quickest: T*RD EB8y, quiet from the day you first traded it. Slowest: T*RD 8GXB, dead 3 days after your first trade.");
  });

  it("names at most two tied tokens and counts the rest", () => {
    const extras = withWaveC(W28K, {
      graveyardDetails: [
        { mint: TARD_A.mint, firstTradedAt: "2026-10-06", livedDays: 0 },
        { mint: TARD_B.mint, firstTradedAt: "2026-10-06", livedDays: 0 },
        { mint: PLAGUE.mint, firstTradedAt: "2026-10-06", livedDays: 0 },
        { mint: XMART.mint, firstTradedAt: "2026-10-15", livedDays: 5 },
        { mint: SATOSHI.mint, firstTradedAt: "2026-10-15", livedDays: 4 },
      ],
    });
    const beat = buildDoa({ dead: deadTokensOf(W28K), checkedCount: 12, extras });
    expect(beat?.sentence).toBe("Quickest: T*RD EB8y, T*RD 8GXB and 1 more, quiet from the day you first traded it. Slowest: XMART, dead 5 days after your first trade.");
  });

  it("skips with fewer than 2 dead tokens whose life is known, or no graveyard", () => {
    const one = deadTokensOf(FKEY).slice(0, 1);
    expect(buildDoa({ dead: one, checkedCount: 6, extras: extrasOf(FKEY) })).toBeNull();
    expect(buildDoa({ dead: null, checkedCount: null, extras: extrasOf(FKEY) })).toBeNull();
    const noLives = withWaveC(FKEY, { graveyardDetails: [] });
    expect(buildDoa({ dead: deadTokensOf(FKEY), checkedCount: 6, extras: noLives })).toBeNull();
  });

  it("5FZf: window named; the denominator is the 25-token cap, not the 133 tokens", () => {
    const beat = buildDoa({ dead: deadTokensOf(W5FZF), checkedCount: 25, extras: extrasOf(W5FZF) });
    expect(beat?.window).toBe("January 1 to November 13");
    expect(beat?.context).toBe("4 of the 25 tokens we checked have stopped trading.");
    // Raw baked lives: DOOD's 0 is a negative span clamped (candle death May 3, first trade May 4).
    expect(beat?.sentence).toBe("Quickest: DOOD, quiet from the day you first traded it. Slowest: PLTR, dead 6 months after your first trade.");
  });

  it("5FZf reconciled (what the deck shows): DOOD is gone (5FZf sold it after its death date), MANDO is the quickest", () => {
    const r = reconcileReport(W5FZF);
    const beat = buildDoa({ dead: deadTokensOf(r), checkedCount: 25, extras: extrasOf(r) });
    expect(beat?.hero).toBe("2 DAYS");
    expect(beat?.setup).toBe("Gone fast.");
    expect(beat?.context).toBe("3 of the 25 tokens we checked have stopped trading.");
    expect(beat?.sentence).toBe("Quickest: MANDO, dead 2 days after your first trade. Slowest: PLTR, dead 6 months after your first trade.");
  });

  it("leaves the context out when the checked count is unknown", () => {
    const beat = buildDoa({ dead: deadTokensOf(FKEY), checkedCount: null, extras: extrasOf(FKEY) });
    expect(beat?.context).toBeNull();
  });
});

describe("R5-03: a death date that is the wallet's own trade day says what it means", () => {
  it("day 0 is quiet from the day you first traded it (no $100 day after it); later days are a death", () => {
    expect(deadAfterText(0)).toBe("quiet from the day you first traded it");
    expect(deadAfterText(3)).toBe("dead 3 days after your first trade");
  });
  it("the DOA label never doubles its verb", () => {
    for (const report of [FKEY, W28K, W5FZF]) {
      const doa = toSlideViewModel(report).slides.find((s) => s.key === "doa");
      const lived = doa?.key === "doa" ? doa.data?.lived : undefined;
      if (lived !== undefined) expect(lived).toMatch(/^(Quiet from the day you first traded it|Dead [^d])/);
    }
  });
});
