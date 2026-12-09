import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { readJsonBody } from "@/lib/api/body";
import { startReportBody } from "@/lib/api/schemas";
import { getCache } from "@/lib/cache";
import { readLimits, reportKey } from "@/lib/report/constants";
import { demoJobId, loadDemoReport } from "@/lib/report/demo";
import { defaultDeps, startJob } from "@/lib/report/job";
import { hasProviderKeys } from "@/lib/report/keys";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await readJsonBody(request);
    const parsed = startReportBody.safeParse(body);
    if (!parsed.success) {
      const raw = typeof body === "object" && body !== null ? (body as { address?: unknown }).address : undefined;
      if (typeof raw === "string") {
        const result = parseWalletAddress(raw);
        const reason = result.ok ? "invalid" : result.reason;
        return errorResponse(new ApiError("INVALID_ADDRESS", describeAddressError(reason)));
      }
      return errorResponse(new ApiError("INVALID_INPUT"));
    }
    const address = parsed.data.address.trim();

    const limits = readLimits(process.env);
    if (loadDemoReport(address, limits) !== null) {
      return Response.json({ jobId: demoJobId(address) }, { status: 202 });
    }
    // D-035: a live job needs both provider keys. Refuse before the limiter, the breaker or a job exists. A wallet whose
    // finished report is already cached needs no provider, so it still goes through to startJob.
    if (!hasProviderKeys(process.env) && (await getCache().get(reportKey(address))) === null) {
      throw new ApiError("MISSING_KEY");
    }
    // A demo wallet whose fixture loaded was served above. Anything else, a demo address with a missing
    // fixture included, is an ordinary address: limiter, breaker and accounting all apply (HIGH-1).
    const result = await checkRateLimit({
      cache: getCache(),
      kind: "start",
      ip: clientIp(request),
      limit: limits.startsPerHour,
      now: Date.now(),
    });
    if (!result.allowed) throw new ApiError("RATE_LIMITED", undefined, result.retryAfterSeconds);

    const { jobId } = await startJob(address, defaultDeps(), { startCharge: result.key });
    return Response.json({ jobId }, { status: 202 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
