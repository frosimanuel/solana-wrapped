import "server-only";
import type { Address } from "@solana/kit";
import type { Cache } from "@/lib/cache/types";
import { lookupPrimaryName, resolveSnsLabel, type SnsResolution, type SnsRpc } from "./sns";

/**
 * Cached SNS reads for the routes. Names change hands rarely, and the cache keeps a judge's repeated lookups (and the
 * deck's primary-name read on every visit) off the RPC. A cache outage never fails a lookup: it just goes to the chain.
 */

export const RESOLVE_FOUND_TTL_SECONDS = 60 * 60;
export const RESOLVE_MISS_TTL_SECONDS = 10 * 60;
export const PRIMARY_TTL_SECONDS = 6 * 60 * 60;
/** The deck asks with ~1.5 s to spare; the server gives the chain a little less so its answer still arrives. */
export const PRIMARY_TIMEOUT_MS = 1200;
export const RESOLVE_TIMEOUT_MS = 4000;
/** Name reads per IP per hour (resolve and primary share it). Hits are cached; this bounds what a bad client costs the RPC. */
export const SNS_LIMIT_PER_HOUR = 240;

export function resolveCacheKey(label: string): string {
  return `sns:resolve:v1:${label}`;
}

export function primaryCacheKey(address: string): string {
  return `sns:primary:v1:${address}`;
}

async function cacheGet<T>(cache: Cache, key: string): Promise<T | null> {
  try {
    return await cache.get<T>(key);
  } catch {
    return null;
  }
}

async function cacheSet<T>(cache: Cache, key: string, value: T, ttlSeconds: number): Promise<void> {
  try {
    await cache.set(key, value, ttlSeconds);
  } catch {
    // A failed write only costs the next caller one more read.
  }
}

export interface SnsServiceDeps {
  readonly cache: Cache;
  readonly rpc: SnsRpc;
}

export async function resolveNameCached(deps: SnsServiceDeps, label: string): Promise<SnsResolution> {
  const key = resolveCacheKey(label);
  const cached = await cacheGet<SnsResolution>(deps.cache, key);
  if (cached !== null) return cached;
  const result = await resolveSnsLabel(deps.rpc, label);
  const ttl = result.kind === "found" ? RESOLVE_FOUND_TTL_SECONDS : RESOLVE_MISS_TTL_SECONDS;
  await cacheSet(deps.cache, key, result, ttl);
  return result;
}

interface PrimaryEntry {
  readonly name: string | null;
}

/** The wallet's primary name or null. Errors are not cached, so a slow RPC moment does not hide a name for hours. */
export async function primaryNameCached(deps: SnsServiceDeps, address: Address): Promise<string | null> {
  const key = primaryCacheKey(address);
  const cached = await cacheGet<PrimaryEntry>(deps.cache, key);
  if (cached !== null) return cached.name;
  const name = await lookupPrimaryName(deps.rpc, address);
  await cacheSet<PrimaryEntry>(deps.cache, key, { name }, PRIMARY_TTL_SECONDS);
  return name;
}
