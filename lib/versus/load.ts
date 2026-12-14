import "server-only";
import { getCache } from "@/lib/cache";
import { readLimits, reportKey } from "@/lib/report/constants";
import { hideUnrealPercentile, loadDemoReport } from "@/lib/report/demo";
import { reportSchema, type Report } from "@/lib/report/types";

/**
 * A finished report without starting a job: the committed demo report, else the cached one, else null. Never calls a
 * provider and never spends budget, so the versus share image can be rendered for any URL.
 */
export async function loadFinishedReport(address: string, env: Readonly<Record<string, string | undefined>> = process.env): Promise<Report | null> {
  const demo = loadDemoReport(address, readLimits(env), env);
  if (demo !== null) return demo;
  try {
    const cached: unknown = await getCache().get(reportKey(address));
    if (cached === null) return null;
    const parsed = reportSchema.safeParse(cached);
    return parsed.success ? hideUnrealPercentile(parsed.data, env) : null;
  } catch {
    return null;
  }
}
