import { describe, expect, it } from "vitest";
import {
  appendLedger,
  emptyManifest,
  manifestSchema,
  promptSchema,
  totalSpentUsd,
  type Manifest,
} from "../../../scripts/motion/lib/manifest";

const entry = {
  id: "l-001",
  kind: "still" as const,
  model: "gemini-3.1-flash-image",
  promptId: "gift-first",
  seed: 11,
  outputs: ["stills/gift-first-a.png"],
  estimatedCostUsd: 0.067,
  createdAt: "2026-12-04T19:00:00.000Z",
};

describe("manifest schema", () => {
  it("accepts an empty manifest", () => {
    const m = emptyManifest({ spendCapUsd: 12 });
    expect(manifestSchema.safeParse(m).success).toBe(true);
    expect(m.ledger).toEqual([]);
    expect(m.assets).toEqual([]);
  });
  it("rejects a ledger entry with a negative cost or no outputs", () => {
    const m = emptyManifest({ spendCapUsd: 12 });
    expect(manifestSchema.safeParse({ ...m, ledger: [{ ...entry, estimatedCostUsd: -1 }] }).success).toBe(false);
    expect(manifestSchema.safeParse({ ...m, ledger: [{ ...entry, outputs: [] }] }).success).toBe(false);
  });
  it("accepts a ledger entry that failed with no outputs when status is failed", () => {
    const m = emptyManifest({ spendCapUsd: 12 });
    expect(manifestSchema.safeParse({ ...m, ledger: [{ ...entry, outputs: [], status: "failed", note: "blocked" }] }).success).toBe(true);
  });
  it("rejects an unknown kind and a missing model", () => {
    const m = emptyManifest({ spendCapUsd: 12 });
    expect(manifestSchema.safeParse({ ...m, ledger: [{ ...entry, kind: "audio" }] }).success).toBe(false);
    const { model: _model, ...noModel } = entry;
    expect(manifestSchema.safeParse({ ...m, ledger: [noModel] }).success).toBe(false);
  });
  it("requires a shipped asset to name its files, sizes and green check", () => {
    const m = emptyManifest({ spendCapUsd: 12 });
    const asset = {
      id: "intro-gift",
      promptId: "gift",
      mp4: "motion/intro-gift.mp4",
      webm: "motion/intro-gift.webm",
      poster: "motion/intro-gift.webp",
      width: 720,
      height: 1280,
      seconds: 6,
      bytes: { mp4: 500000, webm: 400000, poster: 30000 },
      greenCheck: { ok: true, framesChecked: 24, worstFraction: 0 },
    };
    expect(manifestSchema.safeParse({ ...m, assets: [asset] }).success).toBe(true);
    expect(manifestSchema.safeParse({ ...m, assets: [{ ...asset, greenCheck: undefined }] }).success).toBe(false);
  });
});

describe("ledger", () => {
  it("appends without mutating and sums the spend", () => {
    const m = emptyManifest({ spendCapUsd: 12 });
    const m2 = appendLedger(m, entry);
    const m3 = appendLedger(m2, { ...entry, id: "l-002", estimatedCostUsd: 0.5 });
    expect(m.ledger).toHaveLength(0);
    expect(m3.ledger).toHaveLength(2);
    expect(totalSpentUsd(m3)).toBeCloseTo(0.567);
  });
  it("refuses a duplicate id", () => {
    const m = appendLedger(emptyManifest({ spendCapUsd: 12 }), entry);
    expect(() => appendLedger(m, entry)).toThrow(/duplicate/i);
  });
  it("refuses an entry that would push the total past the cap", () => {
    const m: Manifest = emptyManifest({ spendCapUsd: 1 });
    expect(() => appendLedger(m, { ...entry, estimatedCostUsd: 1.5 })).toThrow(/cap/i);
  });
});

describe("prompt files", () => {
  const prompt = {
    id: "gift-first",
    kind: "still",
    description: "closed gift box",
    text: "A glossy wrapped gift box centred on a flat near-black background.",
    aspectRatio: "9:16",
  };
  it("accepts a still prompt", () => {
    expect(promptSchema.safeParse(prompt).success).toBe(true);
  });
  it("accepts a clip prompt that names its first and last still", () => {
    const clip = { id: "gift-clip", kind: "clip", description: "d", text: "t", firstFrame: "gift-first", lastFrame: "gift-last", seconds: 6, resolution: "720p", aspectRatio: "9:16" };
    expect(promptSchema.safeParse(clip).success).toBe(true);
  });
  it("rejects a clip longer than 10 s with two frames", () => {
    const clip = { id: "c", kind: "clip", description: "d", text: "t", firstFrame: "a", lastFrame: "b", seconds: 12, resolution: "720p", aspectRatio: "9:16" };
    expect(promptSchema.safeParse(clip).success).toBe(false);
  });
  it("rejects prompt text that names a brand, service or artist from the banned list", () => {
    expect(promptSchema.safeParse({ ...prompt, text: "In the style of Spotify Wrapped, a gift box" }).success).toBe(false);
    expect(promptSchema.safeParse({ ...prompt, text: "Pixar style gift box" }).success).toBe(false);
  });
  it("allows the words no logos and no green, which prompts need", () => {
    expect(promptSchema.safeParse({ ...prompt, text: "a gift box, no text, no logos, no green or teal" }).success).toBe(true);
  });
});
