import { describe, expect, it } from "vitest";
import { buildQuiz } from "@/lib/slides/beats/quiz";
import { hash32 } from "@/lib/slides/beats/shared";
import { FKEY, W28K, W5FZF, TARD_A, TARD_B, PLAGUE, XMART, SATOSHI, extrasOf, tradeCountOf, withWaveC } from "./beat-fixtures";

const A5FZF = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ"; // hash32 % 4 = 3
const AFKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND"; // hash32 % 4 = 1
const A28K = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K"; // hash32 % 4 = 0

describe("buildQuiz, Q1 trades", () => {
  it("5FZf (640 trades): round buckets, the answer sits at hash32(address) % 4, window named", () => {
    const beat = buildQuiz({ address: A5FZF, tradeCount: tradeCountOf(W5FZF), extras: extrasOf(W5FZF) }, ["trades"]);
    expect(beat?.kind).toBe("trades");
    expect(beat?.chips.map((c) => c.label)).toEqual(["Under 200", "200 to 299", "300 to 499", "500 or more"]);
    expect(beat?.answerIndex).toBe(hash32(A5FZF) % 4);
    expect(beat?.answerIndex).toBe(3);
    expect(beat?.question).toBe("How many trades did you make from January 1 to November 13?");
    expect(beat?.answerLabel).toBe("640");
    expect(beat?.chips[beat.answerIndex]?.isAnswer).toBe(true);
  });

  it("FKey (14 trades): the answer is in the bucket at index 1", () => {
    const beat = buildQuiz({ address: AFKEY, tradeCount: tradeCountOf(FKEY), extras: extrasOf(FKEY) }, ["trades"]);
    expect(beat?.chips.map((c) => c.label)).toEqual(["Under 20", "20 to 29", "30 to 49", "50 or more"]);
    expect(beat?.answerIndex).toBe(1);
    expect(beat?.question).toBe("How many trades did you make this year?");
    expect(beat?.answerLabel).toBe("24");
  });

  it("a 2-trade lowest edge reads 1, not Under 2 (review 5, 5wnt)", () => {
    const labels = ["a", "b", "c", "d", "e"].map((address) => buildQuiz({ address, tradeCount: 3, extras: extrasOf(FKEY) }, ["trades"])?.chips.map((c) => c.label));
    expect(labels).toContainEqual(["1", "2", "3 to 4", "5 or more"]);
    expect(labels.flat()).not.toContain("Under 2");
  });

  it("the real value always falls in the answer bucket and in no other (every position)", () => {
    for (const address of ["a", "b", "c", "d", "e", "f", "g", "h", AFKEY, A5FZF, A28K]) {
      for (const value of [2, 3, 7, 14, 35, 99, 100, 640, 1234]) {
        const beat = buildQuiz({ address, tradeCount: value, extras: extrasOf(FKEY) }, ["trades"]);
        expect(beat).not.toBeNull();
        const answers = beat?.chips.filter((c) => c.isAnswer).length;
        expect(answers).toBe(1);
        const bucket = beat?.chips[beat.answerIndex];
        expect(bucket?.min).toBeLessThanOrEqual(value);
        expect(value).toBeLessThan(bucket?.max ?? Infinity);
      }
    }
  });

  it("is stable: the same address gives the same quiz every time", () => {
    const input = { address: A28K, tradeCount: 35, extras: extrasOf(W28K) };
    expect(buildQuiz(input, ["trades"])).toEqual(buildQuiz(input, ["trades"]));
  });

  it("position is capped when the value is too small for the hash position (2 trades, hash % 4 = 3)", () => {
    const beat = buildQuiz({ address: A5FZF, tradeCount: 2, extras: extrasOf(FKEY) }, ["trades"]);
    expect(beat?.answerIndex).toBeLessThan(3);
    expect(beat?.chips[beat.answerIndex]?.isAnswer).toBe(true);
  });

  it("skips under 2 trades", () => {
    expect(buildQuiz({ address: AFKEY, tradeCount: 1, extras: extrasOf(FKEY) }, ["trades"])).toBeNull();
    expect(buildQuiz({ address: AFKEY, tradeCount: 0, extras: undefined }, ["trades"])).toBeNull();
  });

  it("feedback is kind and carries no crowd statistic", () => {
    const beat = buildQuiz({ address: AFKEY, tradeCount: 14, extras: extrasOf(FKEY) }, ["trades"]);
    expect(beat?.rightLine).toBe("Right on.");
    expect(beat?.wrongLine).toBe("Not quite. It was 14.");
    const text = JSON.stringify(beat);
    expect(text).not.toMatch(/most people|everyone|other wallets|average/i);
    expect(beat?.setup).toBe("Before the receipt: take a guess.");
  });
});

describe("buildQuiz, Q2 top token", () => {
  // Swap counts are SYNTHETIC; the tokens are 28K7's real ones.
  const extras28 = withWaveC(W28K, {
    topTokens: [{ token: TARD_A, swaps: 20 }, { token: TARD_B, swaps: 8 }, { token: PLAGUE, swaps: 5 }, { token: XMART, swaps: 2 }, { token: SATOSHI, swaps: 1 }],
  });

  it("28K7: the answer is the top token, decoys are the wallet's own tokens, the two TARD are labelled apart", () => {
    const beat = buildQuiz({ address: A28K, tradeCount: 35, extras: extras28 }, ["top-token"]);
    expect(beat?.kind).toBe("top-token");
    // "Most often" names the ranking: swap count, the same as the Top five.
    expect(beat?.question).toBe("Which token did you trade most often?");
    expect(beat?.chips).toHaveLength(4);
    const labels = beat?.chips.map((c) => c.label) ?? [];
    expect(new Set(labels).size).toBe(4);
    expect(labels.filter((l) => l.startsWith("T*RD")).every((l) => /^T\*RD [0-9A-Za-z]{4}$/.test(l))).toBe(true);
    const answer = beat?.chips[beat.answerIndex];
    expect(answer?.label).toBe("T*RD EB8y");
    expect(answer?.isAnswer).toBe(true);
    expect(beat?.answerLabel).toBe("T*RD EB8y");
  });

  it("answer position is hash32(address) % chip count", () => {
    for (const address of [A28K, AFKEY, A5FZF, "x1", "x2", "x3"]) {
      const beat = buildQuiz({ address, tradeCount: 35, extras: extras28 }, ["top-token"]);
      expect(beat?.answerIndex).toBe(hash32(address) % (beat?.chips.length ?? 1));
    }
  });

  it("decoys never include a token the wallet did not trade", () => {
    const beat = buildQuiz({ address: A28K, tradeCount: 35, extras: extras28 }, ["top-token"]);
    const allowed = new Set(["T*RD EB8y", "T*RD 8GXB", "PLAGUENUT", "XMART", "SATOSHI", "SI"]);
    expect(beat?.chips.every((c) => allowed.has(c.label))).toBe(true);
  });

  it("skips with a single token, or when the top two tie", () => {
    const single = withWaveC(FKEY, { totals: { tokenCount: 1, volumeUsd: 10, activeDays: 1, topToken: { symbol: "Art", mint: "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM" } }, win: undefined, loss: undefined, counterfactuals: [], busiest: undefined });
    expect(buildQuiz({ address: AFKEY, tradeCount: 14, extras: single }, ["top-token"])).toBeNull();
    const tie = withWaveC(W28K, { topTokens: [{ token: TARD_A, swaps: 8 }, { token: PLAGUE, swaps: 8 }] });
    expect(buildQuiz({ address: A28K, tradeCount: 35, extras: tie }, ["top-token"])).toBeNull();
  });
});

describe("buildQuiz, Q3 busiest month", () => {
  // Monthly counts are SYNTHETIC.
  const monthly = [{ month: "2026-08", swaps: 4 }, { month: "2026-09", swaps: 9 }, { month: "2026-10", swaps: 30 }, { month: "2026-11", swaps: 12 }];
  const extras = withWaveC(W28K, { rhythm: { activeDays: [{ date: "2026-10-06", swaps: 6 }], monthly } });

  it("asks for the busiest month: four distinct months, one right, stable position", () => {
    const beat = buildQuiz({ address: A28K, tradeCount: 55, extras }, ["busiest-month"]);
    expect(beat?.kind).toBe("busiest-month");
    expect(beat?.question).toBe("Which month was busiest?");
    expect(beat?.answerLabel).toBe("October");
    expect(beat?.chips).toHaveLength(4);
    expect(new Set(beat?.chips.map((c) => c.label)).size).toBe(4);
    expect(beat?.chips[beat.answerIndex]?.label).toBe("October");
    expect(beat?.answerIndex).toBe(hash32(A28K) % 4);
    expect(buildQuiz({ address: A28K, tradeCount: 55, extras }, ["busiest-month"])).toEqual(beat);
  });

  it("skips under 3 active months, or when the top two months tie", () => {
    const two = withWaveC(W28K, { rhythm: { activeDays: [{ date: "2026-10-06", swaps: 6 }], monthly: monthly.slice(0, 2) } });
    expect(buildQuiz({ address: A28K, tradeCount: 35, extras: two }, ["busiest-month"])).toBeNull();
    const tie = withWaveC(W28K, { rhythm: { activeDays: [{ date: "2026-10-06", swaps: 6 }], monthly: [{ month: "2026-08", swaps: 9 }, { month: "2026-09", swaps: 9 }, { month: "2026-10", swaps: 3 }] } });
    expect(buildQuiz({ address: A28K, tradeCount: 35, extras: tie }, ["busiest-month"])).toBeNull();
  });
});

describe("buildQuiz, kind order", () => {
  // FKey's real top tokens tie at 3 swaps each (4 tokens), so Q2 is not built and the order falls through to trades.
  it("FKey's real data: the top-token question is skipped on the 3-swap tie and the order falls to trades", () => {
    const beat = buildQuiz({ address: AFKEY, tradeCount: 24, extras: extrasOf(FKEY) }, ["busiest-month", "top-token", "trades"]);
    expect(beat?.kind).toBe("trades");
  });

  it("takes the first kind in the order that can be built (derived: FKey with the tie broken, topTokens[0] at 4 swaps)", () => {
    const tieBroken = structuredClone(extrasOf(FKEY));
    const first = tieBroken.topTokens?.[0];
    if (first === undefined) throw new Error("FKey fixture has no topTokens");
    first.swaps = 4;
    const beat = buildQuiz({ address: AFKEY, tradeCount: 24, extras: tieBroken }, ["busiest-month", "top-token", "trades"]);
    // Under 3 active months: Q3 fails, Q2 runs.
    expect(beat?.kind).toBe("top-token");
  });

  it("returns null when no kind can be built", () => {
    expect(buildQuiz({ address: AFKEY, tradeCount: 1, extras: undefined }, ["trades", "top-token", "busiest-month"])).toBeNull();
  });
});

describe("buildQuiz, Q2 answer is the Top five's leader (data-consistency lane)", () => {
  it("28K7 real fixture: the answer is SI (9 swaps, Top five No. 1), not TARD (top by dollars)", () => {
    const beat = buildQuiz({ address: A28K, tradeCount: 35, extras: extrasOf(W28K) }, ["top-token"]);
    expect(beat?.answerLabel).toBe("SI");
  });
});
