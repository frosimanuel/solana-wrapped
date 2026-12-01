import { createFileCache } from "./file";
import { createMemoryCache } from "./memory";
import { createRedisCache, type RedisCacheOptions } from "./redis";
import type { Cache } from "./types";

export type CacheKind = "redis" | "file" | "memory";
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

export function selectCacheKind(env: CacheEnv, isTest: boolean): CacheKind {
  if (readRedisConfig(env) !== null) return "redis";
  if (isTest) return "memory";
  return "file";
}

let singleton: Cache | undefined;

export function getCache(): Cache {
  if (singleton !== undefined) return singleton;
  const env = process.env;
  const kind = selectCacheKind(env, env.NODE_ENV === "test");
  const redis = readRedisConfig(env);
  if (kind === "redis" && redis !== null) {
    singleton = createRedisCache(redis);
  } else if (kind === "file") {
    singleton = createFileCache();
  } else {
    singleton = createMemoryCache();
  }
  return singleton;
}

export type { Cache } from "./types";
