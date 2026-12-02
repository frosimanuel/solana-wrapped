/**
 * Open the current page inside a wallet's in-app browser (phones without an injected wallet).
 * Formats read from the official docs on 2026-12-01:
 * - Phantom: https://docs.phantom.com/phantom-deeplinks/other-methods/browse.md
 *   `https://phantom.com/ul/browse/<url>?ref=<ref>`, both URL-encoded, no session needed.
 * - Solflare: https://docs.solflare.com/solflare/technical/deeplinks/other-methods/browse.md
 *   `https://solflare.com/ul/v1/browse/<url>?ref=<ref>`, both URL-encoded, no session needed.
 * These are plain links the user taps; they are not pasted into a mobile browser and need no CSP allowance
 * (see the report: top-level link navigation is governed by neither form-action nor connect-src).
 */
export function phantomBrowseUrl(pageUrl: string, refOrigin: string): string {
  return `https://phantom.com/ul/browse/${encodeURIComponent(pageUrl)}?ref=${encodeURIComponent(refOrigin)}`;
}

export function solflareBrowseUrl(pageUrl: string, refOrigin: string): string {
  return `https://solflare.com/ul/v1/browse/${encodeURIComponent(pageUrl)}?ref=${encodeURIComponent(refOrigin)}`;
}

/** True when a Wallet Standard account lists test networks and no mainnet. Unknown or empty chains are not flagged. */
export function isTestNetworkOnly(chains: readonly string[] | undefined): boolean {
  if (chains === undefined || chains.length === 0) return false;
  const hasMainnet = chains.includes("solana:mainnet");
  const hasTestNetwork = chains.some((chain) => chain === "solana:devnet" || chain === "solana:testnet");
  return hasTestNetwork && !hasMainnet;
}
