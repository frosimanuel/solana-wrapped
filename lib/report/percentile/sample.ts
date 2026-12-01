import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { MIN_SAMPLE_SIZE } from "./constants";
import { describePercentile, percentileOf } from "./rank";

export const SAMPLE_METRIC_KEYS = ["trades", "distinctTokens", "volumeUsd", "deadTokenPct"] as const;
export type SampleMetricKey = (typeof SAMPLE_METRIC_KEYS)[number];

export const DEFAULT_SAMPLE_PATH = "data/percentile-sample.json";
export const PLACEHOLDER_METHOD = "placeholder";

function isAscending(values: readonly number[]): boolean {
  for (let i = 1; i < values.length; i += 1) {
    if (values[i]! < values[i - 1]!) return false;
  }
  return true;
}

const sortedArray = z
  .array(z.number().finite().nonnegative())
  .refine(isAscending, { message: "array must be sorted ascending" });

const poolSchema = z.object({
  address: z.string(),
  source: z.enum(["top", "mid", "trending", "new"]),
  pagesFetched: z.number().int().nonnegative(),
});

export const sampleSchema = z
  .object({
    collectedAt: z.string(),
    method: z.string().min(1),
    sampleSize: z.number().int().nonnegative(),
    metrics: z.object({
      trades: sortedArray,
      distinctTokens: sortedArray,
      volumeUsd: sortedArray,
      // null when the token-call budget was exceeded: that metric line is hidden, never approximated.
      deadTokenPct: sortedArray.nullable(),
    }),
    sampleSetSha256: z.string().regex(/^[0-9a-f]{64}$/),
    version: z.literal(1).optional(),
    asOf: z.string().optional(),
    window: z.object({ from: z.string(), to: z.string() }).optional(),
    scriptGitSha: z.string().optional(),
    pools: z.array(poolSchema).optional(),
    counts: z.record(z.string(), z.unknown()).optional(),
    caveats: z.array(z.string()).optional(),
  })
  .refine((s) => s.metrics.trades.length === s.sampleSize, { message: "sampleSize must equal metrics.trades length" });

export type PercentileSample = z.infer<typeof sampleSchema>;

export type ParseSampleResult =
  | { readonly ok: true; readonly sample: PercentileSample }
  | { readonly ok: false; readonly reason: string };

export function parseSample(json: unknown): ParseSampleResult {
  const parsed = sampleSchema.safeParse(json);
  if (parsed.success) return { ok: true, sample: parsed.data };
  const first = parsed.error.issues[0];
  return { ok: false, reason: `${first!.path.join(".") || "sample"}: ${first!.message}` };
}

export type LoadSampleResult =
  | { readonly available: true; readonly sample: PercentileSample }
  | { readonly available: false; readonly reason: string };

/** Never throws and never invents a default: a missing or invalid file means "sample not available". */
export function loadSample(filePath: string = DEFAULT_SAMPLE_PATH): LoadSampleResult {
  let text: string;
  try {
    text = readFileSync(path.resolve(process.cwd(), filePath), "utf8");
  } catch {
    return { available: false, reason: "sample file not found" };
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { available: false, reason: "sample file is not valid JSON" };
  }
  const parsed = parseSample(json);
  if (!parsed.ok) return { available: false, reason: parsed.reason };
  return { available: true, sample: parsed.sample };
}

export type RankResult =
  | { readonly shown: false; readonly reason: string }
  | {
      readonly shown: true;
      readonly pct: number;
      readonly moreThan: number;
      readonly n: number;
      readonly wording: string;
      /** True when the sample is the committed placeholder: the UI must say so. */
      readonly placeholder: boolean;
      readonly method: string;
      readonly collectedAt: string;
    };

/** Rank a user value against one metric of the sample. Hidden for a null metric or fewer than 100 wallets (placeholder excepted). */
export function rankAgainstSample(sample: PercentileSample, metric: SampleMetricKey, value: number): RankResult {
  const values = sample.metrics[metric];
  if (values === null) return { shown: false, reason: "metric not collected" };
  const placeholder = sample.method === PLACEHOLDER_METHOD;
  const tooSmall = values.length < MIN_SAMPLE_SIZE && !placeholder;
  if (tooSmall) return { shown: false, reason: "sample too small" };
  const result = percentileOf(values, value);
  if (result === null) return { shown: false, reason: "sample is empty" };
  return {
    shown: true,
    pct: result.pct,
    moreThan: Math.floor(result.pct),
    n: result.n,
    wording: describePercentile(result),
    placeholder,
    method: sample.method,
    collectedAt: sample.collectedAt,
  };
}
