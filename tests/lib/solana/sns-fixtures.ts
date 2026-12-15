import { getAddressDecoder, getAddressEncoder, type Address } from "@solana/kit";
import type { SnsRpc } from "@/lib/solana/sns";

/** Byte builders and a fake RPC for the SNS tests. No network. */

const encoder = getAddressEncoder();
const decoder = getAddressDecoder();

export function addr(bytes: Uint8Array): Address {
  return decoder.decode(bytes);
}

export function addressBytes(address: Address): Uint8Array {
  return new Uint8Array(encoder.encode(address));
}

/** parent (32) | owner (32) | class (32) | data. */
export function registryBytes(parent: Address, owner: Address, data: Uint8Array = new Uint8Array(0)): Uint8Array {
  const out = new Uint8Array(96 + data.length);
  out.set(addressBytes(parent), 0);
  out.set(addressBytes(owner), 32);
  out.set(data, 96);
  return out;
}

/** u32 LE length + utf8, the body of a reverse-lookup record. */
export function reverseData(text: string): Uint8Array {
  const body = new TextEncoder().encode(text);
  const out = new Uint8Array(4 + body.length);
  new DataView(out.buffer).setUint32(0, body.length, true);
  out.set(body, 4);
  return out;
}

/** SPL token account: owner at offset 32, amount (u64 LE) at 64. */
export function tokenAccountBytes(owner: Address, amount: bigint): Uint8Array {
  const out = new Uint8Array(165);
  out.set(addressBytes(owner), 32);
  new DataView(out.buffer).setBigUint64(64, amount, true);
  return out;
}

export interface FakeRpc extends SnsRpc {
  readonly calls: Address[][];
}

export function fakeRpc(accounts: ReadonlyMap<string, Uint8Array>, largest: ReadonlyMap<string, Address> = new Map()): FakeRpc {
  const calls: Address[][] = [];
  return {
    calls,
    getAccounts: async (addresses) => {
      calls.push([...addresses]);
      return addresses.map((a) => accounts.get(a) ?? null);
    },
    getLargestTokenAccount: async (mint) => largest.get(mint) ?? null,
  };
}
