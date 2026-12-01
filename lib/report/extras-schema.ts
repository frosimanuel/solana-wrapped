import { z } from "zod";
import { provenanceSchema } from "./provenance-schema";

// The slide extras (busiest day, win, loss, airdrops, fees, SOL story, coverage flags) now live inside the Report.
// This schema is kept field-for-field identical to lib/slides/extras.ts; tests/lib/report/extras-parity.test.ts
// guards it. TODO(ui lane): make lib/slides/extras.ts re-export this file and delete its copy.

const isoDate = z.string().min(1);

const tokenRef = z.object({ symbol: z.string().min(1), mint: z.string().optional(), logoUrl: z.string().optional() });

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
      topToken: tokenRef.optional(),
    })
    .optional(),
  win: z
    .object({
      token: tokenRef,
      boughtAt: isoDate,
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
      boughtAt: isoDate,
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
        token: tokenRef,
        soldAt: isoDate,
        peakAt: isoDate.optional(),
        daysBetween: z.number().nonnegative().optional(),
        multiple: z.number().positive().optional(),
        missedUsd: z.number().nonnegative().optional(),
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
  pnlTotalUsd: z.number().optional(),
  pnlUnrealizedShare: z.number().min(0).max(1).optional(),
  coverage: z
    .object({
      /** No Helius key: some pump.fun trades can be missing. */
      fallbackMode: z.boolean().default(false),
      /** Budget reached: only this many top tokens were priced. */
      pricedTopTokens: z.number().int().positive().optional(),
      /** History cap reached: slides cover Jan 1 to this date. */
      truncatedAt: isoDate.optional(),
      /** Redis missing in production: no share link, download only. */
      sharingOff: z.boolean().default(false),
    })
    .default({ fallbackMode: false, sharingOff: false }),
});
export type ReportExtras = z.infer<typeof reportExtrasSchema>;
export type TokenRef = z.infer<typeof tokenRef>;
