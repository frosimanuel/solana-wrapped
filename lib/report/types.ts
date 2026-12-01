import { z } from "zod";
import type { Cache } from "@/lib/cache/types";
import type { STAGE_NAMES } from "./constants";
import type { Diagnostics, DiagnosticsRecorder, Provider } from "./diagnostics";

// Skeleton: fields grow as the metric lanes land. Every slide carries provenance (data-provenance rule).
export const provenanceSchema = z.object({
  source: z.enum(["coingecko", "helius"]),
  endpoint: z.string().min(1),
  method: z.string().optional(),
  window: z.string().optional(),
});
export type Provenance = z.infer<typeof provenanceSchema>;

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
});

export const slideSchema = z.discriminatedUnion("kind", [
  totalsSlide,
  graveyardSlide,
  counterfactualSlide,
  percentileSlide,
]);
export type Slide = z.infer<typeof slideSchema>;

export const reportSchema = z.object({
  address: z.string().min(1),
  year: z.literal(2026),
  generatedAt: z.string(),
  sections: z.array(slideSchema),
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

export interface JobState {
  readonly jobId: string;
  readonly address: string;
  readonly status: JobStatus;
  /** Index of the next stage to run. */
  readonly nextStage: number;
  readonly progress: { readonly done: number; readonly total: number; readonly current: StageName | null };
  readonly outputs: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly diagnostics: Diagnostics;
  readonly error?: { readonly code: string; readonly message: string };
  /** True when the job was answered from a cached report and nothing ran. */
  readonly cached?: boolean;
  readonly createdAt: number;
  readonly updatedAt: number;
}

/** What the API returns: the state without raw stage outputs. */
export type PublicJobState = Omit<JobState, "outputs">;
