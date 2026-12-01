import { describe, expect, it } from "vitest";
import { parseWalletAddress } from "./address";

describe("parseWalletAddress", () => {
  it("accepts a valid address", () => {
    const r = parseWalletAddress("11111111111111111111111111111111");
    expect(r).toEqual({ ok: true, address: "11111111111111111111111111111111" });
  });
  it("trims whitespace", () => {
    const r = parseWalletAddress("  So11111111111111111111111111111111111111112 \n");
    expect(r.ok).toBe(true);
  });
  it("rejects empty input", () => {
    expect(parseWalletAddress("   ")).toEqual({ ok: false, reason: "empty" });
  });
  it("rejects a too-short string", () => {
    expect(parseWalletAddress("abc123")).toEqual({ ok: false, reason: "invalid" });
  });
  it("rejects an EVM address", () => {
    expect(parseWalletAddress("0x52908400098527886E0F7030069857D2E4169EE7")).toEqual({ ok: false, reason: "evm" });
  });
});
