import "server-only";
import type { Cache, CacheEnvelope, Clock } from "./types";

export interface MemoryCacheOptions {
  readonly now?: Clock;
}

export function createMemoryCache(options: MemoryCacheOptions = {}): Cache {
  const now = options.now ?? Date.now;
  const store = new Map<string, CacheEnvelope<unknown>>();

  function live(key: string): CacheEnvelope<unknown> | undefined {
    const entry = store.get(key);
    if (entry === undefined) return undefined;
    const isExpired = entry.expiresAt !== null && entry.expiresAt <= now();
    if (isExpired) {
      store.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    async get<T>(key: string): Promise<T | null> {
      const entry = live(key);
      return entry === undefined ? null : (entry.value as T);
    },
    async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
      const expiresAt = ttlSeconds === undefined ? null : now() + ttlSeconds * 1000;
      store.set(key, { value, expiresAt });
    },
    async delete(key: string): Promise<void> {
      store.delete(key);
    },
    // No await between the check and the write, so these are atomic within one process.
    async setIfAbsent<T>(key: string, value: T, ttlSeconds: number): Promise<boolean> {
      if (live(key) !== undefined) return false;
      store.set(key, { value, expiresAt: now() + ttlSeconds * 1000 });
      return true;
    },
    async increment(key: string, ttlSeconds: number, amount = 1): Promise<number> {
      const entry = live(key);
      if (entry === undefined) {
        store.set(key, { value: amount, expiresAt: now() + ttlSeconds * 1000 });
        return amount;
      }
      const next = Number(entry.value) + amount;
      store.set(key, { value: next, expiresAt: entry.expiresAt });
      return next;
    },
  };
}
