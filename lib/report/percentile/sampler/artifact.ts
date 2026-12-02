import { createHash } from "node:crypto";
import { DEATH_SILENCE_DAYS, DEATH_VOLUME_USD, GRAVEYARD_TOKEN_CAP } from "../../graveyard/constants";
import {
  ACTIVE_MIN_TRADES,
  BOT_DUST_AVG_TRADE_USD,
  BOT_PAGE_ROWS,
  BOT_ROUNDTRIP_MIN_BUYS,
  BOT_ROUNDTRIP_SECONDS,
  BOT_ROUNDTRIP_SHARE,
  BOT_ROWS_WINDOW_HOURS,
  BOT_UNIQUE_TOKENS_PER_DAY,
  SAMPLE_CALL_CAP,
  SAMPLE_RPS,
  TOKEN_CALL_CAP,
} from "../constants";
import type { PercentileSample } from "../sample";

/** Hash of the sorted address list. Order-independent; the addresses themselves are never stored. */
export function sampleSetSha256(addresses: readonly string[]): string {
  const sorted = [...addresses].sort();
  return createHash("sha256").update(sorted.join("\n")).digest("hex");
}

export function sortedAscending(values: readonly number[]): number[] {
  return [...values].sort((a, b) => a - b);
}

/** Section 0 constants as used by the run. Mints are left out on purpose (the artifact carries no base58 strings). */
export const SAMPLER_CONSTANTS = {
  DEATH_VOLUME_USD,
  DEATH_SILENCE_DAYS,
  GRAVEYARD_TOKEN_CAP,
  ACTIVE_MIN_TRADES,
  BOT_ROWS_WINDOW_HOURS,
  BOT_PAGE_ROWS,
  BOT_UNIQUE_TOKENS_PER_DAY,
  BOT_ROUNDTRIP_SECONDS,
  BOT_ROUNDTRIP_SHARE,
  BOT_ROUNDTRIP_MIN_BUYS,
  BOT_DUST_AVG_TRADE_USD,
  SAMPLE_CALL_CAP,
  SAMPLE_RPS,
  TOKEN_CALL_CAP,
} as const;

export function caveats(truncated: number): readonly string[] {
  return [
    "Active wallets only: we sampled wallets that traded recently in large, trending and new pools, so this is not all of Solana.",
    "Counts only trades CoinGecko sees; it misses pump.fun bonding-curve swaps, so the sampled wallets are undercounted.",
    "Obvious bots are removed, including wallets whose average trade is under $1 (dust); some remain.",
    `${truncated} ${truncated === 1 ? "wallet" : "wallets"} with very heavy activity ${truncated === 1 ? "was" : "were"} read only partially, so ${truncated === 1 ? "its numbers are a lower bound" : "their numbers are lower bounds"} and your rank may be overstated.`,
  ];
}

export type SampleArtifact = PercentileSample & {
  readonly version: 1;
  readonly asOf: string;
  readonly window: { readonly from: string; readonly to: string };
  readonly scriptGitSha: string;
  readonly pools: readonly { address: string; source: "top" | "mid" | "trending" | "new"; pagesFetched: number }[];
  readonly counts: Record<string, unknown>;
  readonly caveats: readonly string[];
};
