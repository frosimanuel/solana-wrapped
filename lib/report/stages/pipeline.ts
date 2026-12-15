import "server-only";
import { regretSeriesFromPricing } from "@/lib/report/regret-series";
import { ApiError } from "@/lib/api/errors";
import type { Cache } from "@/lib/cache/types";
import { createCoinGeckoClient, type CoinGeckoClient, type RawCandle, type SolPricePoint, type TokenPool, type TokenInfo } from "@/lib/clients/coingecko";
import { CapReachedError, ProviderHttpError } from "@/lib/clients/errors";
import { createHeliusClient, type HeliusClient } from "@/lib/clients/helius";
import { SOL_MINT, type AssetAmount, type WalletEvent } from "@/lib/events/types";
import { swapReferencesByMint } from "./swap-references";
import { JOB_TTL_SECONDS, STAGE_NAMES } from "@/lib/report/constants";
import { deadTokenPercent, onlySwapped, rankCandidates, tokenStatus, type Candle as GraveCandle, type TokenStatusKind } from "@/lib/report/graveyard";
import { loadSample, rankAgainstSample, type LoadSampleResult, type PercentileSample, type SampleMetricKey } from "@/lib/report/percentile/sample";
import { priceAndMeasure } from "@/lib/report/pricing";
import { isCashMint } from "@/lib/report/pricing/swap-price";
import { buildOnchainSeries, buildSolSeries } from "@/lib/report/pricing/price-series";
import { dayOfUnix } from "@/lib/report/pricing/dates";
import type { DailySeries, Mint, PoolFill } from "@/lib/report/pricing/types";
import { sanitizeLabel } from "@/lib/report/sanitize";
import type { Stage, StageContext, StageName, StageOutput } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { classifyAddress } from "./classify";
import {
  HISTORY_FROM_SECONDS,
  HISTORY_TX_CAP,
  MAX_FETCH_CALLS_PER_STEP,
  advanceMonth,
  monthBuckets,
  readHistoryTxCap,
  type BlobStore,
  type MonthCursor,
} from "./helius-fetch";
import { normalizeTransactions } from "./normalize";
import { toPnlEvents } from "./pnl-adapter";
import { assembleReport, writeLedgerAfterAssemble, type AssembleInput } from "./assemble";
import { buildLedgerSeed } from "@/lib/ledger/seed";
import type { LedgerSeed } from "@/lib/ledger/types";
import { dollarMints } from "./sol-hold";
import { nameUnnamed, shortMint } from "./names";
import { fetchNftSummary } from "@/lib/report/nfts";
import { fetchMarketExtras, tokenInfoFacts, type MarketExtras, type TokenInfoFact } from "./market-extras";
import { summarize, type GraveyardRow, type PricingSummary } from "./summarize";

type Env = Readonly<Record<string, string | undefined>>;

export interface StageDeps {
  readonly makeHelius: (env: Env) => HeliusClient;
  readonly makeCoinGecko: (env: Env, cache: Cache) => CoinGeckoClient;
  readonly loadSample: () => LoadSampleResult;
  /** A stage that would run longer than this returns `repeat` with its partial state. */
  readonly stepBudgetMs: number;
  /** Most mints whose daily history is fetched per report (CoinGecko call budget). */
  readonly maxPricedMints: number;
  /** Most mints per report that may try the launch-pool OHLCV fallback (1 pools call + up to 3 candle calls each). 0 disables. */
  readonly maxPoolFallbackMints: number;
}

export const STEP_BUDGET_MS = 40_000;
export const MAX_PRICED_MINTS = 60;
export const MAX_POOL_FALLBACK_MINTS = 20;
const PRICE_LOOKBACK_SECONDS = 8 * 86400;
const SYMBOL_LOOKUP_CAP = 12;
const PRICE_BATCH = 100;

export const defaultStageDeps: StageDeps = {
  makeHelius: (env) => createHeliusClient({ env }),
  makeCoinGecko: (env, cache) => createCoinGeckoClient({ env, cache }),
  loadSample: () => loadSample(),
  stepBudgetMs: STEP_BUDGET_MS,
  maxPricedMints: MAX_PRICED_MINTS,
  maxPoolFallbackMints: MAX_POOL_FALLBACK_MINTS,
};

function blobKey(jobId: string, name: string): string {
  return `job:${jobId}:${name}`;
}

function previous<T>(ctx: StageContext, stage: StageName): T | null {
  const out = ctx.outputs[stage];
  return out === undefined ? null : (out as unknown as T);
}

async function readBlob<T>(ctx: StageContext, name: string): Promise<T> {
  const value = await ctx.cache.get<T>(blobKey(ctx.jobId, name));
  if (value === null) throw new Error(`missing job blob ${name}`);
  return value;
}

async function writeBlob(ctx: StageContext, name: string, value: unknown): Promise<void> {
  await ctx.cache.set(blobKey(ctx.jobId, name), value, JOB_TTL_SECONDS);
}

interface BudgetLike {
  setStage(stage: string): void;
  stats(): import("@/lib/clients/fetch-with-budget").BudgetStats;
}

async function counted<T>(ctx: StageContext, stage: StageName, budgets: readonly BudgetLike[], work: () => Promise<T>): Promise<T> {
  budgets.forEach((b) => b.setStage(stage));
  const before = budgets.map((b) => b.stats());
  try {
    return await work();
  } finally {
    budgets.forEach((b, i) => ctx.diagnostics.addCallsFromStats(before[i] as never, b.stats()));
  }
}

/** The assets an event touches (null for a failed swap's missing side). */
function assetsOf(e: WalletEvent): readonly (AssetAmount | null)[] {
  if (e.kind === "swap") return [e.tokenIn, e.tokenOut];
  if (e.kind === "other") return [];
  return [e.asset];
}

/**
 * Where the kept window ends after a month that hit the transaction cap. The per-month call knows no
 * earlier month, so an empty cut falls back to the last kept transaction, then to the month start.
 */
function windowEndFor(
  truncated: boolean,
  previousEnd: number,
  cut: { readonly hasInputs: boolean; readonly windowEnd: number },
  lastKeptBlockTime: number | null,
  monthStart: number,
): number {
  if (!truncated) return previousEnd;
  if (cut.hasInputs) return cut.windowEnd;
  return lastKeptBlockTime ?? monthStart;
}

/**
 * The moment a cut report values its holdings: the end (UTC) of the day the transaction cap cut the window, or null for
 * a report that read the whole window (or a cut on the request day, which is today's price anyway).
 */
export function valuationCutoff(fetched: Pick<FetchState, "truncated" | "windowEnd">, nowMs: number): Date | null {
  if (!fetched.truncated) return null;
  const cutDay = new Date(fetched.windowEnd * 1000).toISOString().slice(0, 10);
  const end = new Date(`${cutDay}T23:59:59.000Z`);
  const isBeforeRequestDay = cutDay < new Date(nowMs).toISOString().slice(0, 10);
  return isBeforeRequestDay ? end : null;
}

// ---- classify ----

function classifyStage(deps: StageDeps): Stage {
  return {
    name: "classify",
    async run(ctx): Promise<StageOutput> {
      const helius = deps.makeHelius(ctx.env);
      const c = await counted(ctx, "classify", [helius.budget], () => classifyAddress(ctx.address, { getAccountInfo: (a) => helius.getAccountInfo(a) }));
      if (!c.ok) throw new ApiError(c.code);
      return { data: { accountExists: c.accountExists, unknownKind: c.unknownKind, kindUnchecked: c.kindUnchecked } };
    },
  };
}

// ---- fetch-events ----

export interface FetchState {
  readonly from: number;
  readonly to: number;
  readonly monthIndex: number;
  readonly kept: number;
  readonly truncated: boolean;
  readonly windowEnd: number;
  readonly lastBlockTime: number | null;
  readonly months: readonly string[];
  readonly monthsFromCache: number;
  readonly monthsFetched: number;
  readonly parsedEventsCalls: number;
  readonly unlabeledMonths: number;
  readonly malformed: number;
  readonly droppedDust: number;
  readonly droppedUntouched: number;
  /** Jupiter Perps transactions the wallet made (normalize). Absent on jobs started before the count existed. */
  readonly perpsTxCount?: number;
  readonly complete: boolean;
  /** A month split across steps (busy wallets). Absent on jobs started before resumable months. */
  readonly cursor?: MonthCursor | null;
  /** The transaction cap this job runs with, fixed at its first step (D-091). Absent on older jobs: HISTORY_TX_CAP. */
  readonly cap?: number;
}

function fetchStage(deps: StageDeps): Stage {
  return {
    name: "fetch-events",
    async run(ctx): Promise<StageOutput> {
      const helius = deps.makeHelius(ctx.env);
      const first = previous<FetchState>(ctx, "fetch-events");
      let st: FetchState =
        first ??
        {
          from: HISTORY_FROM_SECONDS,
          to: Math.floor(ctx.now() / 1000),
          monthIndex: 0,
          kept: 0,
          truncated: false,
          windowEnd: Math.floor(ctx.now() / 1000),
          lastBlockTime: null,
          months: [],
          monthsFromCache: 0,
          monthsFetched: 0,
          parsedEventsCalls: 0,
          unlabeledMonths: 0,
          malformed: 0,
          droppedDust: 0,
          droppedUntouched: 0,
          perpsTxCount: 0,
          complete: false,
          cursor: null,
          cap: readHistoryTxCap(ctx.env),
        };
      const cap = st.cap ?? HISTORY_TX_CAP;
      const buckets = monthBuckets(st.from, st.to);
      const deadline = ctx.now() + deps.stepBudgetMs;
      let credits = 0;
      // Paid calls this step. The time and call budgets are checked before every call (every group of Parsed Events
      // batches), inside a month too, so a step never runs more than one group past them; at least one call always runs,
      // so every step moves forward.
      let unitsThisStep = 0;
      const outOfTime = (): boolean => {
        const isSpent = ctx.now() >= deadline || unitsThisStep >= MAX_FETCH_CALLS_PER_STEP;
        return isSpent && unitsThisStep > 0;
      };
      const blobs: BlobStore = {
        get: (name) => ctx.cache.get(blobKey(ctx.jobId, name)),
        set: (name, value) => writeBlob(ctx, name, value),
        delete: (name) => ctx.cache.delete(blobKey(ctx.jobId, name)),
      };

      await counted(ctx, "fetch-events", [helius.budget], async () => {
        while (st.monthIndex < buckets.length && !st.truncated) {
          if (outOfTime()) return;
          const bucket = buckets[st.monthIndex] as (typeof buckets)[number];
          const step = await advanceMonth({
            client: helius,
            cache: ctx.cache,
            blobs,
            address: ctx.address,
            bucket,
            remaining: cap - st.kept,
            now: ctx.now,
            cursor: st.cursor ?? null,
            shouldYield: outOfTime,
            onUnit: () => {
              unitsThisStep += 1;
            },
          });
          credits += step.stepCredits;
          if (!step.done) {
            st = { ...st, cursor: step.cursor };
            return;
          }
          const result = step.result;
          const normalized = normalizeTransactions(result.inputs, ctx.address);
          await writeBlob(ctx, `events:${bucket.key}`, normalized.events);
          const cov = result.coverage;
          const lastInput = result.inputs[result.inputs.length - 1];
          const lastBlockTime = lastInput === undefined ? st.lastBlockTime : lastInput.tx.blockTime;
          st = {
            ...st,
            cursor: null,
            monthIndex: st.monthIndex + 1,
            kept: st.kept + cov.transactions,
            truncated: cov.truncated,
            // The per-month call knows no earlier month, so an empty cut falls back to the last kept transaction.
            windowEnd: windowEndFor(cov.truncated, st.windowEnd, { hasInputs: lastInput !== undefined, windowEnd: cov.windowEnd }, st.lastBlockTime, bucket.start),
            lastBlockTime,
            months: [...st.months, bucket.key],
            monthsFromCache: st.monthsFromCache + cov.monthsFromCache,
            monthsFetched: st.monthsFetched + cov.monthsFetched,
            parsedEventsCalls: st.parsedEventsCalls + cov.parsedEventsCalls,
            unlabeledMonths: st.unlabeledMonths + cov.unlabeledMonths,
            malformed: st.malformed + cov.malformed,
            droppedDust: st.droppedDust + normalized.dropped.dust,
            droppedUntouched: st.droppedUntouched + normalized.dropped.untouched,
            perpsTxCount: (st.perpsTxCount ?? 0) + normalized.perpsTxCount,
          };
        }
      });

      const complete = st.truncated || st.monthIndex >= buckets.length;
      st = { ...st, complete };
      return { data: st as unknown as Record<string, unknown>, repeat: !complete, credits: { helius: credits } };
    },
  };
}

// ---- normalize ----

function byOrder(a: WalletEvent, b: WalletEvent): number {
  if (a.blockTime !== b.blockTime) return a.blockTime - b.blockTime;
  if (a.slot !== b.slot) return a.slot - b.slot;
  if (a.signature < b.signature) return -1;
  return a.signature > b.signature ? 1 : 0;
}

function normalizeStage(): Stage {
  return {
    name: "normalize",
    async run(ctx): Promise<StageOutput> {
      const fetched = previous<FetchState>(ctx, "fetch-events");
      if (fetched === null) throw new Error("fetch-events output missing");
      const all: WalletEvent[] = [];
      const seen = new Set<string>();
      for (const key of fetched.months) {
        for (const e of await readBlob<WalletEvent[]>(ctx, `events:${key}`)) {
          const id = `${e.signature}:${e.kind}`;
          if (seen.has(id)) continue;
          seen.add(id);
          all.push(e);
        }
      }
      all.sort(byOrder);
      await writeBlob(ctx, "events", all);
      const swaps = all.filter((e) => e.kind === "swap").length;
      return { data: { events: all.length, swaps } };
    },
  };
}

// ---- price ----

interface PriceState {
  readonly phase: "tokens" | "done";
  readonly mints: readonly string[];
  readonly requested: number;
  readonly nextMint: number;
  readonly current: Readonly<Record<string, number>>;
  readonly dead: readonly string[];
  readonly fetched: readonly string[];
  readonly failed: readonly string[];
  /** Mints whose early days came from the launch pool (absent in jobs started by older code). */
  readonly poolFilled?: readonly string[];
  /** Pool fallback attempts spent so far (absent in jobs started by older code). */
  readonly poolAttempts?: number;
  readonly summary?: PricingSummary;
  /** Ledger v1 (LEDGER_V1=1 only): per-token rows from the in-memory pricing ledger, for the render stage's write. */
  readonly ledgerSeed?: LedgerSeed;
}

interface StoredHistory {
  readonly candles: readonly RawCandle[];
  readonly coingeckoCoinId: string | null;
  readonly endpoint: string;
  readonly poolFill?: PoolFill;
}

/** Launch pool: the candidate pool that holds `mint` with the earliest creation time. Null when none. */
export function pickLaunchPool(pools: readonly TokenPool[], mint: string): TokenPool | null {
  let best: TokenPool | null = null;
  for (const pool of pools) {
    if (pool.baseMint !== mint && pool.quoteMint !== mint) continue;
    if (best === null) {
      best = pool;
      continue;
    }
    const poolTime = pool.createdAtUnix ?? Number.POSITIVE_INFINITY;
    const bestTime = best.createdAtUnix ?? Number.POSITIVE_INFINITY;
    if (poolTime < bestTime) best = pool;
  }
  return best;
}

/** SOL/USD at the point nearest to `blockTime` (seconds). Null when there are no points. */
function solUsdNear(points: readonly SolPricePoint[], blockTime: number): number | null {
  let best: SolPricePoint | null = null;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const p of points) {
    const gap = Math.abs(p.timestampMs / 1000 - blockTime);
    if (gap < bestGap) {
      best = p;
      bestGap = gap;
    }
  }
  return best === null ? null : best.priceUsd;
}

/** USD value of a cash leg: stables are 1 USD, SOL uses the nearest daily SOL/USD point, anything else is unknown. */
function cashLegUsd(a: AssetAmount, blockTime: number, solPoints: readonly SolPricePoint[]): number {
  const amount = Number(a.amount);
  if (!Number.isFinite(amount)) return 0;
  if (a.mint === SOL_MINT) return amount * (solUsdNear(solPoints, blockTime) ?? 0);
  return amount;
}

/**
 * Picks which mints get a daily price history under `cap`.
 *
 * Rank: traded USD, then event count, then mint string (ascending), so the order is deterministic.
 * Normalized events carry no USD, and no token price exists yet at this stage (pricing is what this choice feeds).
 * The best value measure available is the cash side of each swap: for a swap between a token and SOL or a stable,
 * the cash leg's amount (SOL converted with the nearest daily SOL/USD point, stables at 1) is credited to the token.
 * Token-token swaps, transfers and airdrops have no cash leg and add 0 value (they still count as events).
 * Ranking by event count alone (the old rule) dropped a token traded once for a large sum under the cap.
 *
 * Exported for tests.
 */
export function chooseMints(
  events: readonly WalletEvent[],
  cap: number,
  solPoints: readonly SolPricePoint[] = [],
): { mints: string[]; requested: number } {
  const counts = new Map<string, number>();
  const values = new Map<string, number>();
  for (const e of events) {
    if (e.failed) continue;
    for (const a of assetsOf(e)) {
      if (a === null || isCashMint(a.mint)) continue;
      counts.set(a.mint, (counts.get(a.mint) ?? 0) + 1);
    }
    if (e.kind !== "swap" || e.tokenIn === null || e.tokenOut === null) continue;
    const inIsCash = isCashMint(e.tokenIn.mint);
    const outIsCash = isCashMint(e.tokenOut.mint);
    if (inIsCash && !outIsCash) {
      values.set(e.tokenOut.mint, (values.get(e.tokenOut.mint) ?? 0) + cashLegUsd(e.tokenIn, e.blockTime, solPoints));
    } else if (outIsCash && !inIsCash) {
      values.set(e.tokenIn.mint, (values.get(e.tokenIn.mint) ?? 0) + cashLegUsd(e.tokenOut, e.blockTime, solPoints));
    }
  }
  const sorted = [...counts.entries()]
    .sort((a, b) => {
      const valueDiff = (values.get(b[0]) ?? 0) - (values.get(a[0]) ?? 0);
      if (valueDiff !== 0) return valueDiff;
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0] < b[0] ? -1 : 1;
    })
    .map(([m]) => m);
  return { mints: sorted.slice(0, cap), requested: sorted.length };
}

function tupleCandles(candles: readonly RawCandle[]): GraveCandle[] {
  return candles.map((c) => [c.timestamp, c.open, c.high, c.low, c.close, c.volumeUsd] as const);
}

/**
 * Fills the days before the token series starts from the launch pool's own OHLCV (pump.fun bonding curve before graduation).
 * Never overrides a token-OHLCV day. Null when there is no launch pool or it adds no day.
 */
async function fillFromLaunchPool(
  cg: CoinGeckoClient,
  mint: string,
  tokenCandles: readonly RawCandle[],
  windowStart: number,
): Promise<{ candles: readonly RawCandle[]; poolFill: PoolFill } | null> {
  const pools = await cg.getTokenPools(mint);
  const launch = pickLaunchPool(pools, mint);
  if (launch === null) return null;
  const poolHistory = await cg.getPoolDayCandleHistory(launch.address, mint, { windowStartUnix: windowStart, maxPages: 3 });
  const oldestToken = tokenCandles[0];
  const added = poolHistory.candles.filter((c) => oldestToken === undefined || dayOfUnix(c.timestamp) < dayOfUnix(oldestToken.timestamp));
  const first = added[0];
  const last = added[added.length - 1];
  if (first === undefined || last === undefined) return null;
  const poolFill: PoolFill = {
    pool: launch.address,
    dexId: launch.dexId,
    days: added.length,
    firstDay: dayOfUnix(first.timestamp),
    lastDay: dayOfUnix(last.timestamp),
    endpoint: poolHistory.endpoint,
  };
  return { candles: [...added, ...tokenCandles], poolFill };
}

function priceStage(deps: StageDeps): Stage {
  return {
    name: "price",
    async run(ctx): Promise<StageOutput> {
      const events = await readBlob<WalletEvent[]>(ctx, "events");
      const cg = deps.makeCoinGecko(ctx.env, ctx.cache);
      const nowSeconds = Math.floor(ctx.now() / 1000);
      const windowStart = HISTORY_FROM_SECONDS - PRICE_LOOKBACK_SECONDS;
      let st = previous<PriceState>(ctx, "price");
      const deadline = ctx.now() + deps.stepBudgetMs;
      // One credit per call on the Analyst plan (the dashboard is the authority; no credit headers exist).
      // Credits are this step's calls only: `counted` adds the same calls to `calls`, and `runStage` sums
      // credits across steps, so every return below carries its own step's delta.
      const callsAtStart = cg.budget.stats().calls;
      // First event that touches each mint (the same rule the graveyard uses further down).
      const firstTouch = new Map<string, number>();
      for (const e of events) {
        for (const a of assetsOf(e)) if (a !== null && !firstTouch.has(a.mint)) firstTouch.set(a.mint, e.blockTime);
      }
      const stepCredits = (): { coingecko: number } => ({ coingecko: cg.budget.stats().calls - callsAtStart });

      await counted(ctx, "price", [cg.budget], async () => {
        if (st === null) {
          const solPoints = events.length === 0 ? [] : await cg.getSolDailyUsd(windowStart, nowSeconds);
          const chosen = chooseMints(events, deps.maxPricedMints, solPoints);
          await writeBlob(ctx, "sol", solPoints);
          const current: Record<string, number> = {};
          const dead: string[] = [];
          for (let i = 0; i < chosen.mints.length; i += PRICE_BATCH) {
            const prices = await cg.getTokenPrices(chosen.mints.slice(i, i + PRICE_BATCH));
            Object.assign(current, prices.prices);
            dead.push(...prices.dead);
          }
          st = { phase: "tokens", mints: chosen.mints, requested: chosen.requested, nextMint: 0, current, dead, fetched: [], failed: [], poolFilled: [], poolAttempts: 0 };
        }
        let state = st as PriceState;
        let doneThisStep = 0;
        while (state.nextMint < state.mints.length) {
          if (ctx.now() >= deadline && doneThisStep > 0) break;
          const mint = state.mints[state.nextMint] as string;
          try {
            const history = await cg.getTokenDayCandleHistory(mint, { windowStartUnix: windowStart, maxPages: 3 });
            let stored: StoredHistory | null =
              history.candles.length === 0 ? null : { candles: history.candles, coingeckoCoinId: history.coingeckoCoinId, endpoint: history.endpoint };
            const firstDay = dayOfUnix(firstTouch.get(mint) ?? nowSeconds);
            const oldest = history.candles[0];
            const hasGap = oldest === undefined || dayOfUnix(oldest.timestamp) > firstDay;
            const attempts = state.poolAttempts ?? 0;
            if (hasGap && attempts < deps.maxPoolFallbackMints) {
              state = { ...state, poolAttempts: attempts + 1 };
              const filled = await fillFromLaunchPool(cg, mint, history.candles, windowStart);
              if (filled !== null) {
                const coingeckoCoinId = history.coingeckoCoinId;
                const endpoint = stored === null ? filled.poolFill.endpoint : history.endpoint;
                stored = { candles: filled.candles, coingeckoCoinId, endpoint, poolFill: filled.poolFill };
              }
            }
            if (stored === null) {
              // The client turns a 404 into empty candles: a dead or unknown token, legitimately unpriced.
              state = { ...state, nextMint: state.nextMint + 1, failed: [...state.failed, mint] };
            } else {
              await writeBlob(ctx, `candles:${mint}`, stored);
              const poolFilled = stored.poolFill === undefined ? (state.poolFilled ?? []) : [...(state.poolFilled ?? []), mint];
              state = { ...state, nextMint: state.nextMint + 1, fetched: [...state.fetched, mint], poolFilled };
            }
          } catch (err) {
            // Only a per-mint 404 is "unpriced". A 429, 5xx, budget or network error would mark every
            // remaining mint failed and cache a broken report, so it fails the stage instead.
            const isNotFound = err instanceof ProviderHttpError && err.status === 404;
            if (!isNotFound) throw err;
            state = { ...state, nextMint: state.nextMint + 1, failed: [...state.failed, mint] };
          }
          doneThisStep += 1;
        }
        st = state;
      });

      let state = st as unknown as PriceState;
      if (state.nextMint < state.mints.length) {
        return { data: state as unknown as Record<string, unknown>, repeat: true, credits: stepCredits() };
      }

      const solPoints = await readBlob<{ timestampMs: number; priceUsd: number }[]>(ctx, "sol");
      const sol: DailySeries | null = solPoints.length === 0 ? null : buildSolSeries(solPoints);
      const series = new Map<Mint, DailySeries>();
      const histories = new Map<string, StoredHistory>();
      const swapRefs = swapReferencesByMint(toPnlEvents(events), sol);
      for (const mint of state.fetched) {
        const history = await readBlob<StoredHistory>(ctx, `candles:${mint}`);
        if (history.candles.length === 0) continue;
        histories.set(mint, history);
        const ref = state.current[mint];
        series.set(mint, buildOnchainSeries({ mint, history, reference: ref === undefined ? null : { usd: ref }, sol, swapReferences: swapRefs.get(mint) ?? [] }));
      }
      const currentPrices = new Map<Mint, number | null>();
      for (const mint of state.mints) currentPrices.set(mint, state.current[mint] ?? null);

      const asOfRequest = new Date(ctx.now());
      // A cut report values what it still holds at the cut day: lots sold after the cut are unseen (handoff item 3).
      const fetchedState = previous<FetchState>(ctx, "fetch-events");
      const cutoff = fetchedState === null ? null : valuationCutoff(fetchedState, ctx.now());
      const priced = priceAndMeasure(toPnlEvents(events), { sol, series, currentPrices }, asOfRequest, cutoff ?? undefined);

      const swappedMints = new Set<string>();
      for (const e of events) {
        if (e.kind !== "swap" || e.failed) continue;
        for (const a of assetsOf(e)) if (a !== null) swappedMints.add(a.mint);
      }
      const tradedByMint = [...priced.ledger.perToken.values()].map((t) => ({ mint: t.mint, usdTraded: t.tradedUsd }));
      const ranked = rankCandidates(onlySwapped(tradedByMint, swappedMints));
      // The wallet's own last swap of a token proves it traded that day: the death date is never before it.
      const lastTrade = new Map<string, number>();
      for (const e of events) {
        if (e.kind !== "swap" || e.failed) continue;
        for (const a of assetsOf(e)) if (a !== null && e.blockTime >= (lastTrade.get(a.mint) ?? 0)) lastTrade.set(a.mint, e.blockTime);
      }
      const graveyard: GraveyardRow[] = [];
      for (const t of ranked.inCap) {
        const history = histories.get(t.mint);
        if (history === undefined) continue;
        const touch = firstTouch.get(t.mint) ?? nowSeconds;
        const last = lastTrade.get(t.mint);
        const status = tokenStatus({
          candles: tupleCandles(history.candles),
          asOf: priced.asOf,
          firstInteraction: new Date(touch * 1000),
          ...(last === undefined ? {} : { lastInteraction: new Date(last * 1000) }),
        });
        graveyard.push({ mint: t.mint, status: status.status, diedOn: status.diedOn, firstTradedAt: new Date(touch * 1000).toISOString().slice(0, 10) });
      }

      const regret = regretSeriesFromPricing({ headline: priced.counterfactuals.headline, series, sol, symbol: priced.counterfactuals.headline?.item.mint ?? "", asOfDay: priced.asOf.toISOString().slice(0, 10), fetchedAt: priced.asOf.toISOString() });
      const summary = { ...summarize({ events, ledger: priced.ledger, counterfactuals: priced.counterfactuals, sol, series, graveyard, asOf: priced.asOf }), ...(regret === null ? {} : { regretSeries: regret }) };
      const ledgerSeed =
        ctx.env.LEDGER_V1 === "1"
          ? buildLedgerSeed({
              ledger: priced.ledger,
              events: events
                .filter((e) => !e.failed)
                .map((e) => ({ blockTime: e.blockTime, isSwap: e.kind === "swap", mints: assetsOf(e).flatMap((a) => (a === null ? [] : [a.mint])) })),
              graveyard,
              sol,
              asOfDay: priced.asOf.toISOString().slice(0, 10),
              dollars: dollarMints(series),
            })
          : undefined;
      state = { ...state, phase: "done", summary, ...(ledgerSeed === undefined ? {} : { ledgerSeed }) };
      return {
        data: state as unknown as Record<string, unknown>,
        credits: stepCredits(),
      };
    },
  };
}

// ---- metrics ----

export interface PercentileResult {
  readonly metric: string;
  readonly pct: number;
  readonly n: number;
  readonly method: string;
  readonly placeholder: boolean;
  readonly collectedAt: string;
}

export interface MetricsState {
  readonly symbols: Readonly<Record<string, string>>;
  readonly bars: readonly { readonly key: "trades" | "volume" | "tokens"; readonly topPct: number }[];
  readonly percentile: PercentileResult | null;
  readonly sampleAvailable: boolean;
  readonly deadPercent: number | null;
  /** Wave C (D2). `info` facts from the symbol lookups, C2 balances and C1 best peer. Absent on reports built before Wave C. */
  readonly tokenInfo?: readonly TokenInfoFact[];
  readonly holdings?: MarketExtras["holdings"];
  readonly peerBest?: MarketExtras["peerBest"];
}

const BAR_METRICS: readonly (readonly [SampleMetricKey, "trades" | "volume" | "tokens", string])[] = [
  ["trades", "trades", "Trades"],
  ["volumeUsd", "volume", "Volume"],
  ["distinctTokens", "tokens", "Tokens traded"],
];

function metricValue(summary: PricingSummary, key: SampleMetricKey): number {
  if (key === "trades") return summary.totals.tradesCount ?? 0;
  if (key === "distinctTokens") return summary.totals.distinctTokens ?? 0;
  return summary.totals.volume?.usd ?? 0;
}

function rankAll(sample: PercentileSample, summary: PricingSummary): Pick<MetricsState, "bars" | "percentile"> {
  const bars: { key: "trades" | "volume" | "tokens"; topPct: number }[] = [];
  let best: PercentileResult | null = null;
  for (const [sampleKey, barKey, label] of BAR_METRICS) {
    const r = rankAgainstSample(sample, sampleKey, metricValue(summary, sampleKey));
    if (!r.shown) continue;
    bars.push({ key: barKey, topPct: Math.min(100, Math.max(1, Math.round(100 - r.pct))) });
    if (best === null || r.pct > best.pct) {
      best = { metric: label, pct: r.pct, n: r.n, method: r.method, placeholder: r.placeholder, collectedAt: r.collectedAt };
    }
  }
  return { bars, percentile: best };
}

function metricsStage(deps: StageDeps): Stage {
  return {
    name: "metrics",
    async run(ctx): Promise<StageOutput> {
      const priceState = previous<PriceState>(ctx, "price");
      const summary = priceState?.summary;
      if (summary === undefined) throw new Error("price summary missing");

      const loaded = deps.loadSample();
      const ranked = loaded.available ? rankAll(loaded.sample, summary) : { bars: [], percentile: null };
      const dead = deadTokenPercent(summary.graveyard.map((g) => g.status as TokenStatusKind));

      const wanted = new Set<string>();
      for (const m of [summary.win?.mint, summary.loss?.mint, summary.headline?.mint, summary.topToken]) if (m) wanted.add(m);
      for (const c of summary.counterfactuals.slice(0, 5)) wanted.add(c.mint);
      for (const g of summary.graveyard.filter((r) => r.status === "dead").slice(0, 5)) wanted.add(g.mint);
      const symbols: Record<string, string> = {};
      const infos: TokenInfo[] = [];
      let extras: MarketExtras = {};
      const cg = deps.makeCoinGecko(ctx.env, ctx.cache);
      await counted(ctx, "metrics", [cg.budget], async () => {
        for (const mint of [...wanted].slice(0, SYMBOL_LOOKUP_CAP)) {
          try {
            const info = await cg.getTokenInfo(mint);
            if (info?.symbol) symbols[mint] = sanitizeLabel(info.symbol);
            if (info !== null) infos.push(info);
          } catch (error) {
            // A spent bake cap aborts the wallet: baking on would ship truncated mints as names.
            if (error instanceof CapReachedError) throw error;
            // The short mint stands in; a lookup failure never fails the report.
          }
        }
        // C1 and C2 are earned by the wallet's shape (market-extras.ts); a plain wallet adds 0 calls.
        extras = await fetchMarketExtras(cg, {
          address: ctx.address,
          tradeCount: summary.totals.tradesCount ?? 0,
          unrealizedShare: summary.pnl.totalUsd === 0 ? null : Math.min(1, Math.max(0, summary.pnl.unrealizedUsd / summary.pnl.totalUsd)),
          win: summary.win === null ? null : { mint: summary.win.mint, usd: summary.win.usd },
        });
      });
      for (const mint of wanted) symbols[mint] ??= shortMint(mint);

      const facts = tokenInfoFacts(infos);
      const data: MetricsState = {
        symbols,
        bars: ranked.bars,
        percentile: ranked.percentile,
        sampleAvailable: loaded.available,
        deadPercent: dead?.percent ?? null,
        ...(facts.length > 0 ? { tokenInfo: facts } : {}),
        ...(extras.holdings === undefined ? {} : { holdings: extras.holdings }),
        ...(extras.peerBest === undefined ? {} : { peerBest: extras.peerBest }),
      };
      return { data: data as unknown as Record<string, unknown>, credits: { coingecko: cg.budget.stats().calls } };
    },
  };
}

// ---- render ----

function renderStage(deps: StageDeps): Stage {
  return {
    name: "render",
    async run(ctx): Promise<StageOutput> {
      const fetched = previous<FetchState>(ctx, "fetch-events");
      const priceState = previous<PriceState>(ctx, "price");
      const metrics = previous<MetricsState>(ctx, "metrics");
      const summary = priceState?.summary;
      if (fetched === null || priceState === null || summary === undefined || metrics === null) throw new Error("earlier stage output missing");

      const input: AssembleInput = {
        address: ctx.address,
        generatedAt: new Date(ctx.now()).toISOString(),
        fetch: fetched,
        summary,
        metrics,
        pricing: { requested: priceState.requested, priced: priceState.fetched.length, failed: priceState.failed.length, budgetHit: priceState.requested > priceState.mints.length, poolFilled: (priceState.poolFilled ?? []).length },
        tokenInfo: metrics.tokenInfo,
        holdings: metrics.holdings,
        peerBest: metrics.peerBest,
        hidePlaceholderPercentile: ctx.env.NODE_ENV === "production" && ctx.env.ALLOW_PLACEHOLDER_PERCENTILE !== "1",
      };
      const assembled = assembleReport(input);
      // D-062: every mint that reaches display carries a real name. CoinGecko named the lookup set; Helius DAS names the
      // rest in one getAssetBatch call (native SOL and wSOL map to SOL with no call). Best effort, never fails the report.
      const helius = deps.makeHelius(ctx.env);
      // The NFT screen's data is one more DAS call (getAssetsByOwner) inside the same counted block, so it lands in the
      // per-step diagnostics the daily Helius breaker reads. Best effort: null leaves `extras.nfts` absent.
      const rendered = await counted(ctx, "render", [helius.budget], async () => {
        const named = await nameUnnamed(assembled, helius);
        const nfts = await fetchNftSummary(helius, ctx.address, ctx.now);
        return { report: named.report, nfts };
      });
      const base =
        rendered.nfts !== null && rendered.report.extras !== undefined
          ? { ...rendered.report, extras: { ...rendered.report.extras, nfts: rendered.nfts } }
          : rendered.report;
      const vm = toSlideViewModel(base);
      const punchlines: Record<string, readonly unknown[]> = {};
      for (const s of vm.slides) punchlines[s.key] = s.punchlines;
      const numeric: Record<string, number | boolean> = {};
      for (const [k, v] of Object.entries(vm.metrics)) if (typeof v === "number" || typeof v === "boolean") numeric[k] = v;
      const report = { ...base, metrics: numeric, punchlines, bestMoment: vm.bestMoment };
      // Ledger v1: no-op unless LEDGER_V1=1; never throws, never fails the report.
      await writeLedgerAfterAssemble(report, { cache: ctx.cache, env: ctx.env, seed: priceState.ledgerSeed, symbols: metrics.symbols });
      return { report, data: { sections: base.sections.length, punchlineSlides: Object.keys(punchlines).length } };
    },
  };
}

export function createStages(deps: StageDeps = defaultStageDeps): readonly Stage[] {
  const byName: Record<StageName, Stage> = {
    classify: classifyStage(deps),
    "fetch-events": fetchStage(deps),
    normalize: normalizeStage(),
    price: priceStage(deps),
    metrics: metricsStage(deps),
    render: renderStage(deps),
  };
  return STAGE_NAMES.map((name) => byName[name]);
}
