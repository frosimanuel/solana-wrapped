import { describe, expect, it } from "vitest";
import { PRICES, estimateClip, estimateStill, estimateBatch, wouldExceedCap } from "../../../scripts/motion/lib/cost";

describe("price table", () => {
  it("carries a source and a date so the manifest can cite it", () => {
    expect(PRICES.source).toMatch(/^https:\/\//);
    expect(PRICES.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("has the published image prices", () => {
    expect(PRICES.imageUsd["gemini-3.1-flash-image"]?.["1K"]).toBeCloseTo(0.067);
    expect(PRICES.imageUsd["gemini-3.1-flash-image"]?.["2K"]).toBeCloseTo(0.101);
  });
  it("has the published video output rate: 12 USD per 1M tokens, 5792 tokens per second at 720p", () => {
    expect(PRICES.video.outputUsdPerMillionTokens).toBe(12);
    expect(PRICES.video.tokensPerSecond["720p"]).toBe(5792);
    expect(PRICES.video.tokensPerSecond["360p"]).toBe(1931);
    expect(PRICES.video.tokensPerSecond["1080p"]).toBe(8688);
  });
});

describe("estimateStill", () => {
  it("multiplies the per-image price by the count", () => {
    expect(estimateStill({ model: "gemini-3.1-flash-image", size: "1K", count: 3 })).toBeCloseTo(0.201, 5);
  });
  it("throws on an unknown model or size instead of guessing", () => {
    expect(() => estimateStill({ model: "nope", size: "1K", count: 1 })).toThrow(/unknown image model/i);
    expect(() => estimateStill({ model: "gemini-3.1-flash-image", size: "9K", count: 1 })).toThrow(/unknown image size/i);
  });
});

describe("estimateClip", () => {
  it("is about 0.07 USD per second at 720p, plus a small input allowance", () => {
    const six = estimateClip({ resolution: "720p", seconds: 6, inputImages: 2 });
    const outputOnly = (5792 * 6 * 12) / 1_000_000;
    expect(six).toBeGreaterThan(outputOnly);
    expect(six).toBeLessThan(outputOnly + 0.05);
    expect(outputOnly).toBeCloseTo(0.417, 2);
  });
  it("rejects durations outside 3 to 15 s and first-and-last above 10 s", () => {
    expect(() => estimateClip({ resolution: "720p", seconds: 2, inputImages: 1 })).toThrow(/3 to 15/);
    expect(() => estimateClip({ resolution: "720p", seconds: 16, inputImages: 1 })).toThrow(/3 to 15/);
    expect(() => estimateClip({ resolution: "720p", seconds: 11, inputImages: 2 })).toThrow(/first and last/i);
    expect(() => estimateClip({ resolution: "720p", seconds: 10, inputImages: 2 })).not.toThrow();
  });
  it("rejects a non-whole number of seconds", () => {
    expect(() => estimateClip({ resolution: "720p", seconds: 6.5, inputImages: 1 })).toThrow(/whole/i);
  });
});

describe("batch and cap", () => {
  it("sums stills and clips", () => {
    const total = estimateBatch({
      stills: [{ model: "gemini-3.1-flash-image", size: "1K", count: 2 }],
      clips: [{ resolution: "720p", seconds: 6, inputImages: 2 }],
    });
    expect(total).toBeCloseTo(estimateStill({ model: "gemini-3.1-flash-image", size: "1K", count: 2 }) + estimateClip({ resolution: "720p", seconds: 6, inputImages: 2 }), 6);
  });
  it("blocks a batch that would cross the cap, counting what is already spent", () => {
    expect(wouldExceedCap({ spentUsd: 11, batchUsd: 0.9, capUsd: 12 })).toBe(false);
    expect(wouldExceedCap({ spentUsd: 11, batchUsd: 1.01, capUsd: 12 })).toBe(true);
    expect(wouldExceedCap({ spentUsd: 0, batchUsd: 12, capUsd: 12 })).toBe(false);
  });
});
