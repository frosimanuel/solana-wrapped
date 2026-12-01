import type { Cache } from "./types";

export interface RedisCacheOptions {
  readonly url: string;
  readonly token: string;
}

// TODO: Upstash REST adapter via @upstash/redis (plan 5.3); not installed yet. The branch in index.ts exists so the wiring is real.
export function createRedisCache(options: RedisCacheOptions): Cache {
  void options;
  throw new Error("Redis cache adapter not implemented yet");
}
