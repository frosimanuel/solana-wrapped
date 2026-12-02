import { describe, expect, it } from "vitest";
import { ApiError, ERROR_TABLE, errorResponse } from "@/lib/api/errors";

describe("ERROR_TABLE", () => {
  it("WALLET_TOO_LARGE is a 422 with plain copy and no mention of tomorrow or limits (D-016)", () => {
    expect(ERROR_TABLE.WALLET_TOO_LARGE.status).toBe(422);
    expect(ERROR_TABLE.WALLET_TOO_LARGE.message).toBe("This wallet has more activity than we can process right now.");
    expect(ERROR_TABLE.WALLET_TOO_LARGE.message.toLowerCase()).not.toContain("tomorrow");
  });

  it("errorResponse carries the code, message and status", async () => {
    const res = errorResponse(new ApiError("WALLET_TOO_LARGE"));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: { code: "WALLET_TOO_LARGE", message: ERROR_TABLE.WALLET_TOO_LARGE.message } });
  });
});
