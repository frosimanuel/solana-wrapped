import "server-only";
import { createHash } from "node:crypto";
import { RATE_WINDOW_SECONDS } from "@/lib/report/constants";
import type { Cache } from "@/lib/cache/types";

export type RateKind = "start" | "step" | "share" | "mcp" | "sns";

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
  /** The counter this call charged (hashed IP and window, never the raw IP), so a job can give its start back. */
  readonly key: string;
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isIpv4(value: string): boolean {
  const m = IPV4.exec(value);
  if (m === null) return false;
  return m.slice(1).every((part) => Number(part) <= 255);
}

/** The first four hextets of an IPv6 address (its /64), or null when the text is not IPv6. */
function ipv6Prefix64(raw: string): string | null {
  const value = raw.split("%")[0]?.toLowerCase() ?? "";
  if (!value.includes(":")) return null;
  const mapped = /^(?:::ffff:|0:0:0:0:0:ffff:)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value);
  if (mapped !== null && mapped[1] !== undefined) return `v4:${mapped[1]}`;
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] === "" ? [] : (halves[0] ?? "").split(":");
  const tail = halves.length === 2 && halves[1] !== "" ? (halves[1] ?? "").split(":") : [];
  const hasGap = halves.length === 2;
  const missing = 8 - head.length - tail.length;
  const isShapeOk = hasGap ? missing >= 1 : head.length === 8;
  if (!isShapeOk) return null;
  const groups = [...head, ...Array<string>(hasGap ? missing : 0).fill("0"), ...tail];
  const isHex = groups.every((g) => /^[0-9a-f]{1,4}$/.test(g));
  if (!isHex) return null;
  return groups
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ""))
    .join(":");
}

/**
 * First hop of x-forwarded-for. IPv4 keeps the full address; IPv6 collapses to its /64 so a client that owns a
 * whole /64 cannot mint a fresh bucket per request. Without a usable header every caller shares one bucket.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded === null) return "unknown";
  const first = forwarded.split(",")[0]?.trim();
  if (first === undefined || first === "") return "unknown";
  if (isIpv4(first)) return first;
  const v6 = ipv6Prefix64(first);
  if (v6 === null) return "unknown";
  if (v6.startsWith("v4:")) return v6.slice(3);
  return `${v6}::/64`;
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
  return { allowed: count <= input.limit, count, retryAfterSeconds, key };
}

/**
 * Gives one start back to the window that was charged. Only a start counter, and only while its window is still open
 * (an expired window has nothing to give back, and a decrement would recreate it below zero).
 */
export async function refundStart(cache: Cache, key: string): Promise<void> {
  if (!key.startsWith("rl:start:")) return;
  const current = await cache.get<number>(key);
  const isOpen = typeof current === "number" && current > 0;
  if (!isOpen) return;
  await cache.increment(key, RATE_WINDOW_SECONDS, -1);
}
