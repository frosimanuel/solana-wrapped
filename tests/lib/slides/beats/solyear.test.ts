import { describe, expect, it } from "vitest";
import { buildSolYear } from "@/lib/slides/beats/solyear";
import { FKEY, W28K, W5FZF, extrasOf, withWaveC } from "./beat-fixtures";
import { extrasRich } from "@/tests/fixtures/extras-rich";

// solYear is SYNTHETIC (extras-rich or explicit); solStory is the real fixture's.
const YEAR = {
  first: { date: "2026-01-01", usd: 120 },
  last: { date: "2026-11-30", usd: 80 },
  high: { date: "2026-01-20", usd: 150 },
  low: { date: "2026-06-10", usd: 60 },
  worstDay: { date: "2026-02-05", pct: -12 },
  points: [["2026-01-01", 120], ["2026-06-10", 60], ["2026-11-30", 80]] as [string, number][],
  windowEnd: "2026-11-30",
};

describe("buildSolYear", () => {
  it("heavy shape: hero is the move, the line is the points as given", () => {
    const beat = buildSolYear(extrasRich.heavy);
    expect(beat?.hero).toBe("DOWN 33%");
    expect(beat?.sentence).toBe("SOL went from $120 on Jan 1 to $80 on Nov 30.");
    expect(beat?.extremesLine).toBe("High: $150 on Jan 20. Low: $60 on Jun 10.");
    expect(beat?.line?.points).toEqual(extrasRich.heavy.solYear?.points);
  });

  it("labels the line as SOL's price, not the wallet's, and says it is daily data", () => {
    const beat = buildSolYear(extrasRich.heavy);
    expect(beat?.line?.label).toContain("SOL's price, not your chart");
    expect(beat?.line?.label).toMatch(/daily/i);
  });

  it("28K7: shows the comparison half from the real solStory when the window is whole", () => {
    const extras = withWaveC(W28K, { solYear: YEAR });
    const beat = buildSolYear(extras);
    expect(beat?.comparison).toEqual({ plainSol: "-$128", you: "+$157", sentence: "If you had just held SOL: -$128. You: +$157." });
  });

  it("FKey: plain SOL about flat is told as flat, not as a gain", () => {
    const extras = withWaveC(FKEY, { solYear: YEAR });
    expect(buildSolYear(extras)?.comparison?.plainSol).toBe("about flat");
  });

  it("5FZf: window cut at November 13 names the window and drops the comparison (solToUsd is the bake-time price)", () => {
    const extras = withWaveC(W5FZF, { solYear: { ...YEAR, windowEnd: "2026-11-13", last: { date: "2026-11-13", usd: 80 } } });
    const beat = buildSolYear(extras);
    expect(beat?.window).toBe("January 1 to November 13");
    expect(beat?.comparison).toBeNull();
  });

  it("without solYear but with a whole-window solStory, falls back to the comparison only (no line; derived: 28K7 with solYear deleted)", () => {
    const noSolYear = structuredClone(extrasOf(W28K));
    delete noSolYear.solYear;
    const beat = buildSolYear(noSolYear);
    expect(beat?.line).toBeNull();
    expect(beat?.sentence).toBe("SOL went from $83 to $69 while you were trading.");
    expect(beat?.comparison?.you).toBe("+$157");
  });

  it("skips with neither solYear nor a usable solStory", () => {
    // Derived: the real fixtures now carry solYear, so delete it (and the story) by name.
    const noYearNoStory = structuredClone(extrasOf(W5FZF));
    delete noYearNoStory.solYear;
    expect(buildSolYear(noYearNoStory)).toBeNull();
    const fkeyBare = structuredClone(extrasOf(FKEY));
    delete fkeyBare.solYear;
    delete fkeyBare.solStory;
    expect(buildSolYear(fkeyBare)).toBeNull();
    expect(buildSolYear(undefined)).toBeNull();
  });

  it("calls a move under 1% flat", () => {
    const extras = withWaveC(W28K, { solYear: { ...YEAR, last: { date: "2026-11-30", usd: 120.5 } } });
    expect(buildSolYear(extras)?.hero).toBe("FLAT");
  });

  it("an up year reads UP", () => {
    const extras = withWaveC(W28K, { solYear: { ...YEAR, last: { date: "2026-11-30", usd: 180 } } });
    expect(buildSolYear(extras)?.hero).toBe("UP 50%");
  });
});
