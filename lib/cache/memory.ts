import type { Cache, CacheEnvelope, Clock } from "./types";

export interface MemoryCacheOptions {
  readonly now?: Clock;
}

export function createMemoryCache(options: MemoryCacheOptions = {}): Cache {
  const now = options.now ?? Date.now;
  const store = new Map<string, CacheEnvelope<unknown>>();

  return {
    async get<T>(key: string): Promise<T | null> {
      const entry = store.get(key);
      if (entry === undefined) return null;
      const isExpired = entry.expiresAt !== null && entry.expiresAt <= now();
      if (isExpired) {
        store.delete(key);
        return null;
      }
      return entry.value as T;
    },
    async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
      const expiresAt = ttlSeconds === undefined ? null : now() + ttlSeconds * 1000;
      store.set(key, { value, expiresAt });
    },
    async delete(key: string): Promise<void> {
      store.delete(key);
    },
  };
}
