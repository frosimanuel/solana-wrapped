// Percentile sampler CLI. Dry run by default: reads committed fixtures, prints the call plan, makes zero network calls.
// The real run (SAMPLE_LIVE=1 + COINGECKO_API_KEY) belongs on the AWS dev server after plan review (D-005).
// Usage: tsx scripts/sample-wallets.ts [--out path] [--max-calls n] [--as-of YYYY-MM-DD]
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { TOKEN_CALL_CAP, SAMPLE_CALL_CAP } from "../lib/report/percentile/constants";
import {
  budgetPlan,
  buildWindows,
  createFixtureApi,
  createLiveApi,
  DEFAULT_PLAN,
  runSampler,
  withCache,
} from "../lib/report/percentile/sampler";

export interface CliDeps {
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly fetchImpl?: (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
  readonly write: (line: string) => void;
}

const DEFAULT_AS_OF = "2026-12-01";

function argValue(argv: readonly string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

function gitSha(): string {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}

export async function main(argv: readonly string[], deps: CliDeps): Promise<number> {
  const live = deps.env.SAMPLE_LIVE === "1";
  const asOf = argValue(argv, "--as-of") ?? DEFAULT_AS_OF;
  const plan = budgetPlan(DEFAULT_PLAN);
  const maxCallsArg = argValue(argv, "--max-calls");
  const maxCalls = maxCallsArg === undefined ? plan.total : Number(maxCallsArg);
  if (!Number.isInteger(maxCalls) || maxCalls <= 0) {
    deps.write("--max-calls must be a positive integer");
    return 1;
  }
  const defaultOut = live ? "data/percentile-sample.json" : "data/cache/percentile-sample.dry-run.json";
  const out = argValue(argv, "--out") ?? defaultOut;

  let apiKey = "";
  if (live) {
    apiKey = deps.env.COINGECKO_API_KEY ?? "";
    if (apiKey === "") {
      deps.write("SAMPLE_LIVE=1 requires COINGECKO_API_KEY in the environment (never printed).");
      return 1;
    }
  }

  deps.write(live ? "LIVE RUN" : "DRY RUN (fixtures, 0 network calls)");
  deps.write(`as of ${asOf}; per-wallet cap ${SAMPLE_CALL_CAP}; token cap ${TOKEN_CALL_CAP}; --max-calls ${maxCalls}`);
  deps.write("Budget plan (max case, spec section 5):");
  for (const s of plan.stages) deps.write(`  ${s.stage.padEnd(18)} ${String(s.maxCalls).padStart(7)}  ${s.basis}`);
  deps.write(`  ${"TOTAL".padEnd(18)} ${plan.total.toLocaleString("en-US").padStart(7)}  about ${Math.round(plan.seconds / 60)} min at 3 rps`);

  const windows = buildWindows(asOf);
  const base = live ? createLiveApi(apiKey, maxCalls, deps.fetchImpl) : createFixtureApi(windows[0]!.from);
  const cacheStore = new Map<string, string>();
  const api = withCache(base, cacheStore);

  const result = await runSampler(api, {
    asOf,
    mix: DEFAULT_PLAN.mix,
    pagesPerPool: DEFAULT_PLAN.pagesPerPool,
    targetCandidates: DEFAULT_PLAN.targetCandidates,
    seedCallCap: DEFAULT_PLAN.seedCallCap,
    maxCalls,
    walletCallCap: SAMPLE_CALL_CAP,
    tokenCallCap: TOKEN_CALL_CAP,
    scriptGitSha: gitSha(),
    method: live ? "coingecko-wallet-trades-v1" : "dry-run-fixtures",
    generatedAt: new Date().toISOString().slice(0, 10),
    onProgress: (p) => {
      if (p.kept % 50 === 0) deps.write(`progress: probed ${p.probed}, kept ${p.kept}, calls ${p.calls}`);
    },
  });

  mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  writeFileSync(out, `${JSON.stringify(result.artifact, null, 2)}\n`);
  const logPath = `${out}.log.json`;
  const log = {
    mode: live ? "live" : "dry-run",
    networkCalls: live ? result.log.totalCalls : 0,
    simulatedCalls: live ? 0 : result.log.totalCalls,
    stoppedByCap: result.log.stoppedByCap,
    maxCalls,
    stages: result.log.stages,
    callsByEndpoint: result.log.callsByEndpoint,
    counts: result.artifact.counts,
  };
  writeFileSync(logPath, `${JSON.stringify(log, null, 2)}\n`);

  deps.write(`${log.networkCalls} network calls, ${log.simulatedCalls} simulated; stopped by cap: ${log.stoppedByCap}`);
  deps.write(`sample size ${result.artifact.sampleSize}; artifact ${out}; log ${logPath}`);
  return 0;
}

const isDirectRun = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main(process.argv.slice(2), { env: process.env, write: (l) => console.log(l) }).then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : "sampler failed");
      process.exit(1);
    },
  );
}
