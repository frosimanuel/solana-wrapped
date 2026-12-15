import { getCache } from "@/lib/cache";
import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { isWalletAddress } from "@/lib/solana/sns";
import { createSnsRpc, snsRpcUrl } from "@/lib/solana/sns-rpc";
import { PRIMARY_TIMEOUT_MS, SNS_LIMIT_PER_HOUR, primaryNameCached } from "@/lib/solana/sns-service";

interface Context {
  readonly params: Promise<{ address: string }>;
}

const NO_NAME = { name: null } as const;
const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * `GET /api/sns/primary/<address>` → `{ name: "toly.sns" }` or `{ name: null }`. Display only: every failure (bad
 * address, rate limit, slow or failing RPC) answers 200 with `name: null`, so the deck never waits on or breaks over it.
 */
export async function GET(request: Request, context: Context): Promise<Response> {
  const { address } = await context.params;
  if (!isWalletAddress(address)) return Response.json(NO_NAME, { headers: NO_STORE });
  const cache = getCache();
  try {
    const limited = await checkRateLimit({ cache, kind: "sns", ip: clientIp(request), limit: SNS_LIMIT_PER_HOUR, now: Date.now() });
    if (!limited.allowed) return Response.json(NO_NAME, { headers: NO_STORE });
  } catch {
    // Cache outage: carry on to the chain.
  }
  try {
    const rpc = createSnsRpc({ url: snsRpcUrl(process.env), signal: AbortSignal.timeout(PRIMARY_TIMEOUT_MS) });
    const name = await primaryNameCached({ cache, rpc }, address);
    return Response.json({ name }, { headers: { "Cache-Control": "public, max-age=600, s-maxage=21600" } });
  } catch {
    return Response.json(NO_NAME, { headers: NO_STORE });
  }
}
