import "server-only";
import { getCache } from "@/lib/cache";
import { isWalletAddress } from "@/lib/solana/sns";
import { displayablePrimaryName } from "@/lib/solana/sns-name";
import { createSnsRpc, snsRpcUrl } from "@/lib/solana/sns-rpc";
import { PRIMARY_TIMEOUT_MS, primaryNameCached } from "@/lib/solana/sns-service";

/**
 * The card's name line: the wallet's primary SNS name, read on the server from the stored share's own address (never
 * from the client), through the same 6-hour cache the deck uses. Null when the wallet has none or the name is too long
 * to set; throws when the lookup fails so the card renders without it on the short cache.
 */
export async function loadCardHandleName(address: string): Promise<string | null> {
  if (!isWalletAddress(address)) return null;
  const rpc = createSnsRpc({ url: snsRpcUrl(process.env), signal: AbortSignal.timeout(PRIMARY_TIMEOUT_MS) });
  const name = await primaryNameCached({ cache: getCache(), rpc }, address);
  return displayablePrimaryName(name);
}
