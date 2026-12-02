import { describe, expect, it } from "vitest";
import { genericCardModel, type CardModel } from "@/lib/card/model";
import {
  ASSET_NAME_MAX_CHARS,
  buildAssetName,
  buildImageUrl,
  buildMetadataUrl,
  buildMintMetadata,
  explorerAddressUrl,
  explorerTxUrl,
} from "@/lib/solana/mint/metadata";

const model: CardModel = {
  ...genericCardModel(),
  kind: "report",
  year: "2026 so far",
  handle: "7xKX…AsU",
  headline: "Top 8%",
  label: "of 1,000 sampled wallets, by trading volume",
  lines: [{ text: "+$1.4K realized", tone: "gain" }],
};

describe("buildAssetName", () => {
  it("drops 'so far' and appends the headline", () => {
    expect(buildAssetName(model)).toBe("Solana Wrapped 2026 · Top 8%");
  });
  it("never exceeds 32 characters", () => {
    const long = { ...model, headline: "x".repeat(80) };
    expect(Array.from(buildAssetName(long)).length).toBeLessThanOrEqual(ASSET_NAME_MAX_CHARS);
  });
  it("falls back to the base name when the headline is empty", () => {
    expect(buildAssetName({ ...model, headline: "" })).toBe("Solana Wrapped 2026");
  });
});

describe("urls", () => {
  it("points the image at the OG route", () => {
    expect(buildImageUrl("https://wrapped.example/", "abc123XY")).toBe("https://wrapped.example/s/abc123XY/opengraph-image");
  });
  it("points the JSON at the mint metadata route", () => {
    expect(buildMetadataUrl("https://wrapped.example", "abc123XY")).toBe("https://wrapped.example/api/mint/abc123XY/metadata");
  });
  it("rejects share ids that could escape the path", () => {
    expect(() => buildImageUrl("https://wrapped.example", "../x")).toThrow();
    expect(() => buildMetadataUrl("https://wrapped.example", "a/b/c/d/e")).toThrow();
  });
});

describe("buildMintMetadata", () => {
  const meta = buildMintMetadata({ model, shareId: "abc123XY", siteUrl: "https://wrapped.example" });
  it("has the fields wallets and explorers read", () => {
    expect(meta.image).toBe("https://wrapped.example/s/abc123XY/opengraph-image");
    expect(meta.external_url).toBe("https://wrapped.example/s/abc123XY");
    expect(meta.properties.files[0]).toEqual({ uri: meta.image, type: "image/png" });
    expect(meta.symbol).toBe("WRAPPED");
  });
  it("carries the attribution and bounded description", () => {
    expect(meta.description).toContain("CoinGecko");
    expect(Array.from(meta.description).length).toBeLessThanOrEqual(280);
  });
  it("lists the card lines as attributes and omits empty values", () => {
    expect(meta.attributes).toContainEqual({ trait_type: "Stat 1", value: "+$1.4K realized" });
    const empty = buildMintMetadata({ model: { ...model, label: "" }, shareId: "abc123XY", siteUrl: "https://wrapped.example" });
    expect(empty.attributes.some((a) => a.trait_type === "Context")).toBe(false);
  });
  it("strips control and bidi characters from text", () => {
    const dirty = buildMintMetadata({ model: { ...model, headline: "Top‮ 8%\n" }, shareId: "abc123XY", siteUrl: "https://wrapped.example" });
    expect(dirty.attributes.find((a) => a.trait_type === "Headline")?.value).toBe("Top 8%");
  });
});

describe("explorer links", () => {
  it("adds the devnet cluster query only on devnet", () => {
    expect(explorerTxUrl("SIG")).toBe("https://explorer.solana.com/tx/SIG?cluster=devnet");
    expect(explorerAddressUrl("ADDR", "mainnet-beta")).toBe("https://explorer.solana.com/address/ADDR");
  });
});
