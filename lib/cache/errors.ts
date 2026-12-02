import "server-only";
export const CACHE_UNAVAILABLE_MESSAGE = "The service is busy right now. Please try again in a minute.";

/** Thrown by a shared-cache adapter when the backend cannot be reached. Never carries URLs or tokens. */
export class CacheUnavailableError extends Error {
  readonly code = "CACHE_UNAVAILABLE" as const;
  constructor() {
    super(CACHE_UNAVAILABLE_MESSAGE);
    this.name = "CacheUnavailableError";
  }
}
