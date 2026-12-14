import { getBase64Decoder, type Address, type Blockhash } from "@solana/kit";
import { MINT_CHAIN, MINT_MIN_LAMPORTS, buildMintTransaction } from "./core";
import { buildMetadataUrl } from "./metadata";

/** What the mint flow needs from the outside, injected so tests run with no network and no wallet. */
export interface MintDeps {
  readonly payer: Address;
  readonly origin: string;
  readonly getShareId: () => Promise<string>;
  /** The collectible's name, read back from its own metadata route (so the chain and the JSON always agree). */
  readonly fetchName: (metadataUrl: string) => Promise<string>;
  readonly getBalance: (payer: Address) => Promise<bigint>;
  readonly getLatestBlockhash: () => Promise<{ readonly blockhash: Blockhash; readonly lastValidBlockHeight: bigint }>;
  readonly signTransaction: (bytes: Uint8Array, chain: string) => Promise<Uint8Array>;
  readonly sendTransaction: (base64: string) => Promise<string>;
  readonly confirm: (signature: string) => Promise<boolean>;
}

export type MintOutcome =
  | { readonly kind: "minted"; readonly asset: string; readonly signature: string }
  | { readonly kind: "sent"; readonly asset: string; readonly signature: string }
  | { readonly kind: "no-sol" }
  | { readonly kind: "no-share" }
  | { readonly kind: "rejected" }
  | { readonly kind: "failed" };

/** Share, metadata, devnet balance, build, wallet signs, send to devnet, confirm. Never throws. */
export async function mintCollectible(deps: MintDeps): Promise<MintOutcome> {
  let uri: string;
  let name: string;
  try {
    uri = buildMetadataUrl(deps.origin, await deps.getShareId());
    name = await deps.fetchName(uri);
  } catch {
    return { kind: "no-share" };
  }
  let bytes: Uint8Array;
  let asset: string;
  try {
    const balance = await deps.getBalance(deps.payer);
    if (balance < MINT_MIN_LAMPORTS) return { kind: "no-sol" };
    const lifetime = await deps.getLatestBlockhash();
    const tx = await buildMintTransaction({ payer: deps.payer, name, uri, lifetime });
    bytes = tx.bytes;
    asset = tx.asset;
  } catch {
    return { kind: "failed" };
  }
  let signed: Uint8Array;
  try {
    signed = await deps.signTransaction(bytes, MINT_CHAIN);
  } catch {
    return { kind: "rejected" };
  }
  try {
    const signature = await deps.sendTransaction(getBase64Decoder().decode(signed));
    const confirmed = await deps.confirm(signature).catch(() => false);
    return { kind: confirmed ? "minted" : "sent", asset, signature };
  } catch {
    return { kind: "failed" };
  }
}
