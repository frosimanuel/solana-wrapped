import { z } from "zod";
import { coverageSchema } from "@/lib/report/types";

/**
 * The ledger: a wallet's per-token books for the report year. Every field is copied from the Report, from the pricing
 * ledger the price stage already built (the "seed"), or is arithmetic over those. Nothing here calls a provider.
 */
export const LEDGER_SCHEMA_VERSION = 1;
export const LEDGER_COST_BASIS_METHOD = "moving-average cost basis";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const usd = z.number().finite();
const qty = z.number().finite().nonnegative();
const count = z.number().int().nonnegative();

/**
 * held: quantity left above dust. closed: nothing (or only dust) left. dead: the token stopped trading (graveyard rule).
 * unknown: the source holds no quantity for this token (a report-only ledger).
 */
export const positionStatusSchema = z.enum(["held", "closed", "dead", "unknown"]);
export type PositionStatus = z.infer<typeof positionStatusSchema>;

/** pricing-ledger: every field the moving-average ledger tracks. report: only what the stored Report names. */
export const ledgerSourceSchema = z.enum(["pricing-ledger", "report"]);
export type LedgerSource = z.infer<typeof ledgerSourceSchema>;

export const ledgerPositionSchema = z.object({
  mint: z.string().min(1),
  symbol: z.string().min(1),
  source: ledgerSourceSchema,
  /** Priced buys only: quantity received and dollars paid (cost at the swap's own price). */
  boughtQty: qty.nullable(),
  boughtUsd: usd.nullable(),
  buys: count.nullable(),
  /** Priced sells only: quantity given and dollars received. */
  soldQty: qty.nullable(),
  soldUsd: usd.nullable(),
  sells: count.nullable(),
  /** The wallet's own successful swaps that touched this token, priced or not. */
  swaps: count.nullable(),
  /** Dollars traded through this token, buys plus sells. */
  volumeUsd: usd.nullable(),
  /** Moving-average cost per unit of what is still held. */
  avgCostUsd: usd.nullable(),
  heldQty: qty.nullable(),
  holdingValueUsd: usd.nullable(),
  realizedUsd: usd.nullable(),
  /** Null when there is a holding but no price to value it at. */
  unrealizedUsd: usd.nullable(),
  /** realized + unrealized; null when unrealized is unknown for a token still held. */
  pnlUsd: usd.nullable(),
  firstActivity: isoDate.nullable(),
  lastActivity: isoDate.nullable(),
  deathDate: isoDate.nullable(),
  status: positionStatusSchema,
});
export type LedgerPosition = z.infer<typeof ledgerPositionSchema>;

export const ledgerDailyRowSchema = z.object({
  date: isoDate,
  /** Successful swaps that day (0 on the closing as-of row when nothing traded). */
  swaps: count.nullable(),
  boughtUsd: usd.nullable(),
  soldUsd: usd.nullable(),
  /** SOL/USD close that day, from the same daily series the report priced with. */
  solUsd: usd.nullable(),
  /** D-018/D-021 "if you had held SOL" result for every buy made up to and including this day. */
  holdSolResultUsd: usd.nullable(),
});
export type LedgerDailyRow = z.infer<typeof ledgerDailyRowSchema>;

export const ledgerSchema = z.object({
  schemaVersion: z.literal(LEDGER_SCHEMA_VERSION),
  address: z.string().min(1),
  year: z.literal(2026),
  /** When the data under this ledger was last pulled from the providers: the report's generatedAt. */
  lastSyncedAt: z.string().min(1),
  source: ledgerSourceSchema,
  costBasisMethod: z.literal(LEDGER_COST_BASIS_METHOD),
  positions: z.array(ledgerPositionSchema),
  dailyRows: z.array(ledgerDailyRowSchema),
  /** Whole-year SOL comparison, copied from the report's SOL story. */
  solHold: z
    .object({ yourResultUsd: usd, holdSolResultUsd: usd, solFromUsd: usd, solToUsd: usd })
    .nullable(),
  /** The Report's coverage block, verbatim. Null only for a report too old to carry one. */
  coverage: coverageSchema.nullable(),
  provenance: z.object({
    trades: z.string(),
    prices: z.string(),
    deathDates: z.string(),
  }),
});
export type Ledger = z.infer<typeof ledgerSchema>;

/** Per-token rows the price stage derives from its in-memory pricing ledger. Same fields as a position, minus naming. */
export const ledgerSeedPositionSchema = ledgerPositionSchema.omit({ symbol: true, source: true });
export type LedgerSeedPosition = z.infer<typeof ledgerSeedPositionSchema>;

/** What the price stage keeps (only with LEDGER_V1=1) so the render stage can write a complete ledger. JSON-safe. */
export const ledgerSeedSchema = z.object({
  schemaVersion: z.literal(LEDGER_SCHEMA_VERSION),
  positions: z.array(ledgerSeedPositionSchema),
  dailyRows: z.array(ledgerDailyRowSchema),
});
export type LedgerSeed = z.infer<typeof ledgerSeedSchema>;
