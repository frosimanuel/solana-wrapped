// Percentile sampler CLI. Dry run by default: reads committed fixtures, prints the call plan, makes zero network calls.
// The real run (SAMPLE_LIVE=1 + COINGECKO_API_KEY) belongs on the AWS dev server after plan review (D-005).
// Usage: tsx scripts/sample-wallets.ts [--out path] [--max-calls n] [--as-of YYYY-MM-DD]
//          [--target kept-wallets] [--candidates n] [--wallet-log path.jsonl]
//          [--offline] [--cache-dir dir] [--daily-cap n | SAMPLE_DAILY_CAP=n] [--rps n]
// Live runs are resumable: every request is cached on disk under --cache-dir (default data/cache/sampler), so a
// restart re-spends nothing, and a per-UTC-day call ledger in the same directory enforces the daily cap.
import { execSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TOKEN_CALL_CAP, SAMPLE_CALL_CAP } from "../lib/report/percentile/constants";
import {
  budgetPlan,
  buildWindows,
  createCallLedger,
  createDiskStore,
  createFixtureApi,
  createLedgerFetch,
  createLiveApi,
  DEFAULT_PLAN,
  runSampler,
  SamplerCapReached,
  writeFileAtomic,
  withCache,
  type CgSampleApi,
  type KvStore,
  type WalletLogLine,
} from "../lib/report/percentile/sampler";

export interface CliDeps {
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly fetchImpl?: (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
  readonly write: (line: string) => void;
  /** Aborts the run cleanly (SIGINT and SIGTERM in the direct run): the current wallet finishes, the artifact is written. */
  readonly signal?: AbortSignal;
}

/** Offline mode: any request that is not already in the cache ends the run with stop reason "cache-miss". */
function createOfflineApi(): CgSampleApi {
  function miss(): never {
    throw new SamplerCapReached(0, "cache-miss");
  }
  return { listPools: miss, poolTradeAddresses: miss, walletTrades: miss, tokenOhlcvDay: miss };
}

function readLoggedWallets(file: string): Set<string> {
  const seen = new Set<string>();
  if (!existsSync(file)) return seen;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const wallet = (JSON.parse(line) as { wallet?: unknown }).wallet;
      if (typeof wallet === "string") seen.add(wallet);
    } catch {
      // A torn last line from a kill is skipped.
    }
  }
  return seen;
}

const DEFAULT_AS_OF = "2026-12-01";
const DEFAULT_CACHE_DIR = "data/cache/sampler";
/** Candidates per kept wallet when only `--target` is given: the plan assumes a third survive the bot probe. */
const CANDIDATES_PER_KEPT = 3;

function argValue(argv: readonly string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

function positiveInt(raw: string | undefined): number | null | undefined {
  if (raw === undefined) return undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function gitSha(): string {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}

export async function main(argv: readonly string[], deps: CliDeps): Promise<number> {
  const offline = argv.includes("--offline");
  const live = deps.env.SAMPLE_LIVE === "1" && !offline;
  const asOf = argValue(argv, "--as-of") ?? DEFAULT_AS_OF;
  const plan = budgetPlan(DEFAULT_PLAN);
  const maxCallsArg = argValue(argv, "--max-calls");
  const maxCalls = maxCallsArg === undefined ? plan.total : Number(maxCallsArg);
  if (!Number.isInteger(maxCalls) || maxCalls <= 0) {
    deps.write("--max-calls must be a positive integer");
    return 1;
  }
  const target = positiveInt(argValue(argv, "--target"));
  if (target === null) {
    deps.write("--target must be a positive integer (kept wallets, for example 300, 500 or 1000)");
    return 1;
  }
  const candidatesArg = positiveInt(argValue(argv, "--candidates"));
  if (candidatesArg === null) {
    deps.write("--candidates must be a positive integer");
    return 1;
  }
  const rps = positiveInt(argValue(argv, "--rps"));
  if (rps === null) {
    deps.write("--rps must be a positive integer");
    return 1;
  }
  const dailyCap = positiveInt(argValue(argv, "--daily-cap") ?? deps.env.SAMPLE_DAILY_CAP);
  if (dailyCap === null) {
    deps.write("--daily-cap / SAMPLE_DAILY_CAP must be a positive integer");
    return 1;
  }
  const cacheDirArg = argValue(argv, "--cache-dir");
  const cacheDir = cacheDirArg ?? (live || offline ? DEFAULT_CACHE_DIR : undefined);
  const walletLogPath = argValue(argv, "--wallet-log");
  const defaultOut = live || offline ? "data/percentile-sample.json" : "data/cache/percentile-sample.dry-run.json";
  const out = argValue(argv, "--out") ?? defaultOut;

  let apiKey = "";
  if (live) {
    apiKey = deps.env.COINGECKO_API_KEY ?? "";
    if (apiKey === "") {
      deps.write("SAMPLE_LIVE=1 requires COINGECKO_API_KEY in the environment (never printed).");
      return 1;
    }
  }

  if (live && dailyCap === undefined) {
    deps.write("A live run needs a daily call cap: set SAMPLE_DAILY_CAP=<calls> or --daily-cap <calls> (quota minus other use; the judging week keeps its headroom).");
    return 1;
  }

  let modeLabel = "DRY RUN (fixtures, 0 network calls)";
  if (live) modeLabel = "LIVE RUN";
  if (offline) modeLabel = "OFFLINE REPLAY (cache only, 0 network calls)";
  deps.write(modeLabel);
  deps.write(`as of ${asOf}; per-wallet cap ${SAMPLE_CALL_CAP}; token cap ${TOKEN_CALL_CAP}; --max-calls ${maxCalls}`);
  deps.write("Budget plan (max case, spec section 5):");
  for (const s of plan.stages) deps.write(`  ${s.stage.padEnd(18)} ${String(s.maxCalls).padStart(7)}  ${s.basis}`);
  deps.write(`  ${"TOTAL".padEnd(18)} ${plan.total.toLocaleString("en-US").padStart(7)}  about ${Math.round(plan.seconds / 60)} min at 3 rps`);

  const windows = buildWindows(asOf);
  const ledger =
    live && dailyCap !== undefined && cacheDir !== undefined ? createCallLedger({ dir: cacheDir, dailyCap }) : undefined;
  const innerFetch = deps.fetchImpl ?? ((input: string | URL | Request, init?: RequestInit) => fetch(input, init));
  const countedFetch = ledger === undefined ? innerFetch : createLedgerFetch(innerFetch, ledger);
  let base: CgSampleApi;
  if (offline) base = createOfflineApi();
  else if (live) base = createLiveApi(apiKey, maxCalls, countedFetch, rps);
  else base = createFixtureApi(windows[0]!.from);
  const memory = new Map<string, string>();
  const cacheStore: KvStore = cacheDir === undefined ? memory : createDiskStore(cacheDir);
  const api = withCache(base, cacheStore);
  if (ledger !== undefined) deps.write(`daily cap ${ledger.dailyCap} calls (UTC day), already used today ${ledger.usedToday()}; cache ${cacheDir}`);
  // The wallet log is append-only: never truncated, and a replayed wallet that is already in it is not logged twice.
  const loggedWallets = walletLogPath === undefined ? new Set<string>() : readLoggedWallets(walletLogPath);
  if (walletLogPath !== undefined) mkdirSync(path.dirname(path.resolve(walletLogPath)), { recursive: true });
  function onWallet(line: WalletLogLine): void {
    if (walletLogPath === undefined || loggedWallets.has(line.wallet)) return;
    loggedWallets.add(line.wallet);
    appendFileSync(walletLogPath, `${JSON.stringify(line)}\n`);
  }
  const targetCandidates = candidatesArg ?? (target === undefined ? DEFAULT_PLAN.targetCandidates : target * CANDIDATES_PER_KEPT);

  const result = await runSampler(api, {
    asOf,
    mix: DEFAULT_PLAN.mix,
    pagesPerPool: DEFAULT_PLAN.pagesPerPool,
    targetCandidates,
    keptTarget: target,
    onWallet,
    seedCallCap: DEFAULT_PLAN.seedCallCap,
    maxCalls,
    walletCallCap: SAMPLE_CALL_CAP,
    tokenCallCap: TOKEN_CALL_CAP,
    scriptGitSha: gitSha(),
    method: live || offline ? "coingecko-wallet-trades-v1" : "dry-run-fixtures",
    generatedAt: new Date().toISOString().slice(0, 10),
    signal: deps.signal,
    onCheckpoint: (artifact, kept) => {
      writeFileAtomic(out, `${JSON.stringify(artifact, null, 2)}\n`);
      deps.write(`checkpoint: kept ${kept}; artifact ${out}`);
    },
    onProgress: (p) => {
      if (p.kept % 50 === 0) deps.write(`progress: probed ${p.probed}, kept ${p.kept}, calls ${p.calls}`);
    },
  });

  writeFileAtomic(out, `${JSON.stringify(result.artifact, null, 2)}\n`);
  const logPath = `${out}.log.json`;
  let modeLabelShort = "dry-run";
  if (live) modeLabelShort = "live";
  if (offline) modeLabelShort = "offline";
  const log = {
    mode: modeLabelShort,
    networkCalls: live ? result.log.totalCalls : 0,
    simulatedCalls: live || offline ? 0 : result.log.totalCalls,
    stoppedByCap: result.log.stoppedByCap,
    stopReason: result.log.stopReason,
    targetKept: target ?? null,
    targetCandidates,
    dailyCap: ledger?.dailyCap ?? null,
    dailyUsedAfter: ledger?.usedToday() ?? null,
    maxCalls,
    stages: result.log.stages,
    callsByEndpoint: result.log.callsByEndpoint,
    counts: result.artifact.counts,
  };
  writeFileAtomic(logPath, `${JSON.stringify(log, null, 2)}\n`);

  deps.write(`${log.networkCalls} network calls, ${log.simulatedCalls} simulated; stopped by cap: ${log.stoppedByCap}`);
  deps.write(`sample size ${result.artifact.sampleSize}; artifact ${out}; log ${logPath}`);
  return 0;
}

const isDirectRun = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const controller = new AbortController();
  function onSignal(name: string): void {
    if (controller.signal.aborted) process.exit(130);
    console.log(`${name} received: finishing the current wallet, then writing the artifact (send again to force quit)`);
    controller.abort();
  }
  process.on("SIGINT", () => onSignal("SIGINT"));
  process.on("SIGTERM", () => onSignal("SIGTERM"));
  main(process.argv.slice(2), { env: process.env, write: (l) => console.log(l), signal: controller.signal }).then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : "sampler failed");
      process.exit(1);
    },
  );
}
