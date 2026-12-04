import { describe, expect, it } from "vitest";
import { buildHeld } from "@/lib/slides/beats/held";
import { TARD_A, TARD_B, W28K, W5FZF, FKEY, withWaveC } from "./beat-fixtures";
import { extrasRich } from "@/tests/fixtures/extras-rich";

// Holdings are SYNTHETIC (extras-rich or explicit patches); tokens on real fixtures are the real mints.
describe("buildHeld", () => {
  it("builds the hero and rows from holdings (holder shape)", () => {
    const beat = buildHeld(extrasRich.holder);
    expect(beat?.hero).toBe("$2,100");
    expect(beat?.rows.map((r) => r.label)).toEqual(["WIF", "BONK"]);
    expect(beat?.sentence).toBe("You are still holding 4 tokens, worth about $2,100.");
    expect(beat?.truncated).toBe(false);
  });

  it("says 'top five we could see' when the snapshot was cut (5FZf, 50 of 79)", () => {
    const extras = withWaveC(W5FZF, {
      holdings: { totalValueUsd: 3100, count: 50, truncated: true, top: [{ token: { symbol: "mihao", mint: "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump" }, valueUsd: 900 }] },
    });
    const beat = buildHeld(extras);
    expect(beat?.truncated).toBe(true);
    expect(beat?.sentence).toContain("top five we could see");
    expect(beat?.sentence).not.toContain("You are still holding 50 tokens");
    expect(beat?.window).toBe("January 1 to November 13");
  });

  it("drops $0 rows: a free token is never shown as value", () => {
    const extras = withWaveC(FKEY, {
      holdings: { totalValueUsd: 55, count: 2, truncated: false, top: [{ token: { symbol: "Art" }, valueUsd: 55 }, { token: { symbol: "AI" }, valueUsd: 0 }] },
    });
    expect(buildHeld(extras)?.rows.map((r) => r.label)).toEqual(["ART"]);
  });

  it("skips with no holdings, an empty list, only zero-value rows, or no extras", () => {
    expect(buildHeld(withWaveC(FKEY, { holdings: undefined }))).toBeNull();
    expect(buildHeld(withWaveC(FKEY, { holdings: { totalValueUsd: 0, count: 0, truncated: false, top: [] } }))).toBeNull();
    expect(buildHeld(withWaveC(FKEY, { holdings: { totalValueUsd: 0, count: 1, truncated: false, top: [{ token: { symbol: "AI" }, valueUsd: 0 }] } }))).toBeNull();
    expect(buildHeld(undefined)).toBeNull();
  });

  it("sorts rows by value, biggest first", () => {
    const extras = withWaveC(FKEY, {
      holdings: { totalValueUsd: 70, count: 2, truncated: false, top: [{ token: { symbol: "AI" }, valueUsd: 20 }, { token: { symbol: "Art" }, valueUsd: 50 }] },
    });
    expect(buildHeld(extras)?.rows.map((r) => r.label)).toEqual(["ART", "AI"]);
  });

  it("28K7: the two TARD mints are labelled apart", () => {
    const extras = withWaveC(W28K, {
      holdings: { totalValueUsd: 40, count: 2, truncated: false, top: [{ token: TARD_A, valueUsd: 30 }, { token: TARD_B, valueUsd: 10 }] },
    });
    expect(buildHeld(extras)?.rows.map((r) => r.label)).toEqual(["T*RD EB8y", "T*RD 8GXB"]);
  });

  it("says 1 token, not 1 tokens", () => {
    const extras = withWaveC(FKEY, { holdings: { totalValueUsd: 55, count: 1, truncated: false, top: [{ token: { symbol: "Art" }, valueUsd: 55 }] } });
    expect(buildHeld(extras)?.sentence).toBe("You are still holding 1 token, worth about $55.");
  });
});
