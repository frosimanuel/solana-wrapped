import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CacheUnavailableError,
  ensureCacheReady,
  getCacheMode,
  resetCacheForTesting,
  selectCacheKind,
  setCacheForTesting,
} from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";

const redisEnv = { KV_REST_API_URL: "https://r.example", KV_REST_API_TOKEN: "t" };

describe("adapter selection matrix", () => {
  it("test env uses memory", () => {
    expect(selectCacheKind({}, true, false)).toBe("memory");
  });
  it("Vercel without Redis uses memory, never file", () => {
    expect(selectCacheKind({}, false, true)).toBe("memory");
  });
  it("Redis wins, on Vercel or locally", () => {
    expect(selectCacheKind(redisEnv, false, true)).toBe("redis");
    expect(selectCacheKind(redisEnv, false, false)).toBe("redis");
  });
  it("local dev without Redis uses file", () => {
    expect(selectCacheKind({}, false, false)).toBe("file");
  });
});

describe("getCacheMode", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetCacheForTesting();
  });
  it("is memory under vitest", () => {
    expect(getCacheMode()).toBe("memory");
  });
  it("is memory on Vercel without Redis", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL", "1");
    expect(getCacheMode()).toBe("memory");
  });
  it("is file locally in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL", "");
    expect(getCacheMode()).toBe("file");
  });
  it("is redis when configured", () => {
    vi.stubEnv("KV_REST_API_URL", "https://r.example");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    expect(getCacheMode()).toBe("redis");
  });
});

describe("ensureCacheReady", () => {
  beforeEach(() => resetCacheForTesting());
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetCacheForTesting();
  });

  it("is a no-op for memory", async () => {
    setCacheForTesting(createMemoryCache(), "memory");
    await expect(ensureCacheReady()).resolves.toBeUndefined();
  });

  it("throws CACHE_UNAVAILABLE with a plain message when the Redis ping fails", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://r.example");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
    const err = await ensureCacheReady().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CacheUnavailableError);
    expect((err as CacheUnavailableError).code).toBe("CACHE_UNAVAILABLE");
    expect((err as Error).message).toMatch(/busy/i);
  });

  it("passes when the Redis ping answers", async () => {
    vi.stubEnv("KV_REST_API_URL", "https://r.example");
    vi.stubEnv("KV_REST_API_TOKEN", "t");
    vi.stubGlobal("fetch", async () => Response.json({ result: "PONG" }));
    await expect(ensureCacheReady()).resolves.toBeUndefined();
  });
});
