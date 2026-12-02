import { describe, expect, it } from "vitest";
import { isTestNetworkOnly, phantomBrowseUrl, solflareBrowseUrl } from "@/lib/solana/wallet/deeplinks";

const PAGE = "https://wrapped.example/?a=1&b=2";
const ORIGIN = "https://wrapped.example";

describe("in-app browser deep links", () => {
  it("builds the Phantom browse link: path segment and ref, both URL-encoded", () => {
    expect(phantomBrowseUrl(PAGE, ORIGIN)).toBe(
      `https://phantom.com/ul/browse/${encodeURIComponent(PAGE)}?ref=${encodeURIComponent(ORIGIN)}`,
    );
  });
  it("builds the Solflare browse link with the v1 path", () => {
    expect(solflareBrowseUrl(PAGE, ORIGIN)).toBe(
      `https://solflare.com/ul/v1/browse/${encodeURIComponent(PAGE)}?ref=${encodeURIComponent(ORIGIN)}`,
    );
  });
});

describe("isTestNetworkOnly", () => {
  it("is true for devnet or testnet only", () => {
    expect(isTestNetworkOnly(["solana:devnet"])).toBe(true);
    expect(isTestNetworkOnly(["solana:devnet", "solana:testnet"])).toBe(true);
  });
  it("is false when mainnet is listed, or when no chain is listed", () => {
    expect(isTestNetworkOnly(["solana:mainnet", "solana:devnet"])).toBe(false);
    expect(isTestNetworkOnly([])).toBe(false);
    expect(isTestNetworkOnly(undefined)).toBe(false);
  });
});
