import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { compareReports } from "@/lib/versus/compare";
import { headlineAwards } from "@/lib/versus/render";

function load(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${address}.json`), "utf8")));
}

describe("headlineAwards", () => {
  it("prints at most three, and keeps one roast when the match has one", () => {
    const result = compareReports(load("5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ"), load("HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS"));
    const awards = headlineAwards(result);
    expect(awards.length).toBeLessThanOrEqual(3);
    expect(awards.some((a) => a.isRoast)).toBe(true);
    expect(awards.every((a) => a.handle === result.a.handle || a.handle === result.b.handle)).toBe(true);
  });
  it("names both wallets when each one won a round, so the loser has a line on the card too", () => {
    for (const other of ["HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS", "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND"]) {
      const result = compareReports(load("5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ"), load(other));
      expect(result.score.a).toBeGreaterThan(0);
      expect(result.score.b).toBeGreaterThan(0);
      const handles = new Set(headlineAwards(result).map((a) => a.handle));
      expect(handles).toEqual(new Set([result.a.handle, result.b.handle]));
      expect(headlineAwards(result).every((a) => !a.figure.endsWith("$0.00"))).toBe(true);
    }
  });
  it("prints nothing for a draw", () => {
    const r = load("28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K");
    expect(headlineAwards(compareReports(r, r))).toEqual([]);
  });
});
