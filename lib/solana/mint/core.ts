import {
  AccountRole,
  address,
  appendTransactionMessageInstruction,
  createNoopSigner,
  createTransactionMessage,
  generateKeyPairSigner,
  getTransactionEncoder,
  getUtf8Encoder,
  partiallySignTransactionMessageWithSigners,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  type Address,
  type Blockhash,
  type Instruction,
  type TransactionSigner,
} from "@solana/kit";

/**
 * The devnet collectible (D-011/D-012): one Metaplex Core asset, created by the user's own wallet, on devnet only.
 * The CreateV1 instruction is encoded here by hand against the Core program's IDL (discriminator 0, then borsh args),
 * which keeps the bundle free of Umi and web3.js v1 and adds no dependency. tests/lib/solana/mint/core.test.ts pins the
 * bytes and the account order; docs/research/cnft-spike.md proved the same layout against the deployed program.
 */

export const MPL_CORE_PROGRAM_ADDRESS = address("CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d");
export const SYSTEM_PROGRAM_ADDRESS = address("11111111111111111111111111111111");
/** The mint never touches mainnet: the blockhash and the send both come from this cluster. */
export const MINT_CLUSTER = "devnet" as const;
export const MINT_CHAIN = "solana:devnet" as const;
export const DEVNET_RPC_URL = "https://api.devnet.solana.com";
/** Measured cost of one Core asset with its rent and fee (spike: 3,319,600 lamports), plus a little room. */
export const MINT_MIN_LAMPORTS = BigInt(4_000_000);

const CREATE_V1_DISCRIMINATOR = 0;
const DATA_STATE_ACCOUNT = 0;
/** plugins = Some(empty vec): option tag 1, then a u32 length of 0, as the official mpl-core 1.10 client sends it. */
const NO_PLUGINS = Uint8Array.of(1, 0, 0, 0, 0);

function u32le(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, true);
  return out;
}

function sizedString(text: string): Uint8Array {
  const bytes = new Uint8Array(getUtf8Encoder().encode(text));
  const out = new Uint8Array(4 + bytes.length);
  out.set(u32le(bytes.length), 0);
  out.set(bytes, 4);
  return out;
}

/** CreateV1 data: u8 discriminator, u8 DataState::AccountState, u32-prefixed name and uri, an empty plugin list. */
export function encodeCreateV1Data(name: string, uri: string): Uint8Array {
  const parts = [Uint8Array.of(CREATE_V1_DISCRIMINATOR, DATA_STATE_ACCOUNT), sizedString(name), sizedString(uri), NO_PLUGINS];
  const length = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export interface CreateV1Input {
  /** A fresh keypair: the asset account signs its own creation. */
  readonly asset: TransactionSigner;
  /** The wallet: pays rent and fee, and owns the asset (Core defaults the owner and update authority to the payer). */
  readonly payer: TransactionSigner;
  readonly name: string;
  readonly uri: string;
}

/** Account order from the IDL: asset, collection, authority, payer, owner, updateAuthority, systemProgram, logWrapper. */
export function createV1Instruction(input: CreateV1Input): Instruction {
  const omitted = { address: MPL_CORE_PROGRAM_ADDRESS, role: AccountRole.READONLY };
  return {
    programAddress: MPL_CORE_PROGRAM_ADDRESS,
    accounts: [
      { address: input.asset.address, role: AccountRole.WRITABLE_SIGNER, signer: input.asset },
      omitted,
      omitted,
      { address: input.payer.address, role: AccountRole.WRITABLE_SIGNER, signer: input.payer },
      omitted,
      omitted,
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
      omitted,
    ],
    data: encodeCreateV1Data(input.name, input.uri),
  } as Instruction;
}

export interface MintTransactionInput {
  readonly payer: Address;
  readonly name: string;
  readonly uri: string;
  readonly lifetime: { readonly blockhash: Blockhash; readonly lastValidBlockHeight: bigint };
  /** Injected in tests; a fresh keypair otherwise. */
  readonly asset?: TransactionSigner;
}

export interface MintTransaction {
  readonly asset: Address;
  /** The wire transaction with the asset's signature in place and the payer's slot empty, for the wallet to sign. */
  readonly bytes: Uint8Array;
}

export async function buildMintTransaction(input: MintTransactionInput): Promise<MintTransaction> {
  const asset = input.asset ?? (await generateKeyPairSigner());
  const payer = createNoopSigner(input.payer);
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(input.lifetime, m),
    (m) => appendTransactionMessageInstruction(createV1Instruction({ asset, payer, name: input.name, uri: input.uri }), m),
  );
  const signed = await partiallySignTransactionMessageWithSigners(message);
  return { asset: asset.address, bytes: new Uint8Array(getTransactionEncoder().encode(signed)) };
}
