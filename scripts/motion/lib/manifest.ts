import { z } from "zod";
import { PRICES } from "./cost";

const BANNED_TERMS = /\b(spotify|pixar|disney|apple|nike|ghibli|google|gemini|veo)\b/i;

const ledgerEntrySchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum(["still", "clip"]),
    model: z.string().min(1),
    promptId: z.string().min(1),
    seed: z.number().int().nullable(),
    outputs: z.array(z.string().min(1)),
    estimatedCostUsd: z.number().nonnegative(),
    createdAt: z.string().min(1),
    status: z.enum(["ok", "failed", "rejected"]).default("ok"),
    note: z.string().optional(),
  })
  .refine((e) => e.status !== "ok" || e.outputs.length > 0, { message: "an ok entry needs at least one output", path: ["outputs"] });

const greenCheckSchema = z.object({
  ok: z.boolean(),
  framesChecked: z.number().int().nonnegative(),
  worstFraction: z.number().nonnegative(),
});

const assetSchema = z.object({
  id: z.string().min(1),
  promptId: z.string().min(1),
  mp4: z.string().min(1),
  webm: z.string().min(1),
  poster: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  seconds: z.number().positive(),
  bytes: z.object({ mp4: z.number().int().positive(), webm: z.number().int().positive(), poster: z.number().int().positive() }),
  greenCheck: greenCheckSchema,
  /** Set by the Codex frame path (scripts/art/frames); the Google clips leave them out. */
  generator: z.string().min(1).optional(),
  promptHash: z.string().min(1).optional(),
  delivery: z.literal("clip").optional(),
});

export const manifestSchema = z.object({
  version: z.literal(1),
  models: z.object({ image: z.string(), video: z.string() }),
  prices: z.object({ source: z.string(), checkedAt: z.string(), notes: z.string() }),
  spendCapUsd: z.number().positive(),
  ledger: z.array(ledgerEntrySchema),
  assets: z.array(assetSchema),
});

export type Manifest = z.infer<typeof manifestSchema>;
export type LedgerEntry = z.input<typeof ledgerEntrySchema>;

export function emptyManifest(args: { readonly spendCapUsd: number }): Manifest {
  return {
    version: 1,
    models: { image: "gemini-3.1-flash-image", video: PRICES.video.model },
    prices: {
      source: PRICES.source,
      checkedAt: PRICES.checkedAt,
      notes:
        "Image: 0.067 USD per 1K image (gemini-3.1-flash-image). Video: 12 USD per 1M output tokens, 5792 tokens per second at 720p, about 0.07 USD per second. Estimates only; the dashboard is the bill.",
    },
    spendCapUsd: args.spendCapUsd,
    ledger: [],
    assets: [],
  };
}

export function totalSpentUsd(m: Manifest): number {
  return m.ledger.reduce((sum, e) => sum + e.estimatedCostUsd, 0);
}

export function appendLedger(m: Manifest, entry: LedgerEntry): Manifest {
  const parsed = ledgerEntrySchema.parse(entry);
  if (m.ledger.some((e) => e.id === parsed.id)) throw new Error(`duplicate ledger id: ${parsed.id}`);
  if (totalSpentUsd(m) + parsed.estimatedCostUsd > m.spendCapUsd + 1e-9) {
    throw new Error(`ledger entry ${parsed.id} would cross the spend cap of ${m.spendCapUsd} USD`);
  }
  return { ...m, ledger: [...m.ledger, parsed] };
}

const textField = z.string().min(1).refine((t) => !BANNED_TERMS.test(t), { message: "prompt names a brand, artist, product or service" });

const baseFields = {
  id: z.string().min(1),
  description: z.string().min(1),
  text: textField,
  aspectRatio: z.enum(["9:16", "16:9", "1:1"]),
};

export const promptSchema = z.discriminatedUnion("kind", [
  z.object({
    ...baseFields,
    kind: z.literal("still"),
    /** Ids of other stills used as reference images (first frame for the matching last frame). */
    references: z.array(z.string()).default([]),
    seed: z.number().int().optional(),
    variants: z.number().int().min(1).max(4).default(1),
  }),
  z
    .object({
      ...baseFields,
      kind: z.literal("clip"),
      firstFrame: z.string().min(1),
      lastFrame: z.string().min(1).optional(),
      seconds: z.number().int().min(3).max(15),
      resolution: z.enum(["360p", "720p", "1080p"]),
    })
    .refine((c) => c.lastFrame === undefined || c.seconds <= 10, {
      message: "first and last frame clips support 3 to 10 s",
      path: ["seconds"],
    }),
]);

export type Prompt = z.infer<typeof promptSchema>;
