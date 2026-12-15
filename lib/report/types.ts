import { z } from "zod";
import type { Cache } from "@/lib/cache/types";
import type { STAGE_NAMES } from "./constants";
import type { Diagnostics, DiagnosticsRecorder, Provider } from "./diagnostics";

import { provenanceSchema, type Provenance } from "./provenance-schema";
import { reportExtrasSchema } from "./extras-schema";

export { provenanceSchema };
export type { Provenance };

const totalsSlide = z.object({
  kind: z.literal("totals"),
  provenance: provenanceSchema,
  tradeCount: z.number().int().nonnegative(),
  realizedPnlUsd: z.number(),
});

const graveyardSlide = z.object({
  kind: z.literal("graveyard"),
  provenance: provenanceSchema,
  tokens: z.array(z.object({ mint: z.string(), symbol: z.string(), deathDate: z.string() })),
});

const counterfactualSlide = z.object({
  kind: z.literal("counterfactual"),
  provenance: provenanceSchema,
  mint: z.string(),
  soldAt: z.string(),
  peakMultiple: z.number().positive(),
});

const percentileSlide = z.object({
  kind: z.literal("percentile"),
  provenance: provenanceSchema,
  metric: z.string(),
  percentile: z.number().min(0).max(100),
  sampleSize: z.number().int().positive(),
  /** Sample method, for example "placeholder". Shown next to the number. */
  method: z.string().optional(),
  /** True when the sample is the committed placeholder, not real wallets. */
  placeholder: z.boolean().optional(),
  /** True when the slide must not be shown (placeholder sample in production, D-014). */
  hidden: z.boolean().optional(),
  collectedAt: z.string().optional(),
});

export const slideSchema = z.discriminatedUnion("kind", [
  totalsSlide,
  graveyardSlide,
  counterfactualSlide,
  percentileSlide,
]);
export type Slide = z.infer<typeof slideSchema>;

const selectedPunchlineSchema = z.object({
  id: z.string(),
  text: z.string(),
  tone: z.string(),
  priority: z.number(),
  isFallback: z.boolean(),
  pool: z.string(),
});

/** Degraded states and cost of the run. Every flag here has a user-visible label in the deck. */
export const coverageSchema = z.object({
  /** Report window as unix seconds. */
  from: z.number(),
  to: z.number(),
  /** The transaction cap cut the history; the newest transactions are missing. */
  truncated: z.boolean(),
  /** Unix seconds up to which history is complete. */
  windowEnd: z.number(),
  transactions: z.number().int().nonnegative(),
  monthsFromCache: z.number().int().nonnegative(),
  monthsFetched: z.number().int().nonnegative(),
  parsedEventsCalls: z.number().int().nonnegative(),
  /** Months whose Parsed Events call failed (labels missing, amounts still exact). */
  unlabeledMonths: z.number().int().nonnegative(),
  parserOutage: z.boolean(),
  malformed: z.number().int().nonnegative(),
  unpricedSwaps: z.number().int().nonnegative(),
  noBasis: z.number().int().nonnegative(),
  unpricedHoldings: z.number().int().nonnegative(),
  noPriceHistory: z.number().int().nonnegative(),
  feesUnknown: z.boolean(),
  /** Tokens whose daily history was requested, and how many came back usable. */
  tokensRequested: z.number().int().nonnegative(),
  tokensPriced: z.number().int().nonnegative(),
  /** Tokens CoinGecko has no price history for (404, dead or unknown). Older reports omit it. */
  tokensFailed: z.number().int().nonnegative().default(0),
  /**
   * Tokens with at least one day priced from a single pool's daily candles (CoinGecko onchain pool OHLCV), because the
   * token OHLCV endpoint (most liquid pool today) had no candle for days the wallet traded: pre-graduation pump.fun days,
   * or a token with no token-level series. Reports baked before 2026-12-15 omit it.
   */
  tokensPoolFilled: z.number().int().nonnegative().optional(),
  /** The CoinGecko call budget stopped pricing before every token was done. */
  pricingBudgetHit: z.boolean(),
  droppedDust: z.number().int().nonnegative(),
  droppedUntouched: z.number().int().nonnegative(),
  /**
   * The wallet's own successful transactions that invoked Jupiter Perpetuals (transactions, not positions: an open and a
   * close request look alike). Older reports omit it.
   */
  perpsTxCount: z.number().int().nonnegative().optional(),
});
export type ReportCoverage = z.infer<typeof coverageSchema>;

export const reportSchema = z.object({
  address: z.string().min(1),
  year: z.literal(2026),
  generatedAt: z.string(),
  sections: z.array(slideSchema),
  /** Everything the deck needs beyond `sections` (was SlideExtras). Optional so older reports still parse. */
  extras: reportExtrasSchema.optional(),
  /** Dotted punchline metrics as computed at render time (numbers and booleans only). */
  metrics: z.record(z.string(), z.union([z.number(), z.boolean()])).optional(),
  punchlines: z.record(z.string(), z.array(selectedPunchlineSchema)).optional(),
  bestMoment: selectedPunchlineSchema.nullable().optional(),
  coverage: coverageSchema.optional(),
});
export type Report = z.infer<typeof reportSchema>;

// ---- Report job pipeline (plan section 3 stages, 5.7b job state) ----

export type StageName = (typeof STAGE_NAMES)[number];

export interface StageOutput {
  /** Stage result, stored under `outputs[stageName]` for later stages. JSON-serialisable. */
  readonly data?: Readonly<Record<string, unknown>>;
  /** Set by the render stage. Validated against `reportSchema` before it is stored. */
  readonly report?: unknown;
  readonly status?: "ok" | "skipped";
  /** Stay on this stage for the next step (paged work). */
  readonly repeat?: boolean;
  /** Finish the job now (for example "no 2026 activity"); remaining stages are not run. */
  readonly done?: boolean;
  readonly calls?: Partial<Record<Provider, number>>;
  readonly credits?: Partial<Record<Provider, number>>;
}

export interface StageContext {
  readonly jobId: string;
  readonly address: string;
  /** Outputs of the stages that already ran. */
  readonly outputs: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  /** Counts hits and misses into the job diagnostics. */
  readonly cache: Cache;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly diagnostics: DiagnosticsRecorder;
  readonly now: () => number;
}

export interface Stage {
  readonly name: StageName;
  run(ctx: StageContext): Promise<StageOutput>;
}

export type JobStatus = "running" | "done" | "error";

/** Numbers a stage's partial state really carries. Absent until that stage has reported them; never invented. */
export interface ProgressCounts {
  readonly transactions?: number;
  readonly swaps?: number;
  readonly tokens?: number;
  readonly months?: number;
}

export interface JobProgress {
  readonly done: number;
  readonly total: number;
  readonly current: StageName | null;
  /** The stage the counts below belong to (the latest one that reported any), null before the first report. */
  readonly stage: StageName | null;
  readonly counts?: ProgressCounts;
}

export interface JobState {
  readonly jobId: string;
  readonly address: string;
  readonly status: JobStatus;
  /** Index of the next stage to run. */
  readonly nextStage: number;
  readonly progress: JobProgress;
  readonly outputs: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly diagnostics: Diagnostics;
  readonly error?: { readonly code: string; readonly message: string };
  /** True when the job was answered from a cached report and nothing ran. */
  readonly cached?: boolean;
  readonly createdAt: number;
  readonly updatedAt: number;
  /** The hourly start counter this job was charged to (hashed IP and window); server-only, for a refund. */
  readonly startCharge?: string;
}

/** What the API returns: the state without raw stage outputs or the start charge. */
export type PublicJobState = Omit<JobState, "outputs" | "startCharge">;

/**
 * Body of POST /api/report/[id]/step. `retryAfterMs` is set while the job is still running and this step did not
 * move to the next stage: 1500 when another step holds the lease, 250 when the stage asked to repeat.
 */
export type StepResponse = PublicJobState & { readonly retryAfterMs?: number };
