import "server-only";
import { CacheUnavailableError, CacheValueTooLargeError } from "./errors";
import { createFileCache } from "./file";
import { createMemoryCache } from "./memory";
import { createRedisCache, type RedisCache, type RedisCacheOptions } from "./redis";
import type { Cache } from "./types";

export type CacheKind = "redis" | "file" | "memory";
export type CacheMode = CacheKind;
export type CacheEnv = Readonly<Record<string, string | undefined>>;

function isSet(value: string | undefined): value is string {
  return value !== undefined && value !== "";
}

/** The Upstash integration sets one of two name pairs; KV_* wins when both exist. */
export function readRedisConfig(env: CacheEnv): RedisCacheOptions | null {
  const kvUrl = env.KV_REST_API_URL;
  const kvToken = env.KV_REST_API_TOKEN;
  if (isSet(kvUrl) && isSet(kvToken)) return { url: kvUrl, token: kvToken };
  const upUrl = env.UPSTASH_REDIS_REST_URL;
  const upToken = env.UPSTASH_REDIS_REST_TOKEN;
  if (isSet(upUrl) && isSet(upToken)) return { url: upUrl, token: upToken };
  return null;
}

/** Redis if configured; memory under test and on Vercel (read-only filesystem, never file); file otherwise. */
export function selectCacheKind(env: CacheEnv, isTest: boolean, isVercel = false): CacheKind {
  if (readRedisConfig(env) !== null) return "redis";
  if (isTest) return "memory";
  if (isVercel) return "memory";
  return "file";
}

export function isVercelEnv(env: CacheEnv): boolean {
  return isSet(env.VERCEL);
}

let singleton: Cache | undefined;
let singletonMode: CacheMode | undefined;
let redisSingleton: RedisCache | undefined;

function currentKind(): CacheKind {
  const env = process.env;
  return selectCacheKind(env, env.NODE_ENV === "test", isVercelEnv(env));
}

/** Lets the UI say "sharing is off" in memory mode on Vercel. */
export function getCacheMode(): CacheMode {
  return singletonMode ?? currentKind();
}

export function getCache(): Cache {
  if (singleton !== undefined) return singleton;
  const kind = currentKind();
  const redis = readRedisConfig(process.env);
  if (kind === "redis" && redis !== null) {
    redisSingleton = createRedisCache(redis);
    singleton = redisSingleton;
  } else if (kind === "file") {
    singleton = createFileCache();
  } else {
    singleton = createMemoryCache();
  }
  singletonMode = kind;
  return singleton;
}

/**
 * Fail fast with CACHE_UNAVAILABLE when Redis is configured but not answering.
 * Memory and file adapters are always ready.
 */
export async function ensureCacheReady(): Promise<void> {
  getCache();
  if (redisSingleton === undefined) return;
  await redisSingleton.ping();
}

/** Test seam: install a cache and mode. */
export function setCacheForTesting(cache: Cache, mode: CacheMode): void {
  singleton = cache;
  singletonMode = mode;
  redisSingleton = undefined;
}

export function resetCacheForTesting(): void {
  singleton = undefined;
  singletonMode = undefined;
  redisSingleton = undefined;
}

export { CacheUnavailableError, CacheValueTooLargeError };
export type { Cache } from "./types";
