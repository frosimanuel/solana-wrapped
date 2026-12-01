import "server-only";
import { z } from "zod";
import { MissingApiKeyError, ProviderHttpError, ProviderShapeError } from "./errors";
import { createBudgetedFetch, type BudgetedFetch, type FetchImpl } from "./fetch-with-budget";

export const HELIUS_RPC_URL = "https://mainnet.helius-rpc.com/";
export const HELIUS_KEY_VAR = "HELIUS_API_KEY";

// TODO: tighten these once docs/research/helius-probe-2026-12-01.md lands (filters, sort order, pagination token, response row shape).
export type GetTransactionsOptions = Readonly<Record<string, unknown>>;

const rpcResponseSchema = z.object({
  jsonrpc: z.string().optional(),
  id: z.union([z.string(), z.number(), z.null()]).optional(),
  result: z.unknown().optional(),
  error: z.object({ code: z.number().optional(), message: z.string().optional() }).optional(),
});

export interface HeliusClientOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly fetchImpl?: FetchImpl;
  readonly maxCalls?: number;
  readonly requestsPerSecond?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

export interface HeliusClient {
  getTransactionsForAddress(address: string, options?: GetTransactionsOptions): Promise<unknown>;
  readonly budget: BudgetedFetch;
}

export function createHeliusClient(options: HeliusClientOptions = {}): HeliusClient {
  const budget = createBudgetedFetch({
    provider: "helius",
    maxCalls: options.maxCalls ?? 200,
    requestsPerSecond: options.requestsPerSecond ?? 5,
    fetchImpl: options.fetchImpl,
    sleep: options.sleep,
    now: options.now,
  });

  function readKey(): string {
    const env = options.env ?? process.env;
    const key = env[HELIUS_KEY_VAR];
    if (key === undefined || key === "") throw new MissingApiKeyError(HELIUS_KEY_VAR);
    return key;
  }

  return {
    budget,
    async getTransactionsForAddress(address: string, txOptions?: GetTransactionsOptions): Promise<unknown> {
      const key = readKey();
      const params: unknown[] = txOptions === undefined ? [address] : [address, txOptions];
      const response = await budget.fetch(`${HELIUS_RPC_URL}?api-key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: "1", method: "getTransactionsForAddress", params }),
      });
      if (!response.ok) throw new ProviderHttpError("helius", response.status);
      const parsed = rpcResponseSchema.safeParse(await response.json());
      if (!parsed.success) throw new ProviderShapeError("helius", "json-rpc envelope");
      if (parsed.data.error !== undefined) {
        throw new ProviderShapeError("helius", `rpc error ${parsed.data.error.code ?? "unknown"}`);
      }
      return parsed.data.result;
    },
  };
}

let shared: HeliusClient | undefined;

export function getHeliusClient(): HeliusClient {
  shared ??= createHeliusClient();
  return shared;
}
