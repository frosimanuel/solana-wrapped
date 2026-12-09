import { describe, expect, it } from "vitest";
import { buildTop5 } from "@/lib/slides/beats/top5";
import { TARD_A, TARD_B, PLAGUE, W28K, W5FZF, FKEY, withWaveC } from "./beat-fixtures";

// Swap counts and volumes are SYNTHETIC; tokens are the wallet's real mints and symbols.
const MIHAO = { symbol: "mihao", mint: "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump" };
const HYPURR = { symbol: "Hypurr", mint: "FSsgh7o8SvBDuZcxnShESZ175UWhwE4h2DgCLKvfpump" };
const PLTR = { symbol: "PLTR", mint: "2yfYzpFxvVUHmke4dgxereN24V4BNwEPjnRscs6dpump" };
const SCOOBY = { symbol: "Scooby", mint: "BrqirdqZ3MdfzhJkbZp9eUj89xA4ce8iKAuCbsUsEVre" };
const ART = { symbol: "Art", mint: "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM" };
const AI = { symbol: "AI", mint: "EP3eDfeZJpYYsNMFfvSLmXbjjJ7MdSRKWPJ3kBiGUaXu" };
const UBER = { symbol: "ÜBERCAT", mint: "G14DVXfTwWgb3iHNi1225TZytasEve9hM9CtvQnvFT3w" };

describe("buildTop5", () => {
  it("5FZf: five rows, number one mihao, and says the dollars are of the tokens we priced", () => {
    const extras = withWaveC(W5FZF, {
      topTokens: [
        { token: MIHAO, swaps: 120, volumeUsd: 20000 },
        { token: HYPURR, swaps: 80, volumeUsd: 9000 },
        { token: PLTR, swaps: 60 },
        { token: SCOOBY, swaps: 40 },
        { token: ART, swaps: 12 },
      ],
    });
    const beat = buildTop5(extras);
    expect(beat?.rows).toHaveLength(5);
    expect(beat?.hero).toBe("MIHAO");
    expect(beat?.sentence).toBe("Number one: MIHAO, 120 trades.");
    expect(beat?.setup).toBe("The tokens you traded most often.");
    expect(beat?.countdown.map((r) => r.rank)).toEqual([5, 4, 3, 2, 1]);
    expect(beat?.pricedNote).toContain("of the tokens we priced");
    expect(beat?.pricedNote).toContain("60");
  });

  it("no priced note when the budget did not cut the pricing (FKey)", () => {
    const extras = withWaveC(FKEY, { topTokens: [{ token: ART, swaps: 8 }, { token: UBER, swaps: 4 }, { token: AI, swaps: 2 }] });
    expect(buildTop5(extras)?.pricedNote).toBeNull();
  });

  it("FKey: three tokens count down 3, number one is Art", () => {
    const extras = withWaveC(FKEY, { topTokens: [{ token: ART, swaps: 8 }, { token: UBER, swaps: 4 }, { token: AI, swaps: 2 }] });
    const beat = buildTop5(extras);
    expect(beat?.rows).toHaveLength(3);
    expect(beat?.sentence).toBe("Number one: ART, 8 trades.");
  });

  it("four tokens still count down 3 (S2: fewer than 5 counts down 3)", () => {
    const extras = withWaveC(FKEY, { topTokens: [{ token: ART, swaps: 8 }, { token: UBER, swaps: 4 }, { token: AI, swaps: 2 }, { token: PLTR, swaps: 1 }] });
    expect(buildTop5(extras)?.rows).toHaveLength(3);
  });

  it("skips under 3 tokens, with no list, or with no extras", () => {
    expect(buildTop5(withWaveC(FKEY, { topTokens: [{ token: ART, swaps: 8 }, { token: UBER, swaps: 4 }] }))).toBeNull();
    expect(buildTop5(withWaveC(FKEY, { topTokens: undefined }))).toBeNull();
    expect(buildTop5(undefined)).toBeNull();
  });

  it("28K7: the two TARD mints are labelled apart in the rows and in the hero", () => {
    const extras = withWaveC(W28K, {
      topTokens: [{ token: TARD_A, swaps: 20 }, { token: TARD_B, swaps: 8 }, { token: PLAGUE, swaps: 5 }],
    });
    const beat = buildTop5(extras);
    expect(beat?.rows.map((r) => r.label)).toEqual(["T*RD EB8y", "T*RD 8GXB", "PLAGUENUT"]);
    expect(beat?.hero).toBe("T*RD EB8y");
  });

  it("names a tie for first place instead of crowning one token", () => {
    const extras = withWaveC(FKEY, { topTokens: [{ token: ART, swaps: 6 }, { token: UBER, swaps: 6 }, { token: AI, swaps: 2 }] });
    expect(buildTop5(extras)?.sentence).toBe("Number one: ART, 6 trades. ÜBERCAT matched it.");
  });

  it("keeps every hero within the token chip length", () => {
    const long = { symbol: "AVeryLongTokenSymbolName", mint: "LongMint111111111111111111111111111111111111" };
    const extras = withWaveC(FKEY, { topTokens: [{ token: long, swaps: 9 }, { token: UBER, swaps: 4 }, { token: AI, swaps: 2 }] });
    expect((buildTop5(extras)?.hero ?? "").length).toBeLessThanOrEqual(12);
  });
});

describe("buildTop5 ties", () => {
  it("a tie on the trade count goes to the token that moved more dollars, then to the report's order", () => {
    const extras = withWaveC(FKEY, {
      topTokens: [
        { token: ART, swaps: 5, volumeUsd: 100 },
        { token: UBER, swaps: 5, volumeUsd: 900 },
        { token: AI, swaps: 5 },
        { token: MIHAO, swaps: 9 },
        { token: PLTR, swaps: 1 },
      ],
    });
    expect(buildTop5(extras)?.rows.map((r) => r.label)).toEqual(["MIHAO", "ÜBERCAT", "ART", "AI", "PLTR"]);
  });
});
