import { describe, expect, it } from "vitest";
import { ApiError, ERROR_TABLE, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { CacheUnavailableError, CacheValueTooLargeError } from "@/lib/cache/errors";

describe("ERROR_TABLE", () => {
  it("WALLET_TOO_LARGE is a 422 with plain copy and no mention of tomorrow or limits (D-016)", () => {
    expect(ERROR_TABLE.WALLET_TOO_LARGE.status).toBe(422);
    expect(ERROR_TABLE.WALLET_TOO_LARGE.message).toBe("This wallet has more activity than we can process right now.");
    expect(ERROR_TABLE.WALLET_TOO_LARGE.message.toLowerCase()).not.toContain("tomorrow");
  });

  it("toErrorResponse words a too-large cache value as too much activity (422), not as a busy service (503)", async () => {
    const res = toErrorResponse(new CacheValueTooLargeError(20_000_000));
    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("WALLET_TOO_LARGE");
  });

  it("toErrorResponse still words an unreachable cache as CACHE_UNAVAILABLE", async () => {
    const res = toErrorResponse(new CacheUnavailableError());
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("CACHE_UNAVAILABLE");
  });

  it("errorResponse carries the code, message and status", async () => {
    const res = errorResponse(new ApiError("WALLET_TOO_LARGE"));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: { code: "WALLET_TOO_LARGE", message: ERROR_TABLE.WALLET_TOO_LARGE.message } });
  });
});
