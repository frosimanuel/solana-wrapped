import "server-only";
import type { Address } from "@solana/kit";
import { createBudgetedFetch, type FetchImpl } from "@/lib/clients/fetch-with-budget";
import { HELIUS_KEY_VAR, HELIUS_RPC_URL } from "@/lib/clients/helius";
import type { SnsRpc } from "./sns";

/**
 * The mainnet RPC behind the SNS reads. Helius when its key is set (the same key the report uses, server-side only),
 * the public mainnet endpoint otherwise so a fresh clone still resolves names. Each lookup gets its own small budget:
 * a resolve is at most 4 calls, a primary-name read at most 5.
 */
export const PUBLIC_MAINNET_RPC_URL = "https://api.mainnet-beta.solana.com";
const MAX_CALLS_PER_LOOKUP = 8;

type Env = Readonly<Record<string, string | undefined>>;

export function snsRpcUrl(env: Env): string {
  const key = env[HELIUS_KEY_VAR];
  const hasKey = key !== undefined && key !== "";
  if (!hasKey) return PUBLIC_MAINNET_RPC_URL;
  return `${HELIUS_RPC_URL}?api-key=${encodeURIComponent(key)}`;
}

interface RpcEnvelope {
  readonly result?: unknown;
  readonly error?: { readonly code?: number; readonly message?: string };
}

export class SnsRpcError extends Error {
  readonly code: number | undefined;
  constructor(method: string, code: number | undefined) {
    super(`sns rpc ${method} failed${code === undefined ? "" : ` (${code})`}`);
    this.name = "SnsRpcError";
    this.code = code;
  }
}

/** JSON-RPC "invalid params": what a mint that does not exist returns to getTokenLargestAccounts. */
const INVALID_PARAMS = -32602;

function decodeBase64(value: unknown): Uint8Array | null {
  if (value === null || typeof value !== "object") return null;
  const data = (value as { data?: unknown }).data;
  if (!Array.isArray(data) || typeof data[0] !== "string") return null;
  return new Uint8Array(Buffer.from(data[0], "base64"));
}

export function createSnsRpc(options: { readonly url: string; readonly fetchImpl?: FetchImpl; readonly signal?: AbortSignal }): SnsRpc {
  const budget = createBudgetedFetch({
    provider: "sns-rpc",
    maxCalls: MAX_CALLS_PER_LOOKUP,
    requestsPerSecond: 10,
    fetchImpl: options.fetchImpl,
    familyOf: (_url, init) => {
      const body = typeof init?.body === "string" ? init.body : "";
      return /"method":"(\w+)"/.exec(body)?.[1] ?? "rpc";
    },
  });

  async function call(method: string, params: readonly unknown[]): Promise<RpcEnvelope> {
    const response = await budget.fetch(options.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: options.signal,
    });
    if (!response.ok) throw new SnsRpcError(method, response.status);
    return (await response.json()) as RpcEnvelope;
  }

  return {
    async getAccounts(addresses: readonly Address[]): Promise<readonly (Uint8Array | null)[]> {
      const envelope = await call("getMultipleAccounts", [addresses, { encoding: "base64", commitment: "confirmed" }]);
      if (envelope.error !== undefined) throw new SnsRpcError("getMultipleAccounts", envelope.error.code);
      const value = (envelope.result as { value?: unknown } | undefined)?.value;
      if (!Array.isArray(value) || value.length !== addresses.length) throw new SnsRpcError("getMultipleAccounts", undefined);
      return value.map(decodeBase64);
    },
    async getLargestTokenAccount(mint: Address): Promise<Address | null> {
      const envelope = await call("getTokenLargestAccounts", [mint, { commitment: "confirmed" }]);
      if (envelope.error?.code === INVALID_PARAMS) return null;
      if (envelope.error !== undefined) throw new SnsRpcError("getTokenLargestAccounts", envelope.error.code);
      const value = (envelope.result as { value?: readonly { address?: unknown }[] } | undefined)?.value;
      const first = value?.[0]?.address;
      return typeof first === "string" ? (first as Address) : null;
    },
  };
}
