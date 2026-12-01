import { describe, expect, it } from "vitest";
import { fetchShare } from "@/lib/slides/share-client";

function stub(status: number, body: unknown): typeof fetch {
  return (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

describe("fetchShare", () => {
  it("parses a valid payload", async () => {
    const payload = { shareId: "abc", shortAddress: "Demo...4GgZ", period: "2026", moment: "m", stats: ["1 trade"] };
    expect(await fetchShare("abc", stub(200, payload))).toEqual({ status: "ok", payload });
  });
  it("maps 404 and bad bodies and network failures", async () => {
    expect(await fetchShare("x", stub(404, {}))).toEqual({ status: "not-found" });
    expect(await fetchShare("x", stub(200, { nope: 1 }))).toEqual({ status: "error" });
    expect(await fetchShare("x", stub(500, {}))).toEqual({ status: "error" });
    const boom = (async () => {
      throw new Error("down");
    }) as unknown as typeof fetch;
    expect(await fetchShare("x", boom)).toEqual({ status: "error" });
  });
});
