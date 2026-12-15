import { z } from "zod";
import { provenanceSchema } from "./provenance-schema";

// The slide extras (busiest day, win, loss, airdrops, fees, SOL story, coverage flags) now live inside the Report.
// lib/slides/extras.ts mirrors this schema; tests/lib/report/report-extras.test.ts checks that both parse the demo
// extras alike. lib/slides/extras.ts re-exports this file (one copy).

const isoDate = z.string().min(1);

const tokenRef = z.object({ symbol: z.string().min(1), mint: z.string().optional(), logoUrl: z.string().optional() });

const dayRun = z.object({ days: z.number().int().nonnegative(), from: isoDate, to: isoDate });
const swapMark = z.object({ date: isoDate, token: tokenRef });
const dated = z.object({ date: isoDate, usd: z.number() });
const usdMove = z.object({ token: tokenRef, usd: z.number().nonnegative() });

/** Wave C fields (docs/plans/wave-c.md 3.1). All optional so reports baked before Wave C still parse. */
export const rhythmSchema = z.object({
  /** One entry per UTC day with at least one swap, oldest first, capped at 366. */
  activeDays: z.array(z.object({ date: isoDate, swaps: z.number().int().positive() })).max(366),
  longestStreak: dayRun.optional(),
  /** Absent when the window is truncated and no break can be proven, or there are fewer than two active spells. */
  longestBreak: dayRun.optional(),
  monthly: z.array(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/), swaps: z.number().int().positive() })).max(12),
});
export const holdsSchema = z.object({
  /** "First buy to last sell" per token (moving-average basis, S1 Z10). */
  longest: z.object({ token: tokenRef, days: z.number().int().nonnegative(), from: isoDate, to: isoDate }),
  medianDays: z.number().nonnegative().optional(),
  fastest: z.object({ token: tokenRef, days: z.number().int().nonnegative(), multiple: z.number().positive() }).optional(),
});
export const sellStatsSchema = z.object({
  sells: z.number().int().positive(),
  /** Share 0..1 of sells that closed above basis, over the sells we could price with a basis. */
  winRate: z.number().min(0).max(1).optional(),
  /** Of the tokens we could price. */
  missedTotalUsd: z.number().nonnegative().optional(),
  savedTotalUsd: z.number().nonnegative().optional(),
});
export const solYearSchema = z.object({
  first: dated,
  last: dated,
  high: dated,
  low: dated,
  worstDay: z.object({ date: isoDate, pct: z.number() }),
  /** Weekly downsample of the daily series, at most 60 points: [date, usd]. */
  points: z.array(z.tuple([isoDate, z.number()])).max(60),
  /** The day every end point was taken (truncatedAt, or the report date). */
  windowEnd: isoDate,
});
/** Capture only (Phase 5 reads it): what the `info` response we already pay for says, per looked-up token. Never shown before NARR. */
export const tokenFactSchema = z.object({
  mint: z.string().min(1),
  /** Today's CoinGecko tags, not the tags on the day you traded (R2: no category history exists). */
  categories: z.array(z.string()).default([]),
  holders: z.number().int().nonnegative().optional(),
  graduatedAt: isoDate.optional(),
});

/**
 * The lead what-if sale's daily closes (wave 2, regret chart). One `onchain/networks/solana/tokens/{mint}/ohlcv/day` page,
 * the same endpoint and pool choice the counterfactual was priced from, trimmed to the sale day minus 10 days through
 * the end of the counterfactual's own window. Optional: a report without it renders the what-if slide as before.
 * lib/slides/regret-chart.ts checks it against the stored counterfactual before anything is drawn.
 */
export const regretSeriesSchema = z.object({
  kind: z.enum(["missed", "dodged"]),
  mint: z.string().min(1),
  symbol: z.string().min(1),
  /** The token endpoint picks the pool itself and its response does not name it, so this is null for that endpoint. */
  pool: z.string().nullable(),
  /** `meta.base.coingecko_coin_id` of the same response; null when the token has no CoinGecko coin page. */
  coinId: z.string().nullable(),
  currency: z.literal("usd"),
  source: z.literal("coingecko-onchain-ohlcv-day"),
  saleDate: isoDate,
  /** Missed: the peak day. Dodged: the day of the lowest close. Null when the token stopped trading after the sale. */
  peakDate: isoDate.nullable(),
  /** Last day of the counterfactual's window: sale + 30 days, or the day before the report when that is earlier. */
  windowEnd: isoDate,
  /** [day, USD close], oldest first. Days without trades are absent (sparse OHLCV). */
  closes: z.array(z.tuple([isoDate, z.number().positive()])).max(64),
  /** Window days under the graveyard volume floor: a peak never falls on one of them (same rule as the counterfactual). */
  thinDays: z.array(isoDate).optional(),
  /** Live reports only: the sale's own USD price, from the trade the counterfactual was built on. */
  salePriceUsd: z.number().positive().optional(),
  fetchedAt: z.string().min(1),
});
export type RegretSeries = z.infer<typeof regretSeriesSchema>;

export const reportExtrasSchema = z.object({
  totals: z.object({
    tokenCount: z.number().int().nonnegative(),
    volumeUsd: z.number().nonnegative(),
    activeDays: z.number().int().nonnegative(),
    topToken: tokenRef.optional(),
  }),
  busiest: z
    .object({
      date: isoDate,
      swaps: z.number().int().positive(),
      volumeUsd: z.number().nonnegative(),
      /** Hour of day in UTC, 0 to 23. */
      busiestHourUtc: z.number().int().min(0).max(23),
      /**
       * Legacy, never read: reports baked before Dec 9 stored the year's top token by dollars here, not the busiest
       * day's (lib/report/consistency.ts). Kept so those reports still parse.
       */
      topToken: tokenRef.optional(),
      /** The token with the most swaps on that day, when one leads outright. */
      dayTopToken: tokenRef.optional(),
    })
    .optional(),
  win: z
    .object({
      token: tokenRef,
      boughtAt: isoDate.optional(),
      soldAt: isoDate.optional(),
      holdDays: z.number().nonnegative(),
      profitUsd: z.number(),
      multiple: z.number().positive(),
      realized: z.boolean(),
      provenance: provenanceSchema.optional(),
    })
    .optional(),
  loss: z
    .object({
      token: tokenRef,
      boughtAt: isoDate.optional(),
      soldAt: isoDate.optional(),
      holdDays: z.number().nonnegative(),
      lossUsd: z.number().nonnegative(),
      realized: z.boolean(),
      provenance: provenanceSchema.optional(),
    })
    .optional(),
  counterfactuals: z
    .array(
      z.object({
        /** "missed": it climbed after you sold. "dodged": it fell by half or more, or stopped trading, within 30 days of the sale. */
        kind: z.enum(["missed", "dodged"]).default("missed"),
        token: tokenRef,
        soldAt: isoDate,
        peakAt: isoDate.optional(),
        daysBetween: z.number().nonnegative().optional(),
        multiple: z.number().positive().optional(),
        missedUsd: z.number().nonnegative().optional(),
        /** Dodged only. Price you sold at, USD per token. */
        salePriceUsd: z.number().positive().optional(),
        /** Dodged only. Day of the lowest daily close in the 30 days after the sale. Absent when the token stopped trading. */
        lowAt: isoDate.optional(),
        /** Dodged only. Last day the token traded with volume above the death threshold (graveyard rule), when it died. */
        diedAt: isoDate.optional(),
        /** Dodged only. Percent fall from the sale price to the lowest close (0 to 100). Absent when the token stopped trading. */
        dropPct: z.number().min(0).max(100).optional(),
        /** Dodged only. What the sale avoided: qty x (sale price - last close), or the proceeds when the token stopped trading. */
        savedUsd: z.number().nonnegative().optional(),
        /** False when CoinGecko has no price history for the token: shown with a label and left out of the numbers. */
        priced: z.boolean(),
      }),
    )
    .default([]),
  graveyardDetails: z
    .array(z.object({ mint: z.string(), firstTradedAt: isoDate, livedDays: z.number().nonnegative(), logoUrl: z.string().optional() }))
    .default([]),
  percentileBars: z
    .array(z.object({ key: z.enum(["trades", "volume", "profit", "tokens"]), topPct: z.number().min(1).max(100) }))
    .default([]),
  percentileCollectedAt: isoDate.optional(),
  airdrops: z
    .object({ count: z.number().int().nonnegative(), valueUsd: z.number().nonnegative(), best: z.object({ token: tokenRef, usd: z.number() }).optional() })
    .optional(),
  fees: z
    .object({ usd: z.number().nonnegative(), sol: z.number().nonnegative(), failedCount: z.number().int().nonnegative(), tipsUsd: z.number().nonnegative() })
    .optional(),
  solStory: z
    .object({
      solFromUsd: z.number().positive(),
      solToUsd: z.number().positive(),
      yourResultUsd: z.number(),
      holdSolResultUsd: z.number(),
    })
    .optional(),
  firstSwap: swapMark.optional(),
  lastSwap: swapMark.optional(),
  rhythm: rhythmSchema.optional(),
  /** Up to five, ranked by swap count; volume only for priced tokens. */
  topTokens: z.array(z.object({ token: tokenRef, swaps: z.number().int().positive(), volumeUsd: z.number().nonnegative().optional() })).max(5).optional(),
  holds: holdsSchema.optional(),
  /** Per transaction, not per pool hop. */
  moves: z.object({ biggestBuy: usdMove.optional(), biggestSale: usdMove.optional() }).optional(),
  sellStats: sellStatsSchema.optional(),
  /** `labeled` is the denominator: swaps whose protocol label we have. */
  pumpShare: z.object({ labeled: z.number().int().positive(), pumpfun: z.number().int().nonnegative() }).optional(),
  solYear: solYearSchema.optional(),
  tokenFacts: z.array(tokenFactSchema).max(12).optional(),
  peerBest: z.object({ token: tokenRef, bestPeerPnlUsd: z.number(), yourPnlUsd: z.number() }).optional(),
  holdings: z
    .object({
      totalValueUsd: z.number().nonnegative(),
      count: z.number().int().nonnegative(),
      top: z.array(z.object({ token: tokenRef, valueUsd: z.number().nonnegative() })).max(5),
      /** True when the balance snapshot was cut ("top five we could see"). */
      truncated: z.boolean(),
    })
    .optional(),
  /**
   * NFTs the wallet holds now, from one Helius DAS `getAssetsByOwner` page (lib/report/nfts.ts). Absent when the call failed,
   * the page came back full (the count would be a floor, not a count), or the report was baked before this field existed:
   * the NFT screen then skips. Never a guess: no acquisition dates, no "let go" count (DAS carries neither).
   */
  nfts: z
    .object({
      /** Non-burnt items whose `interface` is an NFT standard (V1_NFT, V2_NFT, LEGACY_NFT, ProgrammableNFT, MplCoreAsset). */
      count: z.number().int().nonnegative(),
      /** Of `count`, how many are compressed (`compression.compressed`). Shown in the drawer, never the punchline. */
      compressed: z.number().int().nonnegative(),
      /** The verified collection (`grouping[group_key=collection]`) with the most items, only when it holds 2 or more and has a name. */
      topCollection: z
        .object({
          /** `grouping[].group_value`: the collection's address. */
          id: z.string().min(1),
          /** `grouping[].collection_metadata.name`, trimmed. */
          name: z.string().min(1),
          count: z.number().int().min(2),
        })
        .optional(),
      /** Distinct verified collections among `count`. */
      collections: z.number().int().nonnegative(),
      /**
       * Items in the biggest verified collection, named or not (0 when none has a collection). `topCollection` can be absent
       * while this is 2 or more (the biggest one has no name): copy may say "no two from the same collection" only when this is 1 or less.
       */
      largestCollection: z.number().int().nonnegative(),
      /** ISO timestamp of the DAS call: the count is true as of this moment, not as of the report window's end. */
      asOf: z.string().min(1),
    })
    .optional(),
  regretSeries: regretSeriesSchema.optional(),
  pnlTotalUsd: z.number().optional(),
  pnlUnrealizedShare: z.number().min(0).max(1).optional(),
  coverage: z
    .object({
      /** Budget reached: only this many top tokens were priced. */
      pricedTopTokens: z.number().int().positive().optional(),
      /** History cap reached: slides cover Jan 1 to this date. */
      truncatedAt: isoDate.optional(),
      /** Redis missing in production: no share link, download only. */
      sharingOff: z.boolean().default(false),
      /** Date the data really starts (first event day); absent on reports baked before Wave C. */
      windowStart: isoDate.optional(),
    })
    .default({ sharingOff: false }),
});
export type ReportExtras = z.infer<typeof reportExtrasSchema>;
export type TokenRef = z.infer<typeof tokenRef>;
export type RhythmExtras = z.infer<typeof rhythmSchema>;
export type TokenFactExtras = z.infer<typeof tokenFactSchema>;
