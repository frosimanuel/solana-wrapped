import { COINGECKO_KEY_VAR } from "@/lib/clients/coingecko";
import { HELIUS_KEY_VAR } from "@/lib/clients/helius";

type Env = Readonly<Record<string, string | undefined>>;

/**
 * D-019 and D-035: a live report needs both keys (Helius builds the trade list, CoinGecko prices it). Reads presence
 * only; the values are never returned, logged or put in a response.
 */
export function hasProviderKeys(env: Env): boolean {
  return [COINGECKO_KEY_VAR, HELIUS_KEY_VAR].every((name) => (env[name] ?? "").trim() !== "");
}
