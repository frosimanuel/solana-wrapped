import sampleJson from "@/data/percentile-sample.json";
import { MIN_SAMPLE_SIZE } from "./constants";

/** What the deck may say about the committed sample. Client-safe: no filesystem access, just the committed JSON. */
export interface SampleProvenance {
  readonly n: number;
  readonly method: string;
  /** ISO date or timestamp the sample was collected. */
  readonly collectedAt: string;
  readonly sampleSetSha256: string;
  readonly caveats: readonly string[];
}

const PLACEHOLDER = "placeholder";

/** True when a sample may be shown to a user as a real ranking: not a placeholder and at least MIN_SAMPLE_SIZE wallets. */
export function isRealSample(method: string, n: number): boolean {
  const isPlaceholder = method === PLACEHOLDER;
  return !isPlaceholder && n >= MIN_SAMPLE_SIZE;
}

/** Provenance of the committed sample, or null when it is a placeholder or too small. */
export function realSampleProvenance(): SampleProvenance | null {
  const { method, sampleSize, collectedAt, sampleSetSha256, caveats } = sampleJson;
  if (!isRealSample(method, sampleSize)) return null;
  return { n: sampleSize, method, collectedAt, sampleSetSha256, caveats: caveats ?? [] };
}

/**
 * Caveats to show next to a rank. Only returned when the report was ranked against this very sample
 * (same method and size), so a baked report from an older sample never shows the wrong notes.
 */
export function caveatsFor(method: string, n: number): readonly string[] {
  const sample = realSampleProvenance();
  if (sample === null) return [];
  const sameSample = sample.method === method && sample.n === n;
  return sameSample ? sample.caveats : [];
}
