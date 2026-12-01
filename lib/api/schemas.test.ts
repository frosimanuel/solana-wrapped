import { describe, expect, it } from "vitest";
import { shareBody, startReportBody } from "./schemas";

describe("api schemas", () => {
  it("startReportBody accepts a valid address and rejects junk", () => {
    expect(startReportBody.safeParse({ address: "11111111111111111111111111111111" }).success).toBe(true);
    expect(startReportBody.safeParse({ address: "nope" }).success).toBe(false);
    expect(startReportBody.safeParse({}).success).toBe(false);
  });
  it("shareBody requires a reportId", () => {
    expect(shareBody.safeParse({ reportId: "abc" }).success).toBe(true);
    expect(shareBody.safeParse({ reportId: "" }).success).toBe(false);
  });
});
