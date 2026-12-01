export interface Cache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
  /** Atomic claim: SET NX EX. Resolves true when this call created the key. */
  setIfAbsent<T>(key: string, value: T, ttlSeconds: number): Promise<boolean>;
  /**
   * Atomic counter. The expiry is set when the call creates the key and is not extended afterwards.
   * `amount` defaults to 1.
   */
  increment(key: string, ttlSeconds: number, amount?: number): Promise<number>;
}

export interface CacheEnvelope<T> {
  readonly value: T;
  /** Epoch ms after which the entry is dead; null means never. */
  readonly expiresAt: number | null;
}

export type Clock = () => number;
