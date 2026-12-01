import { describe, expect, it } from "vitest";
import type { AccountInfo } from "@/lib/clients/helius";
import { classifyAddress } from "@/lib/report/stages/classify";

const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const SYSTEM = "11111111111111111111111111111111";
const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

function lookup(info: AccountInfo): (address: string) => Promise<AccountInfo> {
  return async () => info;
}

describe("classifyAddress", () => {
  it("rejects malformed input without calling the network", async () => {
    let called = false;
    const result = await classifyAddress("not-an-address", {
      getAccountInfo: async () => {
        called = true;
        return { exists: false };
      },
    });
    expect(result).toEqual({ ok: false, code: "INVALID_ADDRESS", reason: "invalid" });
    expect(called).toBe(false);
  });

  it("rejects an EVM address as INVALID_ADDRESS", async () => {
    const result = await classifyAddress("0x" + "ab".repeat(20), { getAccountInfo: lookup({ exists: false }) });
    expect(result).toMatchObject({ ok: false, code: "INVALID_ADDRESS", reason: "evm" });
  });

  it("accepts a system-owned account as a wallet", async () => {
    const result = await classifyAddress(WALLET, {
      getAccountInfo: lookup({ exists: true, owner: SYSTEM, executable: false, lamports: 5 }),
    });
    expect(result).toEqual({ ok: true, address: WALLET, accountExists: true, unknownKind: false, kindUnchecked: false });
  });

  it("treats a missing account as a wallet with no activity", async () => {
    const result = await classifyAddress(WALLET, { getAccountInfo: lookup({ exists: false }) });
    expect(result).toEqual({ ok: true, address: WALLET, accountExists: false, unknownKind: false, kindUnchecked: false });
  });

  it("rejects token-program-owned accounts", async () => {
    for (const owner of [TOKEN, TOKEN_2022]) {
      const result = await classifyAddress(WALLET, {
        getAccountInfo: lookup({ exists: true, owner, executable: false, lamports: 5 }),
      });
      expect(result).toEqual({ ok: false, code: "NOT_A_WALLET_TOKEN_ACCOUNT" });
    }
  });

  it("rejects executable accounts as programs, even when owned by a loader", async () => {
    const result = await classifyAddress(WALLET, {
      getAccountInfo: lookup({ exists: true, owner: "BPFLoaderUpgradeab1e11111111111111111111111", executable: true, lamports: 5 }),
    });
    expect(result).toEqual({ ok: false, code: "NOT_A_WALLET_PROGRAM" });
  });

  it("continues with unknownKind for any other owner", async () => {
    const result = await classifyAddress(WALLET, {
      getAccountInfo: lookup({ exists: true, owner: "SomeProgram1111111111111111111111111111111", executable: false, lamports: 5 }),
    });
    expect(result).toMatchObject({ ok: true, unknownKind: true, kindUnchecked: false });
  });

  it("continues with kindUnchecked when the lookup fails", async () => {
    const result = await classifyAddress(WALLET, {
      getAccountInfo: async () => {
        throw new Error("timeout");
      },
    });
    expect(result).toMatchObject({ ok: true, accountExists: false, kindUnchecked: true });
  });
});
