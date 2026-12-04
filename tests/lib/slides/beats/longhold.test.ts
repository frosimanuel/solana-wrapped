import { describe, expect, it } from "vitest";
import { buildLongHold } from "@/lib/slides/beats/longhold";
import { FKEY, TARD_A, TARD_B, W28K, W5FZF, withWaveC } from "./beat-fixtures";
import { extrasRich } from "@/tests/fixtures/extras-rich";

// Holds are SYNTHETIC (extras-rich or explicit); tokens on real fixtures are the real mints.
const ART = { symbol: "Art", mint: "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM" };

describe("buildLongHold", () => {
  it("heavy shape: 120 days is 4 months, with the typical and fastest lines", () => {
    const beat = buildLongHold(extrasRich.heavy);
    expect(beat?.hero).toBe("4 MONTHS");
    expect(beat?.sentence).toBe("You held BONK for 4 months, from your first buy on January 4 to your last sale on May 4.");
    expect(beat?.typicalLine).toBe("A typical hold was 6 days.");
    expect(beat?.fastestLine).toBe("Fastest: WIF, 3.5x in less than a day.");
  });

  it("leaves out the lines the extras do not carry", () => {
    const extras = withWaveC(FKEY, { holds: { longest: { token: ART, days: 9, from: "2026-10-01", to: "2026-10-10" } } });
    const beat = buildLongHold(extras);
    expect(beat?.hero).toBe("9 DAYS");
    expect(beat?.typicalLine).toBeNull();
    expect(beat?.fastestLine).toBeNull();
  });

  it("skips when the longest hold is under a day (that is BESTWORST's story), or there are no holds", () => {
    const same = withWaveC(FKEY, { holds: { longest: { token: ART, days: 0, from: "2026-10-03", to: "2026-10-03" } } });
    expect(buildLongHold(same)).toBeNull();
    expect(buildLongHold(withWaveC(FKEY, { holds: undefined }))).toBeNull();
    expect(buildLongHold(undefined)).toBeNull();
  });

  it("5FZf: window named when the history was cut", () => {
    const extras = withWaveC(W5FZF, { holds: { longest: { token: { symbol: "mihao", mint: "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump" }, days: 9, from: "2026-10-23", to: "2026-11-01" } } });
    expect(buildLongHold(extras)?.window).toBe("January 1 to November 13");
  });

  it("28K7: the two TARD mints are told apart", () => {
    const extras = withWaveC(W28K, { holds: { longest: { token: TARD_B, days: 3, from: "2026-10-06", to: "2026-10-09" }, fastest: { token: TARD_A, days: 0, multiple: 3.6 } } });
    const beat = buildLongHold(extras);
    expect(beat?.sentence).toContain("T*RD 8GXB");
    expect(beat?.fastestLine).toBe("Fastest: T*RD EB8y, 3.6x in less than a day.");
  });

  it("explains that a hold runs from the first buy to the last sale", () => {
    expect(buildLongHold(extrasRich.heavy)?.sentence).toMatch(/first buy .* last sale/);
  });
});
