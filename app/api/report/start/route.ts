import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { isDemoWallet } from "@/lib/api/breaker";
import { startReportBody } from "@/lib/api/schemas";
import { getCache } from "@/lib/cache";
import { readLimits } from "@/lib/report/constants";
import { defaultDeps, startJob } from "@/lib/report/job";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json().catch(() => null);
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
    if (!isDemoWallet(address, limits)) {
      const result = await checkRateLimit({
        cache: getCache(),
        kind: "start",
        ip: clientIp(request),
        limit: limits.startsPerHour,
        now: Date.now(),
      });
      if (!result.allowed) throw new ApiError("RATE_LIMITED", undefined, result.retryAfterSeconds);
    }

    const { jobId } = await startJob(address, defaultDeps());
    return Response.json({ jobId }, { status: 202 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
