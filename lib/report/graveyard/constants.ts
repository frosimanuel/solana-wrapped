// Named constants for the graveyard, totals and percentile lanes (spec section 0).
// Shown in every provenance drawer, so they are values, not magic numbers in code.

/** Day-candle volume (USD) a day needs to count as "traded". Tuned on day 6 against real wallets. */
export const DEATH_VOLUME_USD = 100;
/** Dead when the last qualifying candle is at least this many UTC days before asOf; also the zombie gap. */
export const DEATH_SILENCE_DAYS = 30;
/** Only the top tokens by traded USD are priced and judged (plan section 3). */
export const GRAVEYARD_TOKEN_CAP = 25;
/** Card flag: the user's USD on the death day is at least this share of that candle's volume. */
export const OWN_SHARE_FLAG = 0.5;

export const WSOL_MINT = "So11111111111111111111111111111111111111112";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

/** Never counted as "tokens touched". */
export const NON_TOKEN_MINTS: ReadonlySet<string> = new Set([WSOL_MINT, USDC_MINT, USDT_MINT]);
