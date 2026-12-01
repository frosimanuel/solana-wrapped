import { describe, expect, it } from "vitest";
import { maxDuration } from "@/app/api/report/[id]/step/route";
import { LOCK_TTL_SECONDS } from "@/lib/report/constants";
import { STEP_BUDGET_MS } from "@/lib/report/stages/pipeline";

describe("step lease", () => {
  it("outlives the stage time budget, so a slow step cannot lose its lock mid-run", () => {
    expect(LOCK_TTL_SECONDS * 1000).toBeGreaterThanOrEqual(STEP_BUDGET_MS);
  });

  it("outlives the function's maxDuration, so a step cannot be double-claimed while it still runs", () => {
    expect(LOCK_TTL_SECONDS).toBeGreaterThanOrEqual(maxDuration);
  });
});
