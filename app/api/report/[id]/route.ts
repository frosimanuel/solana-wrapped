import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { jobIdSchema } from "@/lib/api/schemas";
import { getCache } from "@/lib/cache";
import { reportKey } from "@/lib/report/constants";
import { defaultDeps, getJob, toPublicState } from "@/lib/report/job";
import { parseWalletAddress } from "@/lib/solana/address";

interface Context {
  readonly params: Promise<{ id: string }>;
}

/** `id` is a job id, or a wallet address to read a finished report straight from the cache. */
export async function GET(_request: Request, context: Context): Promise<Response> {
  try {
    const { id } = await context.params;
    const asAddress = parseWalletAddress(id);
    if (asAddress.ok) {
      const report = await getCache().get(reportKey(asAddress.address));
      if (report === null) return errorResponse(new ApiError("JOB_NOT_FOUND"));
      return Response.json({ status: "done", cached: true, report });
    }
    if (!jobIdSchema.safeParse(id).success) return errorResponse(new ApiError("JOB_NOT_FOUND"));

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
