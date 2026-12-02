// Budgeted, rate-limited, retrying fetch. One instance per provider.
// Deliberately never logs, stores or throws URLs or headers: a key may be in either.

export class BudgetExceededError extends Error {
  readonly provider: string;
  constructor(provider: string, maxCalls: number) {
    super(`Call budget exceeded for ${provider} (max ${maxCalls})`);
    this.name = "BudgetExceededError";
    this.provider = provider;
  }
}

export type FetchImpl = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface BudgetedFetchOptions {
  readonly provider: string;
  readonly maxCalls: number;
  readonly requestsPerSecond: number;
  readonly fetchImpl?: FetchImpl;
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
  /** Names the endpoint family of a request. Must never return the query string or a key. */
  readonly familyOf?: (url: string, init?: RequestInit) => string;
}

/** stage label -> endpoint family -> HTTP attempts (retries included). */
export type CallsByStage = Readonly<Record<string, Readonly<Record<string, number>>>>;

export interface BudgetStats {
  readonly provider: string;
  readonly calls: number;
  readonly retries: number;
  readonly maxCalls: number;
  readonly byStage?: CallsByStage;
}

export interface BudgetedFetch {
  readonly fetch: FetchImpl;
  /** Labels every following call with a pipeline stage. */
  setStage(stage: string): void;
  stats(): BudgetStats;
}

const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 500;

function isRetryable(status: number): boolean {
  return status === 429 || status >= 500;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createBudgetedFetch(options: BudgetedFetchOptions): BudgetedFetch {
  const fetchImpl: FetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? defaultSleep;
  const capacity = Math.max(1, options.requestsPerSecond);

  const familyOf = options.familyOf ?? (() => "other");
  const byStage: Record<string, Record<string, number>> = {};
  let stage = "unstaged";
  let calls = 0;
  let retries = 0;
  let tokens = capacity;
  let lastRefill = now();

  function refill(): void {
    const t = now();
    const elapsedSeconds = (t - lastRefill) / 1000;
    tokens = Math.min(capacity, tokens + elapsedSeconds * options.requestsPerSecond);
    lastRefill = t;
  }

  async function takeToken(): Promise<void> {
    refill();
    if (tokens < 1) {
      const waitMs = Math.ceil(((1 - tokens) / options.requestsPerSecond) * 1000);
      await sleep(waitMs);
      refill();
    }
    tokens -= 1;
  }

  async function attempt(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    if (calls >= options.maxCalls) {
      throw new BudgetExceededError(options.provider, options.maxCalls);
    }
    await takeToken();
    calls += 1;
    const family = typeof input === "string" ? familyOf(input, init) : "other";
    const bucket = (byStage[stage] ??= {});
    bucket[family] = (bucket[family] ?? 0) + 1;
    return fetchImpl(input, init);
  }

  async function budgetedFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    let response = await attempt(input, init);
    for (let n = 0; n < MAX_RETRIES && isRetryable(response.status); n += 1) {
      await sleep(BASE_BACKOFF_MS * 2 ** n);
      retries += 1;
      response = await attempt(input, init);
    }
    return response;
  }

  return {
    fetch: budgetedFetch,
    setStage(next: string): void {
      stage = next;
    },
    stats(): BudgetStats {
      const copy: Record<string, Record<string, number>> = {};
      for (const [name, families] of Object.entries(byStage)) copy[name] = { ...families };
      return { provider: options.provider, calls, retries, maxCalls: options.maxCalls, byStage: copy };
    },
  };
}
