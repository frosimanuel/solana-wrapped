import { describe, expect, it } from "vitest";
import { buildDoa } from "@/lib/slides/beats/doa";
import { FKEY, W28K, W5FZF, TARD_A, TARD_B, PLAGUE, XMART, SATOSHI, deadTokensOf, extrasOf, withWaveC } from "./beat-fixtures";

// Dead tokens and lived days are the real fixtures' (FKey: Art 1 day, ÜBERCAT 0, AI 0; 28K7: all 0), except where a
// test patches `graveyardDetails` (marked).
describe("buildDoa", () => {
  it("FKey: shortest life is the same day, longest is Art at 1 day", () => {
    const beat = buildDoa({ dead: deadTokensOf(FKEY), checkedCount: 6, extras: extrasOf(FKEY) });
    expect(beat?.hero).toBe("UNDER A DAY");
    expect(beat?.sentence).toBe("Shortest life: ÜBERCAT and AI, less than a day. Longest: ART, 1 day.");
    expect(beat?.context).toBe("3 of the 6 tokens we checked have stopped trading.");
  });

  it("28K7: all five were gone the day they were first traded", () => {
    const beat = buildDoa({ dead: deadTokensOf(W28K), checkedCount: 12, extras: extrasOf(W28K) });
    expect(beat?.hero).toBe("UNDER A DAY");
    expect(beat?.sentence).toBe("All 5 were gone the day you first traded them.");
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
    expect(beat?.sentence).toBe("Shortest life: T*RD EB8y, less than a day. Longest: T*RD 8GXB, 3 days.");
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
    expect(beat?.sentence).toBe("Shortest life: T*RD EB8y, T*RD 8GXB and 1 more, less than a day. Longest: XMART, 5 days.");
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
    expect(beat?.sentence).toBe("Shortest life: DOOD, less than a day. Longest: PLTR, 6 months.");
  });

  it("leaves the context out when the checked count is unknown", () => {
    const beat = buildDoa({ dead: deadTokensOf(FKEY), checkedCount: null, extras: extrasOf(FKEY) });
    expect(beat?.context).toBeNull();
  });
});
