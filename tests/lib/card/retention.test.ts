import { describe, expect, it } from "vitest";
import { REPORT_DAYS, SHARE_DAYS, retentionCopy } from "@/lib/card/retention";
import { REPORT_TTL_SECONDS, SHARE_TTL_SECONDS } from "@/lib/report/constants";

describe("retention copy", () => {
  it("is derived from the TTL constants, not typed by hand", () => {
    expect(SHARE_DAYS * 86_400).toBe(SHARE_TTL_SECONDS);
    expect(REPORT_DAYS * 86_400).toBe(REPORT_TTL_SECONDS);
    expect(retentionCopy()).toContain(`${SHARE_DAYS} days`);
    expect(retentionCopy()).toContain(`${REPORT_DAYS} days`);
  });
  it("says 90 days for the link and 7 for the report, and never claims nothing is stored", () => {
    expect(SHARE_DAYS).toBe(90);
    expect(REPORT_DAYS).toBe(7);
    expect(retentionCopy()).not.toMatch(/nothing is stored|nothing was stored/i);
  });
});
