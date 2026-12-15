import { describe, expect, it, vi } from "vitest";
import { describeMovedName, lookupName } from "@/lib/solana/sns-lookup";

const TOLY = "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY";

function fetchAnswering(body: unknown, status = 200): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

describe("lookupName", () => {
  it("returns the wallet for a .sns name", async () => {
    const result = await lookupName("toly.sns", fetchAnswering({ kind: "found", address: TOLY }));
    expect(result).toEqual({ kind: "found", address: TOLY, name: "toly.sns", moved: false });
  });

  it("marks a typed .sol as moved and names its .sns twin", async () => {
    const result = await lookupName("Toly.sol", fetchAnswering({ kind: "found", address: TOLY }));
    expect(result).toEqual({ kind: "found", address: TOLY, name: "toly.sns", moved: true });
  });

  it("asks the server with the name as typed (lowercased)", async () => {
    const fetchImpl = fetchAnswering({ kind: "found", address: TOLY });
    await lookupName(" TOLY.sol ", fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith("/api/sns/resolve?name=toly.sol", expect.anything());
  });

  it("explains not found, with the move note for a .sol", async () => {
    expect(await lookupName("nobody.sns", fetchAnswering({ kind: "not-found" }, 404))).toEqual({
      kind: "problem",
      message: "No wallet uses nobody.sns.",
    });
    const legacy = await lookupName("nobody.sol", fetchAnswering({ kind: "not-found" }, 404));
    expect(legacy.kind === "problem" && legacy.message).toContain("SNS moved .sol names to .sns in 2026.");
  });

  it("refuses a malformed name without calling the server", async () => {
    const fetchImpl = fetchAnswering({});
    const result = await lookupName("a.b.sns", fetchImpl);
    expect(result.kind).toBe("problem");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("turns a server error, a rate limit or a network failure into one plain sentence", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("offline");
    }) as unknown as typeof fetch;
    for (const fetchImpl of [fetchAnswering({ kind: "error" }, 502), fetchAnswering({ kind: "busy" }, 429), failing]) {
      const result = await lookupName("toly.sns", fetchImpl);
      expect(result).toEqual({ kind: "problem", message: "Could not look up that name right now. Paste the wallet address instead." });
    }
  });
});

describe("describeMovedName", () => {
  it("says what was looked up instead and whose wallet it is", () => {
    expect(describeMovedName({ name: "toly.sns", address: TOLY })).toBe(
      "SNS moved .sol names to .sns in 2026. toly.sns is 86xC…2MMY. Press Show me mine again to open it.",
    );
  });
});
