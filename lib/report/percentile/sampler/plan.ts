import { SAMPLE_CALL_CAP, SAMPLE_RPS, TOKEN_CALL_CAP } from "../constants";
import type { PoolMix } from "./types";

export interface PlanParams {
  readonly mix: PoolMix;
  readonly pagesPerPool: number;
  readonly targetCandidates: number;
  readonly keptTarget: number;
  readonly seedCallCap: number;
}

export interface PlanStage {
  readonly stage: string;
  readonly maxCalls: number;
  readonly basis: string;
}

export const DEFAULT_PLAN: PlanParams = {
  mix: { top: 10, mid: 10, trending: 10, new: 10 },
  pagesPerPool: 3,
  targetCandidates: 3000,
  keptTarget: 1000,
  seedCallCap: 400,
};

/** Max-case budget per stage, spec section 5. Numbers come from the parameters, not hard-coded totals. */
export function budgetPlan(p: PlanParams = DEFAULT_PLAN): { stages: readonly PlanStage[]; total: number; seconds: number } {
  const pools = p.mix.top + p.mix.mid + p.mix.trending + p.mix.new;
  const stages: readonly PlanStage[] = [
    { stage: "Pool listings", maxCalls: 8, basis: "top 5 pages, trending 1, new pools 2 (20 pools per page, assumption)" },
    { stage: "Pool trades", maxCalls: pools * p.pagesPerPool, basis: `${pools} pools x ${p.pagesPerPool} pages, 300 rows per page` },
    { stage: "Bot probe", maxCalls: p.targetCandidates, basis: "1 call per candidate (W1 page 1); survival 33% is an assumption" },
    { stage: "Kept wallets", maxCalls: p.keptTarget * (SAMPLE_CALL_CAP - 1), basis: `${p.keptTarget} wallets x (${SAMPLE_CALL_CAP} cap - 1 reused probe call)` },
    { stage: "Token death", maxCalls: 6000, basis: `top-25 tokens per wallet, one ohlcv/day page per mint, cached; hard cap ${TOKEN_CALL_CAP}` },
    { stage: "SOL day candles", maxCalls: 2, basis: "2 calls" },
    { stage: "Calibration slice", maxCalls: 100, basis: "100 calls first; cube reads the dashboard delta" },
  ];
  const total = stages.reduce((s, x) => s + x.maxCalls, 0);
  return { stages, total, seconds: Math.ceil(total / SAMPLE_RPS) };
}
