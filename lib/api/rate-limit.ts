import { createHash } from "node:crypto";
import { RATE_WINDOW_SECONDS } from "@/lib/report/constants";
import type { Cache } from "@/lib/cache/types";

export type RateKind = "start" | "step";

export interface RateLimitInput {
  readonly cache: Cache;
  readonly kind: RateKind;
  readonly ip: string;
  readonly limit: number;
  readonly now: number;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly count: number;
  readonly retryAfterSeconds: number;
}

/** First hop of x-forwarded-for. Without the header every caller shares one bucket. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded === null) return "unknown";
  const first = forwarded.split(",")[0]?.trim();
  return first === undefined || first === "" ? "unknown" : first;
}

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

/**
 * Per-IP counter per hour window, kept in the shared cache (atomic INCR). The IP is hashed
 * so the cache never holds raw addresses. A fixed window rather than a refilling bucket:
 * the REST cache has no compare-and-set, and a fixed window needs only INCR.
 */
export async function checkRateLimit(input: RateLimitInput): Promise<RateLimitResult> {
  const windowMs = RATE_WINDOW_SECONDS * 1000;
  const windowIndex = Math.floor(input.now / windowMs);
  const key = `rl:${input.kind}:${hashIp(input.ip)}:${windowIndex}`;
  const count = await input.cache.increment(key, RATE_WINDOW_SECONDS);
  const windowEnd = (windowIndex + 1) * windowMs;
  const retryAfterSeconds = Math.max(1, Math.ceil((windowEnd - input.now) / 1000));
  return { allowed: count <= input.limit, count, retryAfterSeconds };
}
