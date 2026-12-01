import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { isDemoWallet } from "@/lib/api/breaker";
import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { jobIdSchema } from "@/lib/api/schemas";
import { defaultDeps, getJob, stepJob, toPublicState } from "@/lib/report/job";

// One step stays well under this; the limit is headroom for slow providers (hosting-limits doc).
export const maxDuration = 60;

interface Context {
  readonly params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: Context): Promise<Response> {
  try {
    const { id } = await context.params;
    if (!jobIdSchema.safeParse(id).success) return errorResponse(new ApiError("JOB_NOT_FOUND"));

    const deps = defaultDeps();
    const existing = await getJob(id, deps);
    if (existing === null) return errorResponse(new ApiError("JOB_NOT_FOUND"));

    if (!isDemoWallet(existing.address, deps.limits)) {
      const result = await checkRateLimit({
        cache: deps.cache,
        kind: "step",
        ip: clientIp(request),
        limit: deps.limits.stepsPerHour,
        now: deps.now(),
      });
      if (!result.allowed) throw new ApiError("RATE_LIMITED", undefined, result.retryAfterSeconds);
    }

    const state = await stepJob(id, deps);
    return Response.json(toPublicState(state));
  } catch (err) {
    return toErrorResponse(err);
  }
}
