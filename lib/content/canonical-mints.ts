/**
 * R4-08: well-known tickers and the one mint each really is. A token that carries one of these tickers on any other
 * mint is a copycat, so every screen shows it with its mint suffix ("WIF 7xKX"), even when it is the only one in the
 * report (lib/content/token-label.ts).
 *
 * Kept short on purpose, and every entry is proven by a CoinGecko response stored in this repo that pairs the mint
 * with a CoinGecko coin id (no entry comes from memory):
 * - SOL, WSOL: So11111111111111111111111111111111111111112 is `coingecko_coin_id: "wrapped-solana"`, symbol "SOL", in
 *   fixtures/coingecko/wallet-balances.json, and the quote token's `coingecko_coin_id` in
 *   fixtures/coingecko/ohlcv-day-WIF-page1.json.
 * - USDC: EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v is `coingecko_coin_id: "usd-coin"`, symbol "USDC", in
 *   fixtures/coingecko/wallet-balances.json.
 * - WIF: EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm is `meta.base.coingecko_coin_id: "dogwifcoin"` in
 *   fixtures/coingecko/ohlcv-day-WIF-page1.json and -page2.json (also docs/research/coingecko-probe-2-2026-12-01.md).
 * - PIPPIN: Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump is `coingecko_coin_id: "pippin"` in
 *   fixtures/coingecko/wallet-balances.json.
 *
 * - ORCA: orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kktZE is `platforms.solana` of CoinGecko `coins/orca` (public API,
 *   checked 2026-12-10, ninth lead; `coins/solana/contract/<mint>` answered "coin not found" for it, so the coin page is
 *   the proof).
 * - JUP: JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN is id "jupiter-exchange-solana" on `coins/solana/contract/<mint>`
 *   (public API, checked 2026-12-10).
 * - BONK: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 is id "bonk" on `coins/solana/contract/<mint>` (public API,
 *   checked 2026-12-10).
 *
 * Left out until a CoinGecko response proves their mint: RAY, PYTH, JTO, POPCAT, USDT. Add one only with its proof.
 */
export const CANONICAL_MINTS: Readonly<Record<string, string>> = {
  SOL: "So11111111111111111111111111111111111111112",
  WSOL: "So11111111111111111111111111111111111111112",
  USDC: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  WIF: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  PIPPIN: "Dfh5DzRgSvvCFDoYc2ciTkMrbDfRKybA4SoFbPmApump",
  ORCA: "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kktZE",
  JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
};

/** True when `symbol` is a listed ticker and `mint` is not its real mint. A token without a mint is never called a copycat. */
export function isCopycat(symbol: string, mint: string | undefined): boolean {
  if (mint === undefined || mint === "") return false;
  const canonical = CANONICAL_MINTS[symbol.trim().toUpperCase()];
  return canonical !== undefined && canonical !== mint;
}
