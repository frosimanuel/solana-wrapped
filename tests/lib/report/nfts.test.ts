import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AssetsByOwnerPage, OwnerAsset } from "@/lib/clients/helius";
import { fetchNftSummary, NFT_INTERFACES, readNfts, summarizeNfts } from "@/lib/report/nfts";

const AS_OF = "2026-12-14T10:00:00.000Z";

function page(items: readonly OwnerAsset[], extra: Partial<AssetsByOwnerPage> = {}): AssetsByOwnerPage {
  return { items, malformed: 0, limit: 1000, full: false, ...extra };
}

function nft(id: string, collection?: { id: string; name?: string; verified?: boolean }, extra: Partial<OwnerAsset> = {}): OwnerAsset {
  return {
    id,
    interface: "V1_NFT",
    grouping:
      collection === undefined
        ? []
        : [
            {
              group_key: "collection",
              group_value: collection.id,
              verified: collection.verified ?? true,
              ...(collection.name === undefined ? {} : { collection_metadata: { name: collection.name } }),
            },
          ],
    ...extra,
  };
}

describe("summarizeNfts on the synthetic page", () => {
  it("counts the 7 live NFTs, 1 compressed, 2 verified collections, top 'Synthetic Apes' x3", () => {
    const raw = JSON.parse(readFileSync("fixtures/helius/das-assets-by-owner-synthetic.json", "utf8")) as { result: { items: OwnerAsset[] } };
    expect(summarizeNfts(page(raw.result.items), AS_OF)).toEqual({
      count: 7,
      compressed: 1,
      topCollection: { id: "SynCollAlpha11111111111111111111111111111111", name: "Synthetic Apes", count: 3 },
      collections: 2,
      largestCollection: 3,
      asOf: AS_OF,
    });
  });
});

describe("summarizeNfts rules", () => {
  it("lists the NFT interfaces", () => {
    expect(NFT_INTERFACES).toEqual(["V1_NFT", "V2_NFT", "LEGACY_NFT", "ProgrammableNFT", "MplCoreAsset"]);
  });

  it("returns null for a full page and for any malformed item", () => {
    expect(summarizeNfts(page([nft("a")], { full: true }), AS_OF)).toBeNull();
    expect(summarizeNfts(page([nft("a")], { malformed: 1 }), AS_OF)).toBeNull();
  });

  it("excludes burnt and non-NFT interfaces; burnt null or false still counts", () => {
    const items = [nft("a"), nft("b", undefined, { burnt: true }), nft("c", undefined, { burnt: null }), nft("d", undefined, { burnt: false }), nft("e", undefined, { interface: "FungibleToken" }), nft("f", undefined, { interface: undefined })];
    expect(summarizeNfts(page(items), AS_OF)?.count).toBe(3);
  });

  it("counts compressed only among counted items", () => {
    const items = [nft("a", undefined, { compression: { compressed: true } }), nft("b", undefined, { compression: { compressed: true }, burnt: true }), nft("c", undefined, { compression: null })];
    const out = summarizeNfts(page(items), AS_OF);
    expect(out?.count).toBe(2);
    expect(out?.compressed).toBe(1);
  });

  it("ignores unverified collection groupings but keeps verified null", () => {
    const items = [nft("a", { id: "C1", name: "One", verified: false }), nft("b", { id: "C2", name: "Two" })];
    const out = summarizeNfts(page(items), AS_OF);
    expect(out?.collections).toBe(1);
    expect(out?.largestCollection).toBe(1);
    expect(out?.topCollection).toBeUndefined();
  });

  it("requires at least 2 items for a topCollection", () => {
    const out = summarizeNfts(page([nft("a", { id: "C1", name: "One" }), nft("b", { id: "C2", name: "Two" })]), AS_OF);
    expect(out).toMatchObject({ collections: 2, largestCollection: 1 });
    expect(out?.topCollection).toBeUndefined();
  });

  it("omits topCollection when the biggest collection has no name, never falling back to the second biggest", () => {
    const items = [nft("a", { id: "BIG" }), nft("b", { id: "BIG", name: "   " }), nft("c", { id: "BIG" }), nft("d", { id: "SMALL", name: "Small" }), nft("e", { id: "SMALL", name: "Small" })];
    const out = summarizeNfts(page(items), AS_OF);
    expect(out?.topCollection).toBeUndefined();
    expect(out?.largestCollection).toBe(3);
    expect(out?.collections).toBe(2);
  });

  it("takes the first non-empty name seen and trims it", () => {
    const items = [nft("a", { id: "C1" }), nft("b", { id: "C1", name: "  Named  " }), nft("c", { id: "C1", name: "Other" })];
    expect(summarizeNfts(page(items), AS_OF)?.topCollection).toEqual({ id: "C1", name: "Named", count: 3 });
  });

  it("breaks ties by name then id, regardless of item order", () => {
    const items = [nft("a", { id: "Z", name: "Beta" }), nft("b", { id: "Z", name: "Beta" }), nft("c", { id: "Y", name: "Alpha" }), nft("d", { id: "Y", name: "Alpha" })];
    expect(summarizeNfts(page(items), AS_OF)?.topCollection?.name).toBe("Alpha");
    expect(summarizeNfts(page([...items].reverse()), AS_OF)?.topCollection?.name).toBe("Alpha");
    const sameName = [nft("a", { id: "Z", name: "Same" }), nft("b", { id: "Z", name: "Same" }), nft("c", { id: "Y", name: "Same" }), nft("d", { id: "Y", name: "Same" })];
    expect(summarizeNfts(page(sameName), AS_OF)?.topCollection?.id).toBe("Y");
  });

  it("an empty wallet is a real zero", () => {
    expect(summarizeNfts(page([]), AS_OF)).toEqual({ count: 0, compressed: 0, collections: 0, largestCollection: 0, asOf: AS_OF });
  });
});

describe("fetchNftSummary", () => {
  it("stamps asOf from the injected clock", async () => {
    const out = await fetchNftSummary({ getAssetsByOwner: async () => page([nft("a")]) }, "owner", () => Date.UTC(2026, 11, 14, 10));
    expect(out?.asOf).toBe("2026-12-14T10:00:00.000Z");
    expect(out?.count).toBe(1);
  });

  it("returns null on any thrown error", async () => {
    const out = await fetchNftSummary({ getAssetsByOwner: async () => Promise.reject(new Error("down")) }, "owner", () => 0);
    expect(out).toBeNull();
  });
});

describe("readNfts", () => {
  it("tells a failed call apart from an untrustworthy page", async () => {
    const failed = await readNfts({ getAssetsByOwner: async () => Promise.reject(new Error("down")) }, "owner", () => 0);
    expect(failed).toEqual({ kind: "failed", error: "Error: down" });
    const full = await readNfts({ getAssetsByOwner: async () => ({ ...page([nft("a")]), full: true }) }, "owner", () => 0);
    expect(full).toEqual({ kind: "untrustworthy", reason: "page full" });
    const malformed = await readNfts({ getAssetsByOwner: async () => ({ ...page([nft("a")]), malformed: 1 }) }, "owner", () => 0);
    expect(malformed).toEqual({ kind: "untrustworthy", reason: "malformed items" });
    const ok = await readNfts({ getAssetsByOwner: async () => page([nft("a")]) }, "owner", () => 0);
    expect(ok.kind).toBe("summary");
  });
});
