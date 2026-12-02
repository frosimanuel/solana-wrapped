export { NON_TOKEN_MINTS } from "../graveyard/constants";

/** Sample wallets need at least this many distinct tx in the window to count as "active". */
export const ACTIVE_MIN_TRADES = 10;
/** B1: a full page of rows spanning less than this many hours is a bot. */
export const BOT_ROWS_WINDOW_HOURS = 24;
/** B1: a page is "full" at this many rows (CoinGecko page size). */
export const BOT_PAGE_ROWS = 300;
/** B2: distinct tokens in a single UTC day at or above this is a bot. */
export const BOT_UNIQUE_TOKENS_PER_DAY = 40;
/** B3: a buy followed by a sell of the same mint within this many seconds is a round trip. */
export const BOT_ROUNDTRIP_SECONDS = 60;
/** B3: a bot when round trips are at least this share of buys... */
export const BOT_ROUNDTRIP_SHARE = 0.3;
/** ...and the wallet has at least this many buys. */
export const BOT_ROUNDTRIP_MIN_BUYS = 10;
/** B4 (D-036): a wallet whose average trade (volume in USD divided by trades) is under this many dollars is dust, dropped as a bot. */
export const BOT_DUST_AVG_TRADE_USD = 1;
/** CoinGecko calls per sampled wallet. */
export const SAMPLE_CALL_CAP = 25;
/** Sustained request rate (probe: no 429 at about 3 req/s). */
export const SAMPLE_RPS = 3;
/** Metrics with fewer sampled wallets than this are hidden ("sample too small"). */
export const MIN_SAMPLE_SIZE = 100;
/** Token death calls over this cap drop deadTokenPct from the artifact. */
export const TOKEN_CALL_CAP = 8000;
