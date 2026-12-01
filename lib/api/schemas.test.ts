import { describe, expect, it } from "vitest";
import { jobIdSchema, shareBody, shareIdSchema, startReportBody } from "./schemas";

describe("api schemas", () => {
  it("startReportBody accepts a valid address and rejects junk", () => {
    expect(startReportBody.safeParse({ address: "11111111111111111111111111111111" }).success).toBe(true);
    expect(startReportBody.safeParse({ address: "nope" }).success).toBe(false);
    expect(startReportBody.safeParse({}).success).toBe(false);
  });
  it("shareBody requires a jobId uuid", () => {
    expect(shareBody.safeParse({ jobId: "00000000-0000-4000-8000-000000000000" }).success).toBe(true);
    expect(shareBody.safeParse({ jobId: "" }).success).toBe(false);
    expect(shareBody.safeParse({ jobId: "../x" }).success).toBe(false);
    expect(shareBody.safeParse({}).success).toBe(false);
  });
  it("jobIdSchema and shareIdSchema constrain the shape", () => {
    expect(jobIdSchema.safeParse("00000000-0000-4000-8000-000000000000").success).toBe(true);
    expect(jobIdSchema.safeParse("abc").success).toBe(false);
    expect(shareIdSchema.safeParse("abcdefgh12").success).toBe(true);
    expect(shareIdSchema.safeParse("a/b").success).toBe(false);
  });
});
