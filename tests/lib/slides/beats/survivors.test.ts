import { describe, expect, it } from "vitest";
import { buildSurvivors } from "@/lib/slides/beats/survivors";
import { FKEY, W28K, W5FZF, extrasOf, withWaveC } from "./beat-fixtures";

// A survivors wallet does not exist among the baked fixtures; the dead list is empty by construction (SYNTHETIC),
// the token counts are the real fixtures'.
describe("buildSurvivors", () => {
  it("all checked tokens still trade (FKey counts: 6 tokens)", () => {
    const beat = buildSurvivors({ dead: [], checkedCount: 6, extras: extrasOf(FKEY) });
    expect(beat?.hero).toBe("ALL 6");
    expect(beat?.sentence).toBe("All 6 tokens we checked, the ones you traded most, are still trading.");
    expect(beat?.setup).toBe("STILL STANDING.");
  });

  it("when the check was capped, says the checked tokens are the most traded (5FZf, 25 of 133)", () => {
    const beat = buildSurvivors({ dead: [], checkedCount: 25, extras: extrasOf(W5FZF) });
    expect(beat?.sentence).toBe("All 25 tokens we checked, the ones you traded most, are still trading.");
    expect(beat?.window).toBe("January 1 to November 13");
  });

  it("skips when anything died (28K7)", () => {
    const dead = [{ mint: "m", symbol: "TARD", deathDate: "2026-10-06" }];
    expect(buildSurvivors({ dead, checkedCount: 12, extras: extrasOf(W28K) })).toBeNull();
  });

  it("skips with no graveyard section, or when nothing was checked", () => {
    expect(buildSurvivors({ dead: null, checkedCount: null, extras: extrasOf(FKEY) })).toBeNull();
    expect(buildSurvivors({ dead: [], checkedCount: 0, extras: extrasOf(FKEY) })).toBeNull();
    expect(buildSurvivors({ dead: [], checkedCount: null, extras: extrasOf(FKEY) })).toBeNull();
  });

  it("says 1 token, not 1 tokens", () => {
    const extras = withWaveC(FKEY, { totals: { tokenCount: 1, volumeUsd: 50, activeDays: 1 } });
    expect(buildSurvivors({ dead: [], checkedCount: 1, extras })?.sentence).toBe("The 1 token we checked is still trading.");
  });
});
