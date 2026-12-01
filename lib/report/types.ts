import { z } from "zod";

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
