import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { jobIdSchema } from "@/lib/api/schemas";
import { getCache } from "@/lib/cache";
import { readLimits, reportKey } from "@/lib/report/constants";
import { cachedJobId, demoJobId, demoJobState, ensureDoneJob, findDemoByJobId, loadDemoReport } from "@/lib/report/demo";
import { defaultDeps, getJob, toPublicState } from "@/lib/report/job";
import { reportSchema } from "@/lib/report/types";
import { parseWalletAddress } from "@/lib/solana/address";

interface Context {
  readonly params: Promise<{ id: string }>;
}

/** `id` is a job id, or a wallet address to read a finished report straight from the cache. */
export async function GET(_request: Request, context: Context): Promise<Response> {
  try {
    const { id } = await context.params;
    const asAddress = parseWalletAddress(id);
    const limits = readLimits(process.env);
    if (asAddress.ok) {
      const demo = loadDemoReport(asAddress.address, limits);
      if (demo !== null) {
        const jobId = demoJobId(asAddress.address);
        await ensureDoneJob(getCache(), asAddress.address, jobId, demo, Date.now());
        return Response.json({ status: "done", cached: true, jobId, report: demo });
      }
      const cached = await getCache().get(reportKey(asAddress.address));
      if (cached === null) return errorResponse(new ApiError("JOB_NOT_FOUND"));
      // An invalid cached report is as good as none: answering it would hand /api/share a jobId it cannot serve.
      const parsed = reportSchema.safeParse(cached);
      if (!parsed.success) return errorResponse(new ApiError("JOB_NOT_FOUND"));
      const jobId = cachedJobId(asAddress.address);
      // Writes only while the job record is missing, at most once per JOB_TTL window; that one write also
      // restarts the report's 7-day TTL (D-014). Every other read spends no cache write.
      await ensureDoneJob(getCache(), asAddress.address, jobId, parsed.data, Date.now());
      return Response.json({ status: "done", cached: true, jobId, report: parsed.data });
    }
    if (!jobIdSchema.safeParse(id).success) return errorResponse(new ApiError("JOB_NOT_FOUND"));

    const demoJob = findDemoByJobId(id, limits);
    if (demoJob !== null) {
      await ensureDoneJob(getCache(), demoJob.address, id, demoJob.report, Date.now());
      return Response.json({ ...demoJobState(demoJob.address, Date.now()), report: demoJob.report });
    }

    const deps = defaultDeps();
    const state = await getJob(id, deps);
    if (state === null) return errorResponse(new ApiError("JOB_NOT_FOUND"));
    if (state.status !== "done") return Response.json(toPublicState(state));
    const report = await deps.cache.get(reportKey(state.address));
    return Response.json({ ...toPublicState(state), ...(report === null ? {} : { report }) });
  } catch (err) {
    return toErrorResponse(err);
  }
}
