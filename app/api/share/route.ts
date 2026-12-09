import { createHash, randomBytes } from "node:crypto";
import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { readJsonBody } from "@/lib/api/body";
import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { shareBody } from "@/lib/api/schemas";
import { buildSharePayload } from "@/lib/api/share-card";
import { getCache, getCacheMode, isVercelEnv } from "@/lib/cache";
import { SHARE_LIMIT_PER_HOUR, SHARE_TTL_SECONDS, reportKey, shareKey } from "@/lib/report/constants";
import { getJob } from "@/lib/report/job";
import { reportSchema } from "@/lib/report/types";

/**
 * R2-05: the share id a report already has. Keyed by the report's address and generation time (one finished report),
 * hashed so the key holds no address. Lives as long as the share it points at.
 */
function reportShareKey(address: string, generatedAt: string): string {
  const digest = createHash("sha256").update(`${address}|${generatedAt}`).digest("base64url");
  return `share-of:${digest}`;
}

function isShareId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,32}$/.test(value);
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await readJsonBody(request);
    const parsed = shareBody.safeParse(body);
    if (!parsed.success) return errorResponse(new ApiError("INVALID_INPUT"));

    // Sharing needs the shared cache; on Vercel without Redis the UI falls back to download-only (plan 5.6).
    const sharingOff = isVercelEnv(process.env) && getCacheMode() !== "redis";
    if (sharingOff) {
      return errorResponse(new ApiError("CACHE_UNAVAILABLE", "Sharing is off on this deployment. You can still download the card."));
    }

    const cache = getCache();
    const limited = await checkRateLimit({
      cache,
      kind: "share",
      ip: clientIp(request),
      limit: SHARE_LIMIT_PER_HOUR,
      now: Date.now(),
    });
    if (!limited.allowed) throw new ApiError("RATE_LIMITED", undefined, limited.retryAfterSeconds);

    const job = await getJob(parsed.data.jobId);
    if (job === null) return errorResponse(new ApiError("JOB_NOT_FOUND"));
    if (job.status !== "done") return errorResponse(new ApiError("REPORT_NOT_READY"));

    const stored = await cache.get(reportKey(job.address));
    const report = reportSchema.safeParse(stored);
    if (!report.success) return errorResponse(new ApiError("REPORT_NOT_READY"));

    // Idempotent per report: a second share of the same report gets the same id (and a fresh 90 days), never a new
    // link. The rate limit above still counts every call.
    const indexKey = reportShareKey(report.data.address, report.data.generatedAt);
    const known: unknown = await cache.get(indexKey);
    const isKnownLive = isShareId(known) && (await cache.get(shareKey(known))) !== null;
    const shareId = isKnownLive ? known : randomBytes(9).toString("base64url");
    await cache.set(shareKey(shareId), buildSharePayload(report.data, Date.now()), SHARE_TTL_SECONDS);
    await cache.set(indexKey, shareId, SHARE_TTL_SECONDS);
    return Response.json({ shareId });
  } catch (err) {
    return toErrorResponse(err);
  }
}
