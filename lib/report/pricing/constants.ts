import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

// Single home for the numbers in docs/specs/pricing-and-pnl.md (section 10). Names match the spec.
export const LOOKBACK_DAYS = 7;
export const SOL_LOOKBACK_DAYS = 3;
export const OPENING_MAX_FORWARD_DAYS = 30;
export const CF_WINDOW_DAYS = 30;
export const MIN_SELL_USD = 25;
export const MIN_MISSED_USD = 50;
export const MIN_RATIO = 1.2;
export const MIN_PARTIAL_DAYS = 7;
// One value for the death rule: the graveyard owns it and pricing re-exports it.
export { DEATH_VOLUME_USD } from "../graveyard/constants";
export const DENOM_TOLERANCE = 0.25;
export const DUST_USD = 1;
export const MIRROR_MIN_DROP = 0.5;
export const COUNTERFACTUAL_TOKEN_CAP = 25;
export const POOL_OHLCV_METHOD = "CoinGecko onchain · pool OHLCV daily close";
export const YEAR_START_DAY = "2026-01-01";
export const YEAR_END_ISO = "2026-12-31T23:59:59Z";

export const WSOL_MINT = "So11111111111111111111111111111111111111112";
export const NATIVE_SOL_MINT = "11111111111111111111111111111111";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
export const STABLE_MINTS: ReadonlySet<string> = new Set([USDC_MINT, USDT_MINT]);

export const ATTRIBUTION = ATTRIBUTION_TEXT;
