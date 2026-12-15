import { getCache } from "@/lib/cache";
import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { LEGACY_SOL_TLD, SNS_TLD, parseSnsName } from "@/lib/solana/sns";
import { createSnsRpc, snsRpcUrl } from "@/lib/solana/sns-rpc";
import { RESOLVE_TIMEOUT_MS, SNS_LIMIT_PER_HOUR, resolveNameCached } from "@/lib/solana/sns-service";

/**
 * `GET /api/sns/resolve?name=toly.sns` → the wallet an SNS name points at, read from mainnet (see lib/solana/sns.ts).
 * A typed `.sol` is looked up as its `.sns` twin (SNS moved every existing `.sol` name to `.sns` in 2026) and the
 * answer says so with `moved: true`, so the landing can tell the person instead of silently swapping the name.
 */
export async function GET(request: Request): Promise<Response> {
  const raw = new URL(request.url).searchParams.get("name") ?? "";
  const parsed = parseSnsName(raw);
  if (!parsed.ok) return Response.json({ kind: "invalid" }, { status: 400 });

  const cache = getCache();
  try {
    const limited = await checkRateLimit({ cache, kind: "sns", ip: clientIp(request), limit: SNS_LIMIT_PER_HOUR, now: Date.now() });
    if (!limited.allowed) {
      return Response.json({ kind: "busy" }, { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } });
    }
  } catch {
    // A cache outage should not block a name lookup; the RPC budget per lookup still bounds the cost.
  }

  const moved = parsed.typedTld === LEGACY_SOL_TLD;
  const typed = `${parsed.label}${parsed.typedTld}`;
  try {
    const rpc = createSnsRpc({ url: snsRpcUrl(process.env), signal: AbortSignal.timeout(RESOLVE_TIMEOUT_MS) });
    const result = await resolveNameCached({ cache, rpc }, parsed.label);
    const body = { ...result, typed, moved, name: `${parsed.label}${SNS_TLD}` };
    if (result.kind === "found") return Response.json(body, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } });
    if (result.kind === "not-found") return Response.json(body, { status: 404 });
    return Response.json(body, { status: 422 });
  } catch {
    return Response.json({ kind: "error", typed, moved }, { status: 502 });
  }
}
