import type { Cache } from "@/lib/cache/types";
import type { BudgetStats } from "@/lib/clients/fetch-with-budget";

export type Provider = "coingecko" | "helius";
export type StageStatus = "ok" | "skipped" | "error";

export interface StageRecord {
  readonly name: string;
  readonly ms: number;
  readonly status: StageStatus;
  readonly error?: { readonly code: string; readonly message: string };
}

/** stage -> "<provider>:<endpoint family>" -> HTTP attempts. */
export type CallsByStage = Readonly<Record<string, Readonly<Record<string, number>>>>;

export interface Diagnostics {
  readonly calls: Readonly<Record<Provider, number>>;
  readonly credits: Readonly<Record<Provider, number>>;
  readonly cacheHits: number;
  readonly cacheMisses: number;
  readonly stages: readonly StageRecord[];
  readonly byStage: CallsByStage;
}

export interface DiagnosticsRecorder {
  addCalls(provider: Provider, n: number): void;
  addCredits(provider: Provider, n: number): void;
  /** Delta of the counters fetch-with-budget already keeps. Unknown providers are ignored. */
  addCallsFromStats(before: BudgetStats, after: BudgetStats): void;
  recordStage(record: StageRecord): void;
  /** Wraps a cache so reads count as hits or misses. */
  instrumentCache(cache: Cache): Cache;
  snapshot(): Diagnostics;
}

export function emptyDiagnostics(): Diagnostics {
  return {
    calls: { coingecko: 0, helius: 0 },
    credits: { coingecko: 0, helius: 0 },
    cacheHits: 0,
    cacheMisses: 0,
    stages: [],
    byStage: {},
  };
}

function isProvider(name: string): name is Provider {
  return name === "coingecko" || name === "helius";
}

export function createDiagnostics(initial: Diagnostics = emptyDiagnostics()): DiagnosticsRecorder {
  const calls = { ...initial.calls };
  const credits = { ...initial.credits };
  let cacheHits = initial.cacheHits;
  let cacheMisses = initial.cacheMisses;
  const stages: StageRecord[] = [...initial.stages];
  const byStage: Record<string, Record<string, number>> = {};
  for (const [stage, families] of Object.entries(initial.byStage ?? {})) byStage[stage] = { ...families };

  return {
    addCalls(provider, n): void {
      calls[provider] += n;
    },
    addCredits(provider, n): void {
      credits[provider] += n;
    },
    addCallsFromStats(before, after): void {
      if (!isProvider(after.provider)) return;
      calls[after.provider] += Math.max(0, after.calls - before.calls);
      for (const [stage, families] of Object.entries(after.byStage ?? {})) {
        for (const [family, count] of Object.entries(families)) {
          const delta = count - (before.byStage?.[stage]?.[family] ?? 0);
          if (delta <= 0) continue;
          const bucket = (byStage[stage] ??= {});
          const key = `${after.provider}:${family}`;
          bucket[key] = (bucket[key] ?? 0) + delta;
        }
      }
    },
    recordStage(record): void {
      stages.push(record);
    },
    instrumentCache(cache): Cache {
      return {
        async get<T>(key: string): Promise<T | null> {
          const value = await cache.get<T>(key);
          if (value === null) cacheMisses += 1;
          else cacheHits += 1;
          return value;
        },
        set: (key, value, ttl) => cache.set(key, value, ttl),
        delete: (key) => cache.delete(key),
        setIfAbsent: (key, value, ttl) => cache.setIfAbsent(key, value, ttl),
        increment: (key, ttl, amount) => cache.increment(key, ttl, amount),
      };
    },
    snapshot(): Diagnostics {
      return {
        calls: { ...calls },
        credits: { ...credits },
        cacheHits,
        cacheMisses,
        stages: stages.map((s) => ({ ...s })),
        byStage: Object.fromEntries(Object.entries(byStage).map(([k, v]) => [k, { ...v }])),
      };
    },
  };
}

/** First 4 and last 4 characters only, so logs never hold a full wallet address. */
export function shortAddress(address: string): string {
  if (address.length <= 8) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export interface JobLogInput {
  readonly jobId: string;
  readonly address: string;
  readonly status: "done" | "error";
  readonly diagnostics: Diagnostics;
}

/** One structured line per finished job. Holds no keys, URLs or full addresses. */
export function logJobFinished(input: JobLogInput): void {
  console.info(
    JSON.stringify({
      event: "report_job_finished",
      jobId: input.jobId,
      address: shortAddress(input.address),
      status: input.status,
      diagnostics: input.diagnostics,
    }),
  );
}
