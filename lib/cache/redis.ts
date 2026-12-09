import "server-only";
import { CacheUnavailableError, CacheValueTooLargeError, MAX_CACHE_REQUEST_BYTES } from "./errors";
import type { Cache } from "./types";

const TOO_LARGE_STATUS = 413;
/** Upstash's wording for an oversized command ("ERR max request size exceeded"), whatever the HTTP status. */
const SIZE_REFUSAL = /max request size|too large/i;

export interface RedisCacheOptions {
  readonly url: string;
  readonly token: string;
  /** Injected in tests. Defaults to the global fetch. */
  readonly fetchImpl?: typeof fetch;
}

export interface RedisCache extends Cache {
  ping(): Promise<void>;
}

const INCREMENT_SCRIPT =
  "local v = redis.call('INCRBY', KEYS[1], ARGV[1]) if v == tonumber(ARGV[1]) then redis.call('EXPIRE', KEYS[1], ARGV[2]) end return v";

type Command = readonly (string | number)[];

interface UpstashReply {
  readonly result?: unknown;
  readonly error?: string;
}

/**
 * Upstash REST adapter over plain fetch: POST {url} with a JSON command array and a bearer token.
 * Any transport or Redis error becomes CacheUnavailableError, whose message carries no URL or token. A command over
 * MAX_CACHE_REQUEST_BYTES, or one Upstash refuses for its size, becomes CacheValueTooLargeError instead.
 */
export function createRedisCache(options: RedisCacheOptions): RedisCache {
  const fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));

  async function command(args: Command): Promise<unknown> {
    const body = JSON.stringify(args);
    // Refuse before sending: an oversized body is a data-size problem, and Upstash's answer to one is not a clean reply.
    const bytes = Buffer.byteLength(body);
    if (bytes > MAX_CACHE_REQUEST_BYTES) throw new CacheValueTooLargeError(bytes);
    let response: Response;
    try {
      response = await fetchImpl(options.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${options.token}`, "Content-Type": "application/json" },
        body,
        cache: "no-store",
      });
    } catch {
      throw new CacheUnavailableError();
    }
    if (response.status === TOO_LARGE_STATUS) throw new CacheValueTooLargeError(bytes);
    let reply: UpstashReply | null;
    try {
      reply = (await response.json()) as UpstashReply;
    } catch {
      reply = null;
    }
    const isSizeRefusal = typeof reply?.error === "string" && SIZE_REFUSAL.test(reply.error);
    if (isSizeRefusal) throw new CacheValueTooLargeError(bytes);
    if (!response.ok || reply === null || reply.error !== undefined) throw new CacheUnavailableError();
    return reply.result ?? null;
  }

  return {
    async get<T>(key: string): Promise<T | null> {
      const result = await command(["GET", key]);
      if (typeof result !== "string") return null;
      try {
        return JSON.parse(result) as T;
      } catch {
        return null;
      }
    },
    async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
      const json = JSON.stringify(value);
      if (ttlSeconds === undefined) {
        await command(["SET", key, json]);
        return;
      }
      await command(["SET", key, json, "EX", Math.ceil(ttlSeconds)]);
    },
    async delete(key: string): Promise<void> {
      await command(["DEL", key]);
    },
    async setIfAbsent<T>(key: string, value: T, ttlSeconds: number): Promise<boolean> {
      const result = await command(["SET", key, JSON.stringify(value), "EX", Math.ceil(ttlSeconds), "NX"]);
      return result === "OK";
    },
    async increment(key: string, ttlSeconds: number, amount = 1): Promise<number> {
      // One script, so a function that dies between INCRBY and EXPIRE cannot leave a counter without a TTL.
      const result = await command(["EVAL", INCREMENT_SCRIPT, 1, key, amount, Math.ceil(ttlSeconds)]);
      return Number(result);
    },
    async ping(): Promise<void> {
      await command(["PING"]);
    },
  };
}
