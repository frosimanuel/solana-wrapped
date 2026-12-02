import { TokenKindCache, walletDeadTokenPct, walletMetrics } from "./metrics";
import { sampleSetSha256, sortedAscending, SAMPLER_CONSTANTS, caveats, type SampleArtifact } from "./artifact";
import { collectCandidates } from "./collect";
import { fetchWalletRows } from "./wallet-fetch";
import { buildWindows, YEAR_START_ISO } from "./windows";
import { SamplerCapReached, withCap } from "./wrappers";
import { classifyWallet } from "../bots";
import type { CgSampleApi, PoolMix } from "./types";

export interface SamplerOptions {
  readonly asOf: string;
  readonly mix: PoolMix;
  readonly pagesPerPool: number;
  readonly targetCandidates: number;
  readonly seedCallCap: number;
  /** Hard cap on every call that reaches the API in this run. */
  readonly maxCalls: number;
  readonly walletCallCap: number;
  readonly tokenCallCap: number;
  readonly scriptGitSha: string;
  readonly method: string;
  readonly generatedAt: string;
  /** Stop once this many wallets are kept (300, 500 or 1,000 for the local-small run). Default: use every candidate. */
  readonly keptTarget?: number;
  /** One call per probed wallet, after its verdict and (when kept) metrics. Feeds the per-wallet JSON-lines log. */
  readonly onWallet?: (line: WalletLogLine) => void;
  /** Called after each wallet with running counts (progress for the JSON log). */
  /** Stop cleanly (finish the current wallet, then return the artifact) once this signal aborts. SIGINT and SIGTERM map here. */
  readonly signal?: AbortSignal;
  /** Called with a fresh artifact every `checkpointEvery` kept wallets, so a kill loses at most that many. */
  readonly onCheckpoint?: (artifact: SampleArtifact, kept: number) => void;
  readonly checkpointEvery?: number;
  readonly onProgress?: (p: { readonly probed: number; readonly kept: number; readonly calls: number }) => void;
}

export interface WalletLogLine {
  readonly wallet: string;
  readonly kept: boolean;
  readonly droppedBy: string | null;
  /** Calls that reached the API since the previous wallet (cache hits are free). */
  readonly calls: number;
  readonly totalCalls: number;
  readonly truncated: boolean;
  readonly trades: number | null;
  readonly distinctTokens: number | null;
  readonly volumeUsd: number | null;
  readonly deadTokenPct: number | null;
}

export type StopReason = "kept-target" | "max-calls" | "daily-cap" | "cache-miss" | "aborted" | "candidates-exhausted";

export interface RunLog {
  readonly stopReason: StopReason;
  readonly stoppedByCap: boolean;
  readonly totalCalls: number;
  readonly stages: readonly { readonly stage: string; readonly calls: number }[];
  readonly callsByEndpoint: Readonly<Record<string, number>>;
}

export interface SamplerResult {
  readonly artifact: SampleArtifact;
  readonly log: RunLog;
  /** In memory only, for the caller to write to gitignored cache if it wants. Never goes into the artifact. */
  readonly keptAddresses: readonly string[];
}

export async function runSampler(baseApi: CgSampleApi, options: SamplerOptions): Promise<SamplerResult> {
  const { api, counter } = withCap(baseApi, options.maxCalls);
  const windows = buildWindows(options.asOf);
  const asOfDate = new Date(`${options.asOf}T23:59:59Z`);
  const tokens = new TokenKindCache(api, asOfDate, options.tokenCallCap);

  const dropped = { B1: 0, B2: 0, B3: 0, B4: 0 };
  let droppedInactive = 0;
  let probed = 0;
  let truncated = 0;
  let stoppedByCap = false;
  let aborted = false;
  let stopReason: StopReason = "candidates-exhausted";
  const keptTarget = options.keptTarget;
  let candidatesFound = 0;
  let seedRows = 0;
  let pools: SampleArtifact["pools"] = [];

  const trades: number[] = [];
  const distinctTokens: number[] = [];
  const volumeUsd: number[] = [];
  const deadTokenPct: number[] = [];
  const keptAddresses: string[] = [];

  function buildArtifact(): SampleArtifact {
    const metricsHidden = tokens.exceeded || deadTokenPct.length === 0;
    return {
      version: 1,
      collectedAt: options.generatedAt,
      method: options.method,
      sampleSize: trades.length,
      asOf: options.asOf,
      window: { from: YEAR_START_ISO, to: options.asOf },
      scriptGitSha: options.scriptGitSha,
      pools,
      counts: {
        seedRows,
        candidates: candidatesFound,
        probed,
        droppedBot: dropped,
        droppedInactive,
        sampleSize: trades.length,
        truncated,
        tokenCalls: tokens.tokenCalls,
        callsByEndpoint: counter.byEndpoint(),
        constants: SAMPLER_CONSTANTS,
      },
      metrics: {
        trades: sortedAscending(trades),
        distinctTokens: sortedAscending(distinctTokens),
        volumeUsd: sortedAscending(volumeUsd),
        deadTokenPct: metricsHidden ? null : sortedAscending(deadTokenPct),
      },
      sampleSetSha256: sampleSetSha256(keptAddresses),
      caveats: [...caveats(truncated)],
    };
  }

  try {
    counter.stage = "seed";
    const seeds = await collectCandidates(api, {
      mix: options.mix,
      pagesPerPool: options.pagesPerPool,
      targetCandidates: options.targetCandidates,
      seedCallCap: options.seedCallCap,
    });
    candidatesFound = seeds.candidates.length;
    seedRows = seeds.seedRows;
    pools = [...seeds.pools];

    let lastTotal = counter.total();
    function logWallet(wallet: string, verdict: { kept: boolean; droppedBy: string | null }, extra: Partial<WalletLogLine> = {}): void {
      const totalCalls = counter.total();
      options.onWallet?.({
        wallet,
        kept: verdict.kept,
        droppedBy: verdict.droppedBy,
        calls: totalCalls - lastTotal,
        totalCalls,
        truncated: false,
        trades: null,
        distinctTokens: null,
        volumeUsd: null,
        deadTokenPct: null,
        ...extra,
      });
      lastTotal = totalCalls;
    }

    for (const wallet of seeds.candidates) {
      if (keptTarget !== undefined && keptAddresses.length >= keptTarget) break;
      if (options.signal?.aborted === true) {
        aborted = true;
        break;
      }
      counter.stage = "bot-probe";
      const probe = await api.walletTrades(wallet, windows[0]!.from, windows[0]!.to, null);
      probed += 1;
      const probeVerdict = classifyWallet(probe.rows, { requireActive: false });
      if (!probeVerdict.kept) {
        if (probeVerdict.droppedBy === "B1" || probeVerdict.droppedBy === "B2" || probeVerdict.droppedBy === "B3") {
          dropped[probeVerdict.droppedBy] += 1;
        }
        logWallet(wallet, probeVerdict);
        continue;
      }

      counter.stage = "kept-wallets";
      const fetched = await fetchWalletRows(api, wallet, windows, probe, options.walletCallCap);
      const verdict = classifyWallet(fetched.rows, { requireActive: true });
      if (!verdict.kept) {
        if (verdict.droppedBy === "inactive") droppedInactive += 1;
        else if (verdict.droppedBy !== null) dropped[verdict.droppedBy] += 1;
        logWallet(wallet, verdict, { truncated: fetched.truncated });
        continue;
      }
      if (fetched.truncated) truncated += 1;

      const m = walletMetrics(fetched.rows);
      trades.push(m.trades);
      distinctTokens.push(m.distinctTokens);
      volumeUsd.push(m.volumeUsd);
      keptAddresses.push(wallet);

      counter.stage = "token-death";
      const pct = await walletDeadTokenPct(fetched.rows, tokens);
      if (pct !== null) deadTokenPct.push(pct);
      logWallet(wallet, verdict, { truncated: fetched.truncated, trades: m.trades, distinctTokens: m.distinctTokens, volumeUsd: m.volumeUsd, deadTokenPct: pct });
      options.onProgress?.({ probed, kept: keptAddresses.length, calls: counter.total() });
      const every = options.checkpointEvery ?? 10;
      if (options.onCheckpoint !== undefined && keptAddresses.length % every === 0) {
        options.onCheckpoint(buildArtifact(), keptAddresses.length);
      }
    }
    const reachedTarget = keptTarget !== undefined && keptAddresses.length >= keptTarget;
    if (aborted) stopReason = "aborted";
    else if (reachedTarget) stopReason = "kept-target";
    else stopReason = "candidates-exhausted";
  } catch (error) {
    const isCap = error instanceof SamplerCapReached || (error instanceof Error && error.name === "BudgetExceededError");
    if (!isCap) throw error;
    stoppedByCap = true;
    stopReason = "max-calls";
    if (error instanceof SamplerCapReached && error.kind === "daily-cap") stopReason = "daily-cap";
    if (error instanceof SamplerCapReached && error.kind === "cache-miss") stopReason = "cache-miss";
  }

  const artifact = buildArtifact();
  const stages = Object.entries(counter.byStage()).map(([stage, calls]) => ({ stage, calls }));

  return {
    artifact,
    log: { stopReason, stoppedByCap, totalCalls: counter.total(), stages, callsByEndpoint: counter.byEndpoint() },
    keptAddresses,
  };
}
