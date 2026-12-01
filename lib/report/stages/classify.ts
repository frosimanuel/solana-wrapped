import "server-only";
import { getHeliusClient, type AccountInfo } from "@/lib/clients/helius";
import { parseWalletAddress } from "@/lib/solana/address";

export const SYSTEM_PROGRAM = "11111111111111111111111111111111";
export const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export type ClassifyErrorCode = "INVALID_ADDRESS" | "NOT_A_WALLET_TOKEN_ACCOUNT" | "NOT_A_WALLET_PROGRAM";

export type Classification =
  | {
      readonly ok: true;
      readonly address: string;
      /** False when the account does not exist: a valid wallet that has never held SOL. */
      readonly accountExists: boolean;
      /** Owned by a program other than the system program; continue but say so in the report. */
      readonly unknownKind: boolean;
      /** The lookup failed or timed out; a paste is never blocked by the pre-check. */
      readonly kindUnchecked: boolean;
    }
  | { readonly ok: false; readonly code: "INVALID_ADDRESS"; readonly reason: "empty" | "evm" | "invalid" }
  | { readonly ok: false; readonly code: "NOT_A_WALLET_TOKEN_ACCOUNT" | "NOT_A_WALLET_PROGRAM" };

export interface ClassifyDeps {
  readonly getAccountInfo?: (address: string) => Promise<AccountInfo>;
}

export async function classifyAddress(input: string, deps: ClassifyDeps = {}): Promise<Classification> {
  const parsed = parseWalletAddress(input);
  if (!parsed.ok) return { ok: false, code: "INVALID_ADDRESS", reason: parsed.reason };
  const address = parsed.address;
  const lookup = deps.getAccountInfo ?? ((a: string) => getHeliusClient().getAccountInfo(a));

  let info: AccountInfo;
  try {
    info = await lookup(address);
  } catch {
    return { ok: true, address, accountExists: false, unknownKind: false, kindUnchecked: true };
  }
  if (!info.exists) return { ok: true, address, accountExists: false, unknownKind: false, kindUnchecked: false };

  if (info.executable) return { ok: false, code: "NOT_A_WALLET_PROGRAM" };
  const isTokenOwned = info.owner === TOKEN_PROGRAM || info.owner === TOKEN_2022_PROGRAM;
  if (isTokenOwned) return { ok: false, code: "NOT_A_WALLET_TOKEN_ACCOUNT" };
  const isSystemOwned = info.owner === SYSTEM_PROGRAM;
  return { ok: true, address, accountExists: true, unknownKind: !isSystemOwned, kindUnchecked: false };
}
