// Live smoke. Runs only with SMOKE_LIVE=1 and SMOKE_ADDRESS. Spends real credits. Never prints keys.
// Runs the real report pipeline over a throwaway memory cache, one step at a time, and prints per-step
// wall time and call deltas. SMOKE_OUT (optional) is a directory that receives <address>.state.json
// (stage outputs, for hand checks) and <address>.report.json.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createMemoryCache } from "../lib/cache/memory";
import { DEFAULT_LIMITS, reportKey } from "../lib/report/constants";
import { getJob, startJob, stepJob, type JobDeps } from "../lib/report/job";
import { createStages } from "../lib/report/stages/pipeline";
import { parseWalletAddress } from "../lib/solana/address";

const MAX_STEPS = 400;

async function main(): Promise<number> {
  const parsed = parseWalletAddress(process.env.SMOKE_ADDRESS ?? "");
  if (!parsed.ok) {
    console.error(`SMOKE_ADDRESS invalid (${parsed.reason})`);
    return 2;
  }
  if (process.env.SMOKE_LIVE !== "1") {
    console.log("skipped (no SMOKE_LIVE)");
    return 1;
  }
  const address = process.env.SMOKE_ADDRESS ?? "";
  const cache = createMemoryCache();
  const deps: JobDeps = {
    cache,
    mode: "memory",
    env: process.env,
    now: Date.now,
    stages: createStages(),
    limits: DEFAULT_LIMITS,
    ensureReady: async () => undefined,
  };
  const startedAt = new Date();
  console.log(`start ${startedAt.toISOString()}`);
  const { jobId } = await startJob(address, deps);
  let state = await getJob(jobId, deps);
  let steps = 0;
  let prevCg = 0;
  let prevHe = 0;
  while (steps < MAX_STEPS && state?.status === "running") {
    const t0 = Date.now();
    state = await stepJob(jobId, deps);
    steps += 1;
    const cg = state.diagnostics.calls.coingecko;
    const he = state.diagnostics.calls.helius;
    const stage = state.progress.stage ?? "-";
    console.log(
      `step ${steps} stage=${stage} nextStage=${state.nextStage} status=${state.status} ms=${Date.now() - t0} ` +
        `cgCalls+${cg - prevCg} heCalls+${he - prevHe} counts=${JSON.stringify(state.progress.counts ?? {})}`,
    );
    prevCg = cg;
    prevHe = he;
  }
  const endedAt = new Date();
  console.log(`end ${endedAt.toISOString()} wallMs=${endedAt.getTime() - startedAt.getTime()} steps=${steps}`);
  if (state === null) {
    console.error("job vanished");
    return 1;
  }
  console.log(`final status=${state.status} error=${JSON.stringify(state.error ?? null)}`);
  console.log(`diagnostics ${JSON.stringify(state.diagnostics)}`);
  const outDir = process.env.SMOKE_OUT;
  if (outDir !== undefined && outDir !== "") {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, `${address}.state.json`), JSON.stringify(state, null, 1));
    // Debug dump for hand checks; the key format mirrors blobKey() in lib/report/stages/pipeline.ts.
    const events = await cache.get(`job:${jobId}:events`);
    writeFileSync(path.join(outDir, `${address}.events.json`), JSON.stringify(events, null, 1));
    const report = await cache.get(reportKey(address));
    writeFileSync(path.join(outDir, `${address}.report.json`), JSON.stringify(report, null, 1));
  }
  return state.status === "done" ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(err instanceof Error ? `${err.name}: ${err.message}` : "unknown error");
    process.exit(1);
  },
);
