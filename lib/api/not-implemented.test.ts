import { describe, expect, it } from "vitest";
import { notImplemented } from "./not-implemented";

describe("notImplemented", () => {
  it("returns 501 with the error body", async () => {
    const r = notImplemented();
    expect(r.status).toBe(501);
    expect(await r.json()).toEqual({ error: "not implemented" });
  });
});
