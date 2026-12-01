import { isAddress } from "@solana/kit";

export type ParsedAddress =
  | { readonly ok: true; readonly address: string }
  | { readonly ok: false; readonly reason: "empty" | "evm" | "invalid" };

const EVM_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export function parseWalletAddress(input: string): ParsedAddress {
  const trimmed = input.trim();
  if (trimmed === "") return { ok: false, reason: "empty" };
  if (EVM_PATTERN.test(trimmed)) return { ok: false, reason: "evm" };
  if (!isAddress(trimmed)) return { ok: false, reason: "invalid" };
  return { ok: true, address: trimmed };
}

export function describeAddressError(reason: "empty" | "evm" | "invalid"): string {
  if (reason === "empty") return "Paste a Solana wallet address.";
  if (reason === "evm") return "That looks like an Ethereum address. Paste a Solana address.";
  return "That is not a valid Solana address.";
}
