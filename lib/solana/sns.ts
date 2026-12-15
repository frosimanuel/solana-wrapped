import {
  getAddressDecoder,
  getAddressEncoder,
  getProgramDerivedAddress,
  getUtf8Decoder,
  getUtf8Encoder,
  isAddress,
  isOffCurveAddress,
  type Address,
} from "@solana/kit";
import { SNS_TLD } from "./sns-name";

/**
 * SNS (Solana Name Service, Bonfida) reads, hand-ported from the official `@solana-name-service/sns-sdk-kit` 1.0.1
 * (`resolveSns`, `getPrimaryDomain`). That SDK peers `@solana/kit ^6.9` and fails to import on the 8.4 we ship, so the
 * two reads it needs live here on the RPC calls alone: no dependency, no bundle cost.
 *
 * 2026 naming change: SNS moved every existing `.sol` name to `.sns` (same registry accounts, same owners) and paused
 * `.sol` resolution at finalized slot 452,825,395; new `.sol` names move to a separate registry that no SDK resolves
 * yet. So `.sns` is the name we resolve and display, and a typed `.sol` is looked up as its `.sns` twin and said so.
 * tests/lib/solana/sns.test.ts pins the derivations against addresses the official SDK returned on mainnet.
 */

export const NAME_PROGRAM_ADDRESS = "namesLPneVptA9Z5rqUDD9tMTWEJwofgaYwp8cawRkX" as Address;
export const SNS_ROOT_DOMAIN_ACCOUNT = "58PwtjSDuFHuUkYjH9BYnnQKHfwo9reZhC2zMJv9JPkx" as Address;
export const NAME_TOKENIZER_ADDRESS = "nftD3vbNkNqfj2Sd3HZwbpw4BxxKWr4AjGb9X38JeZk" as Address;
/** The program that stores each wallet's chosen ("favourite", now "primary") domain. */
export const NAME_OFFERS_ADDRESS = "85iDfUvr3HJyLM2zcq5BXSiDvUWfw6cSE1FfNBo8Ap29" as Address;
export const REVERSE_LOOKUP_CLASS = "33m47vH6Eav6jr5Ry86XjhRft2jRBLDnDgPSHoquXi2Z" as Address;
export const CENTRAL_STATE_DOMAIN_RECORDS = "2pMnqHvei2N5oDcVGCRdZx48gqti199wr5CsyTTafsbo" as Address;

export { LEGACY_SOL_TLD, SNS_TLD, looksLikeSnsName, parseSnsName, type ParsedSnsName } from "./sns-name";

const HASH_PREFIX = "SPL Name Service";
/** parentName (32) + owner (32) + class (32). */
const REGISTRY_HEADER_LEN = 96;
const NFT_TAG_ACTIVE_RECORD = 2;
const VALIDATION_NONE = 0;
const VALIDATION_SOLANA = 1;
const VALIDATION_ETHEREUM = 2;
const VALIDATION_UNVERIFIED_SOLANA = 3;

const addressEncoder = getAddressEncoder();
const addressDecoder = getAddressDecoder();
const utf8 = getUtf8Encoder();
const utf8Decoder = getUtf8Decoder();

/** What the reads need from a Solana RPC, injected so tests run with no network. */
export interface SnsRpc {
  /** Raw account data per address, `null` when the account does not exist (getMultipleAccounts, base64). */
  readonly getAccounts: (addresses: readonly Address[]) => Promise<readonly (Uint8Array | null)[]>;
  /** The largest token account of a mint, `null` when the mint does not exist or has none. */
  readonly getLargestTokenAccount: (mint: Address) => Promise<Address | null>;
}

// ---------------------------------------------------------------------------------------------------------------------
// Derivations (same seeds as the SDK's `_deriveAddress`)

async function hashName(name: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(utf8.encode(HASH_PREFIX + name)));
  return new Uint8Array(digest);
}

export async function deriveNameAddress(name: string, parent?: Address, nameClass?: Address): Promise<Address> {
  const zero = new Uint8Array(32);
  const classSeed = nameClass === undefined ? zero : addressEncoder.encode(nameClass);
  const parentSeed = parent === undefined ? zero : addressEncoder.encode(parent);
  const [pda] = await getProgramDerivedAddress({
    programAddress: NAME_PROGRAM_ADDRESS,
    seeds: [await hashName(name), classSeed, parentSeed],
  });
  return pda;
}

export function deriveDomainAddress(label: string): Promise<Address> {
  return deriveNameAddress(label, SNS_ROOT_DOMAIN_ACCOUNT);
}

async function tokenizerPda(prefix: string, domain: Address): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: NAME_TOKENIZER_ADDRESS,
    seeds: [utf8.encode(prefix), addressEncoder.encode(domain)],
  });
  return pda;
}

export async function derivePrimaryAddress(wallet: Address): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: NAME_OFFERS_ADDRESS,
    seeds: [utf8.encode("favourite_domain"), addressEncoder.encode(wallet)],
  });
  return pda;
}

// ---------------------------------------------------------------------------------------------------------------------
// Decoding

function readAddress(data: Uint8Array, offset: number): Address {
  if (data.length < offset + 32) throw new SnsDataError("account too short");
  return addressDecoder.decode(data.subarray(offset, offset + 32));
}

interface Registry {
  readonly parentName: Address;
  readonly owner: Address;
  readonly data: Uint8Array;
}

function decodeRegistry(data: Uint8Array): Registry {
  return { parentName: readAddress(data, 0), owner: readAddress(data, 32), data: data.subarray(REGISTRY_HEADER_LEN) };
}

function decodeReverse(data: Uint8Array, trimFirstNullByte: boolean): string {
  if (data.length < 4) throw new SnsDataError("reverse record too short");
  const length = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(0, true);
  const name = utf8Decoder.decode(data.subarray(4, 4 + length));
  return trimFirstNullByte ? name.replace(/^\0/, "") : name;
}

function validationLength(validation: number): number {
  if (validation === VALIDATION_NONE) return 0;
  if (validation === VALIDATION_ETHEREUM) return 20;
  if (validation === VALIDATION_SOLANA || validation === VALIDATION_UNVERIFIED_SOLANA) return 32;
  throw new SnsDataError("unknown record validation");
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A record or account had a shape the SDK would also reject. */
export class SnsDataError extends Error {
  constructor(message: string) {
    super(`sns: ${message}`);
    this.name = "SnsDataError";
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Resolve: name → wallet (port of resolveSns)

export type SnsResolution =
  | { readonly kind: "found"; readonly address: Address; readonly name: string }
  | { readonly kind: "not-found"; readonly name: string }
  /** The name is owned by a program account (not a person's wallet); the SDK refuses these by default too. */
  | { readonly kind: "not-a-wallet"; readonly name: string };

async function nftOwner(rpc: SnsRpc, domain: Address): Promise<Address | null> {
  const mint = await tokenizerPda("tokenized_name", domain);
  const largest = await rpc.getLargestTokenAccount(mint);
  if (largest === null) return null;
  const [account] = await rpc.getAccounts([largest]);
  if (account === null || account === undefined || account.length < 72) return null;
  const amount = new DataView(account.buffer, account.byteOffset + 64, 8).getBigUint64(0, true);
  return amount === BigInt(1) ? readAddress(account, 32) : null;
}

async function verifyV1Signature(owner: Address, signed: Uint8Array, signature: Uint8Array): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey("raw", new Uint8Array(addressEncoder.encode(owner)), { name: "Ed25519" }, false, [
      "verify",
    ]);
    return await crypto.subtle.verify({ name: "Ed25519" }, key, new Uint8Array(signature), new Uint8Array(utf8.encode(toHex(signed))));
  } catch {
    return false;
  }
}

/** Resolves one SNS label to the wallet it points at, in the SDK's order: NFT holder, SOL record v2, v1, owner. */
export async function resolveSnsLabel(rpc: SnsRpc, label: string): Promise<SnsResolution> {
  const name = `${label}${SNS_TLD}`;
  const domain = await deriveDomainAddress(label);
  const nftRecord = await tokenizerPda("nft_record", domain);
  const solV1 = await deriveNameAddress("\x01SOL", domain);
  const solV2 = await deriveNameAddress("\x02SOL", domain, CENTRAL_STATE_DOMAIN_RECORDS);
  const [domainData, nftData, v1Data, v2Data] = await rpc.getAccounts([domain, nftRecord, solV1, solV2]);
  if (domainData === null || domainData === undefined) return { kind: "not-found", name };
  const registry = decodeRegistry(domainData);

  const isTokenized = nftData !== null && nftData !== undefined && nftData[0] === NFT_TAG_ACTIVE_RECORD;
  if (isTokenized) {
    const holder = await nftOwner(rpc, domain);
    if (holder === null) throw new SnsDataError("tokenized name without a holder");
    return { kind: "found", address: holder, name };
  }

  if (v2Data !== null && v2Data !== undefined) {
    const v2 = await readSolRecordV2(v2Data, registry.owner);
    if (v2 !== null) return { kind: "found", address: v2, name };
  }

  if (v1Data !== null && v1Data !== undefined && v1Data.length >= REGISTRY_HEADER_LEN + 96) {
    const target = v1Data.subarray(REGISTRY_HEADER_LEN, REGISTRY_HEADER_LEN + 32);
    const signature = v1Data.subarray(REGISTRY_HEADER_LEN + 32, REGISTRY_HEADER_LEN + 96);
    const signed = new Uint8Array([...target, ...addressEncoder.encode(solV1)]);
    if (await verifyV1Signature(registry.owner, signed, signature)) {
      return { kind: "found", address: addressDecoder.decode(target), name };
    }
  }

  if (isOffCurveAddress(registry.owner)) return { kind: "not-a-wallet", name };
  return { kind: "found", address: registry.owner, name };
}

/** SOL record v2: valid only when both validations are Solana, the staleness id is the owner and RoA equals content. */
async function readSolRecordV2(data: Uint8Array, owner: Address): Promise<Address | null> {
  if (data.length < REGISTRY_HEADER_LEN + 8) throw new SnsDataError("record v2 too short");
  const view = new DataView(data.buffer, data.byteOffset + REGISTRY_HEADER_LEN, 8);
  const staleness = view.getUint16(0, true);
  const roa = view.getUint16(2, true);
  const contentLength = view.getUint32(4, true);
  const body = data.subarray(REGISTRY_HEADER_LEN + 8);
  const stalenessLength = validationLength(staleness);
  const roaLength = validationLength(roa);
  const contentStart = stalenessLength + roaLength;
  if (contentStart + contentLength > body.length) throw new SnsDataError("record v2 content overflows");
  const content = body.subarray(contentStart, contentStart + contentLength);
  if (content.length !== 32) throw new SnsDataError("record v2 malformed");
  if (staleness !== VALIDATION_SOLANA || roa !== VALIDATION_SOLANA) throw new SnsDataError("record v2 invalid validation");
  const stalenessId = body.subarray(0, stalenessLength);
  if (addressDecoder.decode(stalenessId) !== owner) return null;
  const roaId = body.subarray(stalenessLength, contentStart);
  if (bytesEqual(roaId, content)) return addressDecoder.decode(content);
  throw new SnsDataError("record v2 right of association mismatch");
}

// ---------------------------------------------------------------------------------------------------------------------
// Primary name: wallet → its chosen name (port of getPrimaryDomain)

/**
 * The wallet's primary SNS name, or `null` when it has none, or when the name it once chose now belongs to someone else
 * (the SDK calls that "stale"; showing it would put another person's name on this wallet).
 */
export async function lookupPrimaryName(rpc: SnsRpc, wallet: Address): Promise<string | null> {
  const [primaryData] = await rpc.getAccounts([await derivePrimaryAddress(wallet)]);
  if (primaryData === null || primaryData === undefined) return null;
  const nameAccount = readAddress(primaryData, 1);
  // The SDK asks for the NFT holder unconditionally; only an active tokenizer record can have one, so read that record
  // in the same call and skip getTokenLargestAccounts (rate-limited on public RPCs) for the untokenized majority.
  const [registryData, nftData] = await rpc.getAccounts([nameAccount, await tokenizerPda("nft_record", nameAccount)]);
  if (registryData === null || registryData === undefined) return null;
  const registry = decodeRegistry(registryData);
  const isTokenized = nftData !== null && nftData !== undefined && nftData[0] === NFT_TAG_ACTIVE_RECORD;
  const holder = isTokenized ? await nftOwner(rpc, nameAccount) : null;
  const currentOwner = holder ?? registry.owner;
  if (currentOwner !== wallet) return null;

  const isSub = registry.parentName !== SNS_ROOT_DOMAIN_ACCOUNT;
  const reverseOfName = await deriveNameAddress(nameAccount, isSub ? registry.parentName : undefined, REVERSE_LOOKUP_CLASS);
  const reverseAddresses = isSub
    ? [reverseOfName, await deriveNameAddress(registry.parentName, undefined, REVERSE_LOOKUP_CLASS)]
    : [reverseOfName];
  const reverses = await rpc.getAccounts(reverseAddresses);
  const parts: string[] = [];
  for (const [index, data] of reverses.entries()) {
    if (data === null || data === undefined) return null;
    const trimNull = isSub && index === 0;
    parts.push(decodeReverse(decodeRegistry(data).data, trimNull));
  }
  const label = parts.join(".");
  if (label === "") return null;
  return `${label}${SNS_TLD}`;
}

/** Guards the `/api/sns/*` inputs. */
export function isWalletAddress(input: string): input is Address {
  return isAddress(input);
}
