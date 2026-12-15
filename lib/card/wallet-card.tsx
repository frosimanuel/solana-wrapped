import "server-only";
import type { Report } from "@/lib/report/types";
import { FALLBACK_CACHE_CONTROL, respondWithCard, type RespondDeps } from "./respond";
import { buildSharePayload, type SharePayload } from "./share-payload";

/** A Solana address as the deck route takes it. Anything else never reaches a loader. */
const WALLET_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export interface WalletCardDeps extends Omit<RespondDeps, "loadPayload" | "loadHandleName"> {
  /** A finished report without starting a job (`loadFinishedReport`): the baked fixture, else the cached report, else null. */
  readonly loadReport: (address: string) => Promise<Report | null>;
}

/**
 * Wave 2 share-loop: the link preview of `/w/<address>`, so a pasted deck link unfurls the card. The same renderer and
 * card model as `/s/<id>` (D-058). It only reads: the baked demo report, else the cached report, else nothing, and then
 * the generic card. It never starts a pipeline run, never calls CoinGecko or Helius, and never writes to the cache.
 * The primary-name lookup (an RPC call) is skipped on purpose. A wallet with no report yet gets the generic card with a
 * short cache, so the card replaces it soon after the wallet's report is made.
 */
export async function respondWithWalletCard(address: string, deps: WalletCardDeps): Promise<Response> {
  const isAddress = WALLET_ADDRESS.test(address);
  const report = isAddress ? await deps.loadReport(address).catch(() => null) : null;
  const payload: SharePayload | null = report === null ? null : buildSharePayload(report, 0);
  const { loadReport: _unused, ...rest } = deps;
  void _unused;
  const response = await respondWithCard(address, { ...rest, loadPayload: async () => payload });
  if (payload !== null) return response;
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", FALLBACK_CACHE_CONTROL);
  return new Response(response.body, { status: response.status, headers });
}
