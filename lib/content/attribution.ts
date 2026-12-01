/**
 * Single source of truth for the CoinGecko attribution shown wherever data appears
 * (slides, share card, OG image, landing, README copy). D-015: wording follows the CoinGecko
 * attribution guide (docs/research/attribution-and-submission.md); change it here only.
 *
 * Where there is room, render ATTRIBUTION_PREFIX + the logo (alt ATTRIBUTION_LOGO_ALT) linked to
 * ATTRIBUTION_URL. Where only text fits (alt text, meta description), use ATTRIBUTION_TEXT.
 * Wording and link target are the guide's "Powered by CoinGecko API" form (D-015, flipped 2026-12-01).
 */
export const ATTRIBUTION_TEXT = "Powered by CoinGecko API";
export const ATTRIBUTION_URL = "https://www.coingecko.com/en/api/?utm_source=solana-wrapped&utm_medium=referral";

/** Text shown left of the logo lockup ("Powered by" + CoinGecko API logo). */
export const ATTRIBUTION_PREFIX = "Powered by";
/** Official CoinGecko API combination mark, white wordmark, for dark backgrounds (public/brand/README.md). */
export const ATTRIBUTION_LOGO_SRC = "/brand/coingecko-api-lockup.svg";
export const ATTRIBUTION_LOGO_ALT = "CoinGecko API";
/** viewBox 1000x182: width = height * ATTRIBUTION_LOGO_RATIO. */
export const ATTRIBUTION_LOGO_RATIO = 1000 / 182;
