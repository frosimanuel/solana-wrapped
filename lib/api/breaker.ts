import { BREAKER_TTL_SECONDS, JUDGING_WEEK_START_MS, type ReportLimits } from "@/lib/report/constants";
import type { Cache } from "@/lib/cache/types";

export interface BreakerState {
  readonly tripped: boolean;
  readonly used: number;
  readonly limit: number;
}

function dayKey(now: number): string {
  return `breaker:cg:${new Date(now).toISOString().slice(0, 10)}`;
}

export function isDemoWallet(address: string, limits: ReportLimits): boolean {
  return limits.demoWallets.includes(address);
}

export async function recordCoingeckoCalls(cache: Cache, calls: number, now: number): Promise<void> {
  if (calls <= 0) return;
  await cache.increment(dayKey(now), BREAKER_TTL_SECONDS, calls);
}

/**
 * Global daily CoinGecko call breaker. Until judging week starts it trips at budget minus
 * reserve, so the reserve is still there when judges arrive.
 */
export async function getBreakerState(input: {
  readonly cache: Cache;
  readonly limits: ReportLimits;
  readonly now: number;
}): Promise<BreakerState> {
  const { cache, limits, now } = input;
  const reserve = now < JUDGING_WEEK_START_MS ? limits.judgingWeekReserve : 0;
  const limit = Math.max(0, limits.dailyCoingeckoCallBudget - reserve);
  const used = (await cache.get<number>(dayKey(now))) ?? 0;
  return { tripped: used >= limit, used, limit };
}
