import { checkRateLimit, clientIp } from "@/lib/api/rate-limit";
import { getCache } from "@/lib/cache";
import {
  errorOf,
  handleBody,
  JSONRPC_INTERNAL_ERROR,
  JSONRPC_INVALID_REQUEST,
  JSONRPC_PARSE_ERROR,
  JSONRPC_RATE_LIMITED,
  type JsonRpcResponse,
} from "@/lib/mcp/protocol";
import { mcpServerSpec } from "@/lib/mcp/tools";
import { MCP_LIMIT_PER_HOUR } from "@/lib/report/constants";

/**
 * /api/mcp: a remote MCP server (Streamable HTTP, stateless, JSON answers, no auth) over the reports that already exist.
 * Read-only: it never starts a report job and never calls CoinGecko or Helius (lib/mcp/tools.ts).
 *
 *   claude mcp add --transport http solana-wrapped https://<host>/api/mcp
 */
export const dynamic = "force-dynamic";

/** MCP requests are small (initialize is the biggest); anything larger is not one. */
const MAX_MCP_BODY_BYTES = 16 * 1024;

/** No cookies and no credentials are read, so any origin may call it (browser clients such as the MCP Inspector). */
const CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
};

function jsonRpcResponse(body: JsonRpcResponse | JsonRpcResponse[], status = 200, extra: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...CORS_HEADERS, ...extra } });
}

async function readBody(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  const tooBig = errorOf(null, JSONRPC_INVALID_REQUEST, "The request body is too large for an MCP message.");
  if (Number.isFinite(declared) && declared > MAX_MCP_BODY_BYTES) return { ok: false, response: jsonRpcResponse(tooBig, 413) };
  const text = await request.text().catch(() => null);
  if (text === null) return { ok: false, response: jsonRpcResponse(errorOf(null, JSONRPC_PARSE_ERROR, "Could not read the body."), 400) };
  if (new TextEncoder().encode(text).length > MAX_MCP_BODY_BYTES) return { ok: false, response: jsonRpcResponse(tooBig, 413) };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: jsonRpcResponse(errorOf(null, JSONRPC_PARSE_ERROR, "The body is not valid JSON."), 400) };
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const limited = await checkRateLimit({
      cache: getCache(),
      kind: "mcp",
      ip: clientIp(request),
      limit: MCP_LIMIT_PER_HOUR,
      now: Date.now(),
    });
    if (!limited.allowed) {
      const message = `Too many requests from your connection (${MCP_LIMIT_PER_HOUR} per hour). Try again in ${limited.retryAfterSeconds} seconds.`;
      return jsonRpcResponse(errorOf(null, JSONRPC_RATE_LIMITED, message), 429, { "Retry-After": String(limited.retryAfterSeconds) });
    }
  } catch {
    return jsonRpcResponse(errorOf(null, JSONRPC_INTERNAL_ERROR, "The service is busy right now. Please try again in a minute."), 503);
  }

  const body = await readBody(request);
  if (!body.ok) return body.response;
  const answer = await handleBody(mcpServerSpec(new URL(request.url).origin), body.value);
  // Only notifications or client responses: accepted, nothing to say (Streamable HTTP).
  if (answer === null) return new Response(null, { status: 202, headers: { ...CORS_HEADERS } });
  return jsonRpcResponse(answer);
}

/** No server-to-client stream: this server never sends requests or notifications of its own (Streamable HTTP allows 405). */
export function GET(): Response {
  return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS_HEADERS } });
}

/** Stateless: there is no session to end. */
export function DELETE(): Response {
  return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS_HEADERS } });
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: { ...CORS_HEADERS, "Access-Control-Max-Age": "86400" } });
}
