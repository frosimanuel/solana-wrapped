import "server-only";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { isDemoWallet } from "@/lib/api/breaker";
import { emptyDiagnostics } from "./diagnostics";
import type { Cache } from "@/lib/cache/types";
import { JOB_TTL_SECONDS, REPORT_TTL_SECONDS, STAGE_NAMES, jobKey, reportKey, type ReportLimits } from "./constants";
import { MIN_SAMPLE_SIZE } from "./percentile/constants";
import { reportSchema, type PublicJobState, type Report } from "./types";

/**
 * D-014: DEMO_WALLETS are served from committed reports under fixtures/report/<address>.json in every cache mode,
 * including Vercel memory mode where jobs are unavailable. Nothing here touches the cache or a provider.
 */
export const DEMO_REPORT_DIR = "fixtures/report";

const SAFE_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function reportDir(env: Readonly<Record<string, string | undefined>>): string {
  const override = env.DEMO_REPORT_DIR;
  return path.resolve(process.cwd(), override !== undefined && override !== "" ? override : DEMO_REPORT_DIR);
}

/** Deterministic uuid for a demo wallet, so GET /api/report/[id] needs no stored job. */
export function demoJobId(address: string): string {
  return stableUuid(`demo-report:${address}`);
}

/** Deterministic uuid for a finished report that was read straight from the cache, so sharing needs no new start. */
export function cachedJobId(address: string): string {
  return stableUuid(`cached-report:${address}`);
}

/**
 * Make a done job record for a finished report so POST /api/share can take its jobId. Best effort.
 * Writes nothing while the job record exists, so reads inside a JOB_TTL window spend no cache writes. When the
 * record is missing (the first read in a day), it re-sets the report once, which restarts its 7-day TTL
 * (D-014 "refreshed on access"), and recreates the record.
 */
export async function ensureDoneJob(cache: Cache, address: string, jobId: string, report: Report, now: number): Promise<void> {
  try {
    if ((await cache.get(jobKey(jobId))) !== null) return;
    await cache.set(reportKey(address), report, REPORT_TTL_SECONDS);
    await cache.set(jobKey(jobId), { ...demoJobState(address, now), jobId }, JOB_TTL_SECONDS);
  } catch {
    // Sharing is optional; reading the report must not fail because the cache is unavailable.
  }
}

function stableUuid(seed: string): string {
  const hex = createHash("sha256").update(seed).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/**
 * D-014, same rule the fresh path applies in stages/assemble.ts (hidePlaceholderPercentile, set in stages/pipeline.ts):
 * in production a percentile ranked against the placeholder sample is never shown. Baked reports skip the pipeline,
 * so the rule runs here at load time. A real-method sample under MIN_SAMPLE_SIZE is hidden too (spec: sample too small).
 * Hidden means the same as fresh: section.hidden = true, percentileBars = [], percentileCollectedAt dropped.
 */
export function hideUnrealPercentile(report: Report, env: Readonly<Record<string, string | undefined>>): Report {
  const enforce = env.NODE_ENV === "production" && env.ALLOW_PLACEHOLDER_PERCENTILE !== "1";
  if (!enforce) return report;
  const isUnreal = (s: Report["sections"][number]): boolean =>
    s.kind === "percentile" && (s.placeholder === true || s.method === "placeholder" || s.sampleSize < MIN_SAMPLE_SIZE);
  if (!report.sections.some(isUnreal)) return report;
  const sections = report.sections.map((s) => (isUnreal(s) && s.kind === "percentile" ? { ...s, hidden: true } : s));
  if (report.extras === undefined) return { ...report, sections };
  return { ...report, sections, extras: { ...report.extras, percentileBars: [], percentileCollectedAt: undefined } };
}

/** The committed report for a demo wallet, or null (not a demo wallet, no file, or an invalid file). */
export function loadDemoReport(
  address: string,
  limits: ReportLimits,
  env: Readonly<Record<string, string | undefined>> = process.env,
): Report | null {
  if (!isDemoWallet(address, limits)) return null;
  if (!SAFE_ADDRESS.test(address)) return null;
  const file = path.join(reportDir(env), `${address}.json`);
  if (!existsSync(file)) return null;
  try {
    const parsed = reportSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
    return parsed.success ? hideUnrealPercentile(parsed.data, env) : null;
  } catch {
    return null;
  }
}

/** The demo wallet a job id belongs to, when its report file exists. */
export function findDemoByJobId(
  jobId: string,
  limits: ReportLimits,
  env: Readonly<Record<string, string | undefined>> = process.env,
): { readonly address: string; readonly report: Report } | null {
  for (const address of limits.demoWallets) {
    if (demoJobId(address) !== jobId) continue;
    const report = loadDemoReport(address, limits, env);
    if (report !== null) return { address, report };
  }
  return null;
}

export function demoJobState(address: string, now: number): PublicJobState {
  return {
    jobId: demoJobId(address),
    address,
    status: "done",
    nextStage: STAGE_NAMES.length,
    progress: { done: STAGE_NAMES.length, total: STAGE_NAMES.length, current: null, stage: null },
    diagnostics: emptyDiagnostics(),
    cached: true,
    createdAt: now,
    updatedAt: now,
  };
}
