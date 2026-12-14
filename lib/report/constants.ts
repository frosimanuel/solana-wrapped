// One home for every name and default that governs report jobs, limits and TTLs.
// Env names are read through `readLimits`; nothing here holds a secret.

export const REPORT_YEAR = 2026;

export const STAGE_NAMES = ["classify", "fetch-events", "normalize", "price", "metrics", "render"] as const;

/**
 * Step lease. Must outlive the step route's `maxDuration` (60 s) and the stage budget (40 s): a step is
 * only checked against its deadline between units of work, so it can run past the budget, and a shorter
 * lease would let the next poll claim the same stage and spend the same calls twice.
 */
export const LOCK_TTL_SECONDS = 65;
export const JOB_TTL_SECONDS = 60 * 60 * 24;
export const REPORT_TTL_SECONDS = 60 * 60 * 24 * 7;
/** Plan 5.6 proposal: 90 days. */
export const SHARE_TTL_SECONDS = 60 * 60 * 24 * 90;
export const RATE_WINDOW_SECONDS = 60 * 60;
/** POST /api/share per IP per hour (its own bucket). */
export const SHARE_LIMIT_PER_HOUR = 30;
export const BREAKER_TTL_SECONDS = 60 * 60 * 48;

/** The breaker holds back `judgingWeekReserve` calls per day until this instant (Dec 15 2026 00:00 UTC). */
export const JUDGING_WEEK_START_MS = Date.UTC(2026, 11, 15, 0, 0, 0);

/**
 * D-035: the wallets whose reports are committed under fixtures/report/<address>.json. They are the default when
 * `DEMO_WALLETS` is unset, so a clean clone shows working examples with no `.env`. The first one is the landing example
 * (lib/slides/demo.ts). tests/lib/report/baked-wallets.test.ts keeps this list equal to the committed files.
 *
 * UIUX pool: the first four are the original hand-picked stories; the last four were baked from public pool-trade data
 * (2026-12-14) so the landing's "Surprise me" draws from eight real wallets that all paint instantly and spend nothing.
 * Order matters only for the landing example; the pool is drawn uniformly.
 */
export const BAKED_DEMO_WALLETS: readonly string[] = [
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
  "3nZqozyrSWiEjC4tj8zFGDmi8vheTyLGj6b7iDWUdrWP",
  "Aef54bjKc9YGvMHCXXM7Bv6BjgRs7KUSpcbYaGpHGMfG",
  "E8gzasVtHXKMQBynjHGbc59KFvZ71e67msQoBwYgD9Sh",
  "Bfydw9HxXyUJqCA9cfGKEwjsJZGTZCRnmxeMxGQ332KV",
];

export interface ReportLimits {
  readonly startsPerHour: number;
  readonly stepsPerHour: number;
  readonly dailyCoingeckoCallBudget: number;
  readonly dailyHeliusCallBudget: number;
  readonly judgingWeekReserve: number;
  readonly demoWallets: readonly string[];
}

export const DEFAULT_LIMITS: ReportLimits = {
  startsPerHour: 10,
  stepsPerHour: 120,
  dailyCoingeckoCallBudget: 5000,
  dailyHeliusCallBudget: 2000,
  judgingWeekReserve: 1000,
  demoWallets: BAKED_DEMO_WALLETS,
};

export const ENV_NAMES = {
  startsPerHour: "START_LIMIT_PER_HOUR",
  stepsPerHour: "STEP_LIMIT_PER_HOUR",
  dailyCoingeckoCallBudget: "DAILY_COINGECKO_CALL_BUDGET",
  dailyHeliusCallBudget: "DAILY_HELIUS_CALL_BUDGET",
  judgingWeekReserve: "JUDGING_WEEK_RESERVE",
  demoWallets: "DEMO_WALLETS",
} as const;

type Env = Readonly<Record<string, string | undefined>>;

function readCount(env: Env, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  const isUsable = Number.isFinite(n) && n >= 0;
  return isUsable ? Math.floor(n) : fallback;
}

export function readLimits(env: Env): ReportLimits {
  // D-035: unset means the baked wallets; set but empty means none; a set value overrides.
  const rawDemo = env[ENV_NAMES.demoWallets];
  const demo =
    rawDemo === undefined
      ? [...BAKED_DEMO_WALLETS]
      : rawDemo
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s !== "");
  return {
    startsPerHour: readCount(env, ENV_NAMES.startsPerHour, DEFAULT_LIMITS.startsPerHour),
    stepsPerHour: readCount(env, ENV_NAMES.stepsPerHour, DEFAULT_LIMITS.stepsPerHour),
    dailyCoingeckoCallBudget: readCount(env, ENV_NAMES.dailyCoingeckoCallBudget, DEFAULT_LIMITS.dailyCoingeckoCallBudget),
    dailyHeliusCallBudget: readCount(env, ENV_NAMES.dailyHeliusCallBudget, DEFAULT_LIMITS.dailyHeliusCallBudget),
    judgingWeekReserve: readCount(env, ENV_NAMES.judgingWeekReserve, DEFAULT_LIMITS.judgingWeekReserve),
    demoWallets: demo,
  };
}

export function jobKey(jobId: string): string {
  return `job:${jobId}`;
}
export function lockKey(jobId: string): string {
  return `lock:job:${jobId}`;
}
export function reportKey(address: string): string {
  return `report:${address}:${REPORT_YEAR}`;
}
export function shareKey(shareId: string): string {
  return `share:${shareId}`;
}
/** One running job per wallet: holds the job id while it runs. */
export function inflightKey(address: string): string {
  return `inflight:${address}`;
}
export const INFLIGHT_TTL_SECONDS = LOCK_TTL_SECONDS * 4;
