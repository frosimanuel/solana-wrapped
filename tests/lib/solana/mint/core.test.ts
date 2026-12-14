import { AccountRole, createNoopSigner, generateKeyPairSigner, getTransactionDecoder, type Blockhash } from "@solana/kit";
import { describe, expect, it } from "vitest";
import {
  MPL_CORE_PROGRAM_ADDRESS,
  SYSTEM_PROGRAM_ADDRESS,
  buildMintTransaction,
  createV1Instruction,
  encodeCreateV1Data,
} from "@/lib/solana/mint/core";

const PAYER = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

describe("encodeCreateV1Data", () => {
  it("pins the wire bytes: discriminator, AccountState, sized name and uri, no plugins", () => {
    const bytes = Array.from(encodeCreateV1Data("Ab", "x"));
    // plugins is Some(empty vec): 1, then a u32 length of 0. The official mpl-core client (1.10.0) sends the same.
    expect(bytes).toEqual([0, 0, 2, 0, 0, 0, 0x41, 0x62, 1, 0, 0, 0, 0x78, 1, 0, 0, 0, 0]);
  });
  it("sizes strings in UTF-8 bytes, not characters", () => {
    const bytes = encodeCreateV1Data("·", "");
    expect(Array.from(bytes.slice(2, 6))).toEqual([2, 0, 0, 0]);
  });
});

describe("createV1Instruction", () => {
  it("puts the eight accounts in IDL order with omitted optionals as the program id", async () => {
    const asset = await generateKeyPairSigner();
    const payer = createNoopSigner(PAYER as never);
    const ix = createV1Instruction({ asset, payer, name: "n", uri: "u" });
    expect(ix.programAddress).toBe(MPL_CORE_PROGRAM_ADDRESS);
    const accounts = ix.accounts ?? [];
    expect(accounts.map((a) => a.address)).toEqual([
      asset.address,
      MPL_CORE_PROGRAM_ADDRESS,
      MPL_CORE_PROGRAM_ADDRESS,
      PAYER,
      MPL_CORE_PROGRAM_ADDRESS,
      MPL_CORE_PROGRAM_ADDRESS,
      SYSTEM_PROGRAM_ADDRESS,
      MPL_CORE_PROGRAM_ADDRESS,
    ]);
    expect(accounts[0]?.role).toBe(AccountRole.WRITABLE_SIGNER);
    expect(accounts[3]?.role).toBe(AccountRole.WRITABLE_SIGNER);
    expect(accounts[1]?.role).toBe(AccountRole.READONLY);
  });
});

describe("buildMintTransaction", () => {
  it("signs for the asset only and leaves the wallet's slot for the wallet", async () => {
    const asset = await generateKeyPairSigner();
    const tx = await buildMintTransaction({
      payer: PAYER as never,
      name: "Solana Wrapped 2026",
      uri: "https://example.com/api/mint/abcdef/metadata",
      lifetime: { blockhash: "4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi" as Blockhash, lastValidBlockHeight: BigInt(100) },
      asset,
    });
    expect(tx.asset).toBe(asset.address);
    const decoded = getTransactionDecoder().decode(tx.bytes);
    expect(decoded.signatures[asset.address]).not.toBeNull();
    expect(decoded.signatures[PAYER as never]).toBeNull();
  });
});
