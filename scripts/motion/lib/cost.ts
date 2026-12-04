/**
 * Cost estimator for the asset pipeline. Prices are copied from the official Gemini API pricing page
 * (https://aistudio.google.com/docs/pricing, read 2026-12-04) and written into the manifest with every run.
 */
export const PRICES = {
  source: "https://aistudio.google.com/docs/pricing",
  checkedAt: "2026-12-04",
  /** Standard paid tier, USD per generated image. */
  imageUsd: {
    "gemini-3.1-flash-image": { "0.5K": 0.045, "1K": 0.067, "2K": 0.101, "4K": 0.151 },
    "gemini-3-pro-image": { "1K": 0.134, "2K": 0.134, "4K": 0.24 },
    "gemini-2.5-flash-image": { "1K": 0.039 },
  } as Readonly<Record<string, Readonly<Record<string, number>>>>,
  video: {
    model: "gemini-omni-1.2-flash",
    outputUsdPerMillionTokens: 12,
    inputUsdPerMillionTokens: 1.5,
    tokensPerSecond: { "360p": 1931, "720p": 5792, "1080p": 8688 } as Readonly<Record<string, number>>,
    /** Allowance per input image (tokens) and for the text output that the page prices at 9 USD per 1M. */
    inputTokensPerImage: 1500,
    textOverheadUsd: 0.01,
  },
} as const;

export interface StillSpec {
  readonly model: string;
  readonly size: string;
  readonly count: number;
}
export interface ClipSpec {
  readonly resolution: string;
  readonly seconds: number;
  readonly inputImages: number;
}

export function estimateStill(spec: StillSpec): number {
  const bySize = PRICES.imageUsd[spec.model];
  if (bySize === undefined) throw new Error(`unknown image model: ${spec.model}`);
  const unit = bySize[spec.size];
  if (unit === undefined) throw new Error(`unknown image size for ${spec.model}: ${spec.size}`);
  return unit * spec.count;
}

export function estimateClip(spec: ClipSpec): number {
  if (!Number.isInteger(spec.seconds)) throw new Error("clip duration must be a whole number of seconds");
  if (spec.seconds < 3 || spec.seconds > 15) throw new Error("clip duration must be 3 to 15 s");
  if (spec.inputImages >= 2 && spec.seconds > 10) throw new Error("first and last frame clips support 3 to 10 s");
  const tps = PRICES.video.tokensPerSecond[spec.resolution];
  if (tps === undefined) throw new Error(`unknown resolution: ${spec.resolution}`);
  const out = (tps * spec.seconds * PRICES.video.outputUsdPerMillionTokens) / 1_000_000;
  const input = (spec.inputImages * PRICES.video.inputTokensPerImage * PRICES.video.inputUsdPerMillionTokens) / 1_000_000;
  return out + input + PRICES.video.textOverheadUsd;
}

export function estimateBatch(batch: { readonly stills?: readonly StillSpec[]; readonly clips?: readonly ClipSpec[] }): number {
  const stills = (batch.stills ?? []).reduce((sum, s) => sum + estimateStill(s), 0);
  const clips = (batch.clips ?? []).reduce((sum, c) => sum + estimateClip(c), 0);
  return stills + clips;
}

export function wouldExceedCap(args: { readonly spentUsd: number; readonly batchUsd: number; readonly capUsd: number }): boolean {
  return args.spentUsd + args.batchUsd > args.capUsd + 1e-9;
}
