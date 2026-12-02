import { describe, expect, it } from "vitest";
import { reportExtrasSchema } from "@/lib/report/extras-schema";
import { DEATH_VOLUME_USD as graveyard } from "@/lib/report/graveyard/constants";
import { DEATH_VOLUME_USD as pricing } from "@/lib/report/pricing/constants";

describe("one death-volume threshold", () => {
  it("pricing and graveyard read the same $100 constant", () => {
    expect(pricing).toBe(graveyard);
    expect(pricing).toBe(100);
  });
});

describe("D-019: fallbackMode is gone from the extras schema", () => {
  it("coverage defaults to sharingOff only and drops a stale fallbackMode", () => {
    const base = { totals: { tokenCount: 1, volumeUsd: 1, activeDays: 1 } };
    expect(reportExtrasSchema.parse(base).coverage).toEqual({ sharingOff: false });
    const stale = reportExtrasSchema.parse({ ...base, coverage: { fallbackMode: true, sharingOff: true } });
    expect(stale.coverage).toEqual({ sharingOff: true });
  });
});
