import "server-only";
export const CACHE_UNAVAILABLE_MESSAGE = "The service is busy right now. Please try again in a minute.";

/**
 * Largest command body the Redis adapter sends. Upstash documents a 10 MB max request size
 * (docs/research/hosting-limits-2026-12-01.md); 8 MiB leaves room for the key and the JSON envelope.
 */
export const MAX_CACHE_REQUEST_BYTES = 8 * 1024 * 1024;

/** Thrown by a shared-cache adapter when the backend cannot be reached. Never carries URLs or tokens. */
export class CacheUnavailableError extends Error {
  readonly code = "CACHE_UNAVAILABLE" as const;
  constructor() {
    super(CACHE_UNAVAILABLE_MESSAGE);
    this.name = "CacheUnavailableError";
  }
}

/**
 * A value too big for the shared cache. It says something about the data (a wallet with too much activity), not about
 * traffic, so it is never reported as "busy". Never carries the value, the key, URLs or tokens.
 */
export class CacheValueTooLargeError extends Error {
  readonly code = "CACHE_VALUE_TOO_LARGE" as const;
  readonly bytes: number;
  constructor(bytes: number) {
    super("The value is too large for the cache.");
    this.name = "CacheValueTooLargeError";
    this.bytes = bytes;
  }
}
