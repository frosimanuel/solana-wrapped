import { describe, expect, it } from "vitest";
import { plural } from "@/lib/slides/beats/shared";

// R2 review (Dec 9): prose printed "1170 trades" and "1115 failed attempts" without the thousands separator.
describe("plural in slide prose", () => {
  it("groups thousands like every other count on screen", () => {
    expect(plural(1115, "failed attempt", "failed attempts")).toBe("1,115 failed attempts");
  });
  it("keeps the singular", () => {
    expect(plural(1, "trade", "trades")).toBe("1 trade");
  });
});
