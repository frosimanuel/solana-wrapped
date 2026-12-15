// The receipt, v1: the whole year as one plain file a person (or an assistant) can read and check. It is a pure function of
// the cached Report (lib/receipt/build.ts): every field below is copied from the Report or from the deck's own view model
// (lib/slides/view-model.ts), never computed from a provider call. `public/schema/receipt.v1.json` is the JSON Schema form
// of `ReceiptSchema`; scripts/check-receipt-honesty.ts fails when the two drift apart.
import { z } from "zod";
import { SLIDE_KEYS } from "@/lib/content/types";
import { coverageSchema } from "@/lib/report/types";

export const RECEIPT_VERSION = 1;

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** One source line in a slide's "How we computed this" drawer, as the deck shows it (`DrawerEntry`). */
export const receiptSourceSchema = z.object({
  source: z.enum(["coingecko", "helius"]),
  endpoint: z.string().min(1),
  method: z.string().optional(),
  window: z.string().optional(),
});

/** A slide's `ProvenanceView`, verbatim. */
export const receiptProvenanceSchema = z.object({
  /** The two-sentence "How we computed this" text. */
  summary: z.string(),
  entries: z.array(receiptSourceSchema),
  /** Plain-language limits of the data on this slide. Empty when the slide has none. */
  notes: z.array(z.string()),
});

/** One screen of the deck, in deck order, keyed by the deck's own slide key. All text is the view model's, verbatim. */
export const receiptSectionSchema = z.object({
  key: z.enum(SLIDE_KEYS),
  label: z.string(),
  setup: z.string(),
  headline: z.string(),
  subline: z.string(),
  /** The screen's big number as displayed, with its caption. Null when the screen has none. */
  hero: z.object({ text: z.string(), tag: z.string(), unit: z.string().optional() }).nullable(),
  /** Set when the screen has no data: this sentence replaces the numbers. */
  emptyText: z.string().nullable(),
  /** The punchlines the deck picked for this screen, text only. */
  punchlines: z.array(z.string()),
  /** The one plain provenance line shown on the screen. */
  source: z.string(),
  provenance: receiptProvenanceSchema,
});

/**
 * A dated table. `path` names the Report field the points were copied from. `section` is the deck screen whose provenance
 * covers the series, or null when that screen is not in this wallet's deck.
 */
export const receiptSeriesSchema = z.object({
  id: z.enum(["activeDays", "solWeekly"]),
  path: z.enum(["extras.rhythm.activeDays", "extras.solYear.points"]),
  label: z.string(),
  unit: z.enum(["swaps", "usd"]),
  section: z.enum(SLIDE_KEYS).nullable(),
  points: z.array(z.tuple([isoDay, z.number()])),
});

/**
 * One number from the Report, named by its path (`extras.win.profitUsd`, `extras.counterfactuals[0].missedUsd`,
 * `sections[0].tradeCount`). `value` is byte-equal to the Report's value at `path`. `token` and `date` are the Report's own
 * symbol and date for that row, when the row has one. `mint` identifies the token: two tokens can share a symbol (28K7 trades
 * two different TARD), so a reader groups and joins rows by `mint`, never by `token`, which is for display only.
 */
export const receiptAmountSchema = z.object({
  path: z.string().min(1),
  label: z.string(),
  unit: z.enum(["usd", "sol", "count", "days", "multiple", "share", "pct"]),
  value: z.number(),
  token: z.string().optional(),
  mint: z.string().optional(),
  date: z.string().optional(),
  section: z.enum(SLIDE_KEYS).nullable(),
});

/**
 * A limit of this receipt in one plain sentence. `code` is the `coverage` field (or `extras.*` path) that sets it, so a
 * reader can check it. `coverageMissing` marks a report baked before coverage existed.
 */
export const receiptLimitSchema = z.object({
  code: z.string().min(1),
  text: z.string().min(1),
});

/**
 * The fields a full answer needs that the Report never holds. Each names where the figure would sit if a later pipeline
 * measured it; until then it stays here as `value: null` with one plain sentence saying what is missing. Never a guess, never 0.
 */
export const UNMEASURED_PATHS = ["extras.fees.swapFeesUsd", "extras.rhythm.dailyResultUsd"] as const;

/**
 * A figure this receipt cannot give: `value` is always null, `text` says why in one sentence. Added in v1 (2026-12-15) as an
 * optional field: a receipt built before it has no `unmeasured`, and that never means "nothing is missing".
 */
export const receiptUnmeasuredSchema = z.object({
  path: z.enum(UNMEASURED_PATHS),
  value: z.null(),
  text: z.string().min(1),
});

export const ReceiptSchema = z.object({
  receipt: z.literal(RECEIPT_VERSION),
  address: z.string().min(1),
  /** When the Report was generated. The caller passes `report.generatedAt` so one report always gives the same bytes. */
  generatedAt: z.string().min(1),
  window: z.object({
    /** First day covered, UTC. */
    from: isoDay,
    /** Last day covered, UTC: the truncation day when the history was cut oldest first, else the report day. */
    to: isoDay,
    /** The deck's own period label ("2026 so far"). */
    label: z.string(),
    /** Set when the transaction cap cut the history: `from` when the newest were kept, `to` when the oldest were. */
    truncatedAt: isoDay.nullable(),
  }),
  /** `report.coverage`, verbatim. Null on reports baked before coverage existed. */
  coverage: coverageSchema.nullable(),
  sections: z.array(receiptSectionSchema),
  series: z.array(receiptSeriesSchema),
  amounts: z.array(receiptAmountSchema),
  limits: z.array(receiptLimitSchema),
  /** Figures the Report does not hold, each null with its reason. Optional: receipts built before 2026-12-15 lack it. */
  unmeasured: z.array(receiptUnmeasuredSchema).optional(),
});

export type Receipt = z.infer<typeof ReceiptSchema>;
export type ReceiptSection = z.infer<typeof receiptSectionSchema>;
export type ReceiptSeries = z.infer<typeof receiptSeriesSchema>;
export type ReceiptAmount = z.infer<typeof receiptAmountSchema>;
export type ReceiptLimit = z.infer<typeof receiptLimitSchema>;
export type ReceiptUnmeasured = z.infer<typeof receiptUnmeasuredSchema>;
export type ReceiptUnit = ReceiptAmount["unit"];
