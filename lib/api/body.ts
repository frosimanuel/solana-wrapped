import "server-only";
import { ApiError } from "./errors";

export const MAX_BODY_BYTES = 4096;

/**
 * JSON request body with a content-type and size guard (LOW-3). Anything that is not application/json, is over
 * 4 KB, or does not parse is INVALID_INPUT, the same envelope the schemas use.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new ApiError("INVALID_INPUT");
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new ApiError("INVALID_INPUT");
  const text = await request.text().catch(() => null);
  if (text === null || new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw new ApiError("INVALID_INPUT");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError("INVALID_INPUT");
  }
}
