import { generateKeyPairSigner } from "@solana/kit";
import { describe, expect, it } from "vitest";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { ACTION_CORS_HEADERS, actionError, actionPreflight } from "@/lib/solana/actions/headers";
import { buildMintActionGet, buildMintActionPost, parseActionAccount } from "@/lib/solana/actions/mint-action";

describe("action headers", () => {
  it("carry CORS and the devnet protocol headers on every kind of response", () => {
    const preflight = actionPreflight();
    const error = actionError("nope", 404);
    for (const res of [preflight, error]) {
      for (const [name, value] of Object.entries(ACTION_CORS_HEADERS)) expect(res.headers.get(name)).toBe(value);
    }
    expect(preflight.status).toBe(204);
    expect(ACTION_CORS_HEADERS["X-Action-Version"]).toBe("2.4");
    expect(ACTION_CORS_HEADERS["X-Blockchain-Ids"]).toBe("solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1");
  });
});

describe("buildMintActionGet", () => {
  const get = buildMintActionGet({ shareId: "abcdefgh12", siteUrl: "https://wrapped.example/x", headline: "Top 8%", label: "of wallets" });
  it("has the Actions shape with absolute icon and href", () => {
    expect(get.type).toBe("action");
    expect(get.icon).toBe("https://wrapped.example/s/abcdefgh12/opengraph-image");
    expect(get.label).toBe("Mint on devnet");
    expect(get.links.actions).toEqual([
      { type: "transaction", label: "Mint on devnet", href: "https://wrapped.example/api/actions/mint/abcdefgh12" },
    ]);
  });
  it("says devnet, free and no real money, and attributes CoinGecko", () => {
    expect(get.description).toMatch(/devnet/);
    expect(get.description).toMatch(/free/);
    expect(get.description).toMatch(/no real money/);
    expect(get.description).toContain(ATTRIBUTION_TEXT);
  });
});

describe("parseActionAccount", () => {
  it("accepts a valid address and rejects everything else", async () => {
    const signer = await generateKeyPairSigner();
    expect(parseActionAccount({ account: signer.address })).toBe(signer.address);
    expect(parseActionAccount({ account: "nope" })).toBeNull();
    expect(parseActionAccount({})).toBeNull();
    expect(parseActionAccount(null)).toBeNull();
    expect(parseActionAccount({ account: 5 })).toBeNull();
  });
});

describe("buildMintActionPost", () => {
  it("base64-encodes the bytes", () => {
    const post = buildMintActionPost({ bytes: new Uint8Array([1, 2, 3]) });
    expect(post.type).toBe("transaction");
    expect(post.transaction).toBe("AQID");
    expect(post.message).toMatch(/devnet/);
  });
});
