import { describe, expect, it } from "vitest";
import { NFTS_PUNCHLINES } from "@/lib/slides/copy";
import { buildNfts, NFTS_NAME_MAX } from "@/lib/slides/beats/nfts";
import { withWaveC, FKEY } from "./beat-fixtures";

// All NFT blocks are SYNTHETIC: the baked fixtures carry no extras.nfts.
const ASOF = "2026-12-14T09:30:00.000Z";
function beat(nfts: Record<string, unknown> | undefined): ReturnType<typeof buildNfts> {
  return buildNfts(withWaveC(FKEY, { nfts }));
}
function block(over: Record<string, unknown>): Record<string, unknown> {
  return { count: 12, compressed: 4, collections: 3, largestCollection: 1, asOf: ASOF, ...over };
}
const MAD = { id: "SYNTHETIC", name: "Mad Lads" };

describe("buildNfts", () => {
  it("a) the top collection is part of the wallet", () => {
    const b = beat(block({ count: 1284, topCollection: { ...MAD, count: 17 }, largestCollection: 17 }));
    expect(b?.punchline.text).toBe("17 of the 1,284 NFTs here are Mad Lads. The rest keep them company.");
    expect(b?.punchline.id).toBe("nfts-some-of-them");
    expect(b?.asOfLabel).toBe("December 14");
  });
  it("b) the top collection is every NFT", () => {
    const b = beat(block({ count: 5, topCollection: { ...MAD, count: 5 }, largestCollection: 5 }));
    expect(b?.punchline.text).toBe("All 5 NFTs here are Mad Lads. One collection, start to finish.");
  });
  it("c) no named top collection and no two from the same collection", () => {
    expect(beat(block({ count: 9, largestCollection: 1 }))?.punchline.text).toBe("9 NFTs here, and no two from the same collection.");
    expect(beat(block({ count: 9, largestCollection: 0, collections: 0 }))?.punchline.text).toBe("9 NFTs here, and no two from the same collection.");
  });
  it("d) an unnamed big collection falls to the plain line, never 'no two from the same'", () => {
    expect(beat(block({ count: 9, largestCollection: 4 }))?.punchline.text).toBe("9 NFTs sit in this wallet right now.");
  });
  it("skips when absent or under three NFTs, shows from three", () => {
    expect(buildNfts(withWaveC(FKEY, {}))).toBeNull();
    expect(beat(block({ count: 2 }))).toBeNull();
    expect(beat(block({ count: 3 }))?.count).toBe(3);
  });
  it("adds the year to the as-of date when it is not 2026", () => {
    expect(beat(block({ asOf: "2027-01-02T00:00:00.000Z" }))?.asOfLabel).toBe("January 2, 2027");
  });
  it("shows the name as given, shortened past the cap", () => {
    const long = "A Very Long Collection Name Indeed";
    const text = beat(block({ count: 30, topCollection: { id: "SYNTHETIC", name: long, count: 7 }, largestCollection: 7 }))?.punchline.text ?? "";
    expect(text).toContain(`${long.slice(0, NFTS_NAME_MAX - 3)}...`);
    expect(beat(block({ count: 30, topCollection: { ...MAD, name: "xyz lads", count: 7 }, largestCollection: 7 }))?.punchline.text).toContain("xyz lads");
  });
  it("every variant is under 90 characters with count 1,284 and a 25-character name", () => {
    const name = "N".repeat(25);
    const cases = [
      block({ count: 1284, topCollection: { id: "SYNTHETIC", name, count: 1283 }, largestCollection: 1283 }),
      block({ count: 1284, topCollection: { id: "SYNTHETIC", name, count: 1284 }, largestCollection: 1284 }),
      block({ count: 1284, largestCollection: 1 }),
      block({ count: 1284, largestCollection: 40 }),
    ];
    const ids = new Set<string>();
    for (const c of cases) {
      const p = beat(c)?.punchline;
      expect(p?.text.length).toBeLessThan(90);
      expect(p?.text).not.toMatch(/\{|\}/);
      ids.add(p?.id ?? "");
    }
    expect(ids.size).toBe(4);
  });
  it("never names a collection whose name is a link: spam drops verify their own collections", () => {
    const spam = ["Visit claim-sol.xyz", "https://free.example", "www.reward.io drop", "t.me/airdropbot", "SOLDROP.COM"];
    for (const name of spam) {
      const b = beat(block({ count: 40, topCollection: { id: "SYNTHETIC", name, count: 30 }, largestCollection: 30 }));
      expect(b?.top).toBeNull();
      expect(b?.punchline.text).toBe("40 NFTs sit in this wallet right now.");
    }
    // A dot alone is not a link.
    expect(beat(block({ count: 40, topCollection: { id: "SYNTHETIC", name: "Mr. Lads", count: 30 }, largestCollection: 30 }))?.top?.name).toBe("Mr. Lads");
  });
  it("masks a slur in a collection name, in the punchline and the row (D-061)", () => {
    const b = beat(block({ count: 40, topCollection: { id: "SYNTHETIC", name: "tard club", count: 30 }, largestCollection: 30 }));
    expect(b?.top?.name).toBe("t*rd club");
    expect(b?.punchline.text).toContain("t*rd club");
  });
  it("the copy never says mint, collected, let go or a price", () => {
    expect(JSON.stringify(NFTS_PUNCHLINES)).not.toMatch(/mint|collected|let go|floor|worth|\$/i);
  });
});
