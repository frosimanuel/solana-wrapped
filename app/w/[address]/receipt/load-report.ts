import "server-only";
import { getCache } from "@/lib/cache";
import { readLimits, reportKey } from "@/lib/report/constants";
import { loadDemoReport } from "@/lib/report/demo";
import { reportSchema, type Report } from "@/lib/report/types";

/**
 * A baked demo report from disk, else the cached report: the same read the receipt download does
 * (app/api/receipt/[address]/route.ts on receipt/surface). Read-only: no provider call, no cache write, no job.
 */
export async function findReceiptReport(address: string): Promise<Report | null> {
  const demo = loadDemoReport(address, readLimits(process.env));
  if (demo !== null) return demo;
  const cached = await getCache().get(reportKey(address));
  if (cached === null) return null;
  const parsed = reportSchema.safeParse(cached);
  return parsed.success ? parsed.data : null;
}
