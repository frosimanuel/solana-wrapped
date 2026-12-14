import { generateKeyPairSigner, getTransactionDecoder, type Address, type Blockhash } from "@solana/kit";
import { describe, expect, it, vi } from "vitest";
import { mintCollectible, type MintDeps } from "@/lib/solana/mint/flow";

async function deps(overrides: Partial<MintDeps> = {}): Promise<MintDeps> {
  const wallet = await generateKeyPairSigner();
  return {
    payer: wallet.address as Address,
    origin: "https://wrapped.example",
    getShareId: async () => "abcdef12",
    fetchName: async () => "Solana Wrapped 2026",
    getBalance: async () => BigInt(10_000_000),
    getLatestBlockhash: async () => ({ blockhash: "4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi" as Blockhash, lastValidBlockHeight: BigInt(10) }),
    signTransaction: async (bytes) => bytes,
    sendTransaction: async () => "sig111",
    confirm: async () => true,
    ...overrides,
  };
}

describe("mintCollectible", () => {
  it("mints with the metadata route of the share as the uri, on the devnet chain", async () => {
    const sign = vi.fn(async (bytes: Uint8Array, _chain: string) => bytes);
    const fetchName = vi.fn(async () => "Solana Wrapped 2026");
    const outcome = await mintCollectible(await deps({ signTransaction: sign, fetchName }));
    expect(outcome.kind).toBe("minted");
    expect(fetchName).toHaveBeenCalledWith("https://wrapped.example/api/mint/abcdef12/metadata");
    expect(sign.mock.calls[0]?.[1]).toBe("solana:devnet");
    const decoded = getTransactionDecoder().decode(sign.mock.calls[0]?.[0] ?? new Uint8Array());
    expect(Object.keys(decoded.signatures)).toHaveLength(2);
  });

  it("stops before building anything when the wallet has no devnet SOL", async () => {
    const sign = vi.fn();
    const outcome = await mintCollectible(await deps({ getBalance: async () => BigInt(0), signTransaction: sign }));
    expect(outcome).toEqual({ kind: "no-sol" });
    expect(sign).not.toHaveBeenCalled();
  });

  it("a refused signature sends nothing", async () => {
    const send = vi.fn();
    const outcome = await mintCollectible(await deps({ signTransaction: async () => Promise.reject(new Error("User rejected")), sendTransaction: send }));
    expect(outcome).toEqual({ kind: "rejected" });
    expect(send).not.toHaveBeenCalled();
  });

  it("no share means no mint", async () => {
    const outcome = await mintCollectible(await deps({ getShareId: async () => Promise.reject(new Error("off")) }));
    expect(outcome).toEqual({ kind: "no-share" });
  });

  it("an unconfirmed send still reports the signature", async () => {
    const outcome = await mintCollectible(await deps({ confirm: async () => false }));
    expect(outcome.kind).toBe("sent");
  });
});
