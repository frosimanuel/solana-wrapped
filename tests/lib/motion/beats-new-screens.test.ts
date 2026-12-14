// StoryShell.forward() settles a screen before advancing only when beatsFor(slideId) !== null. A key without a table
// makes a tap skip the reveal (on QUIZ it would skip the answer). Every key the deck can emit has a table.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SLIDE_KEYS } from "@/lib/content/types";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";
import { BEATS, beatsFor } from "@/lib/motion/beats";
import { toSlideViewModel } from "@/lib/slides/view-model";

const PHASE_5 = ["narr", "when"];

function emittedKeys(): string[] {
  const keys = new Set<string>();
  for (const address of BAKED_DEMO_WALLETS) {
    const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
    const model = toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
    for (const slide of model.slides) keys.add(slide.key);
  }
  return [...keys];
}

describe("every screen the deck can emit has a beat table", () => {
  it.each(emittedKeys())("%s", (key) => {
    expect(beatsFor(key)).not.toBeNull();
  });

  it.each(SLIDE_KEYS.filter((k) => !PHASE_5.includes(k)))("planned key %s", (key) => {
    expect(beatsFor(key)).not.toBeNull();
  });

  it("the new screens share one setup, beat, reveal, settled shape, in that order", () => {
    for (const key of ["quiz", "day1", "busiest", "rhythm", "top5", "held", "ticker", "fees", "solyear", "solmoments", "longhold", "doa", "survivors", "persona"]) {
      const table = beatsFor(key);
      expect(table, key).toHaveProperty("setupStartMs");
      const t = table as unknown as { setupStartMs: number; beatStartMs: number; revealStartMs: number; settledStartMs: number };
      expect(t.setupStartMs).toBeLessThan(t.beatStartMs);
      expect(t.beatStartMs).toBeLessThan(t.revealStartMs);
      expect(t.revealStartMs).toBeLessThan(t.settledStartMs);
    }
  });

  it("the old tables are untouched", () => {
    expect(beatsFor("totals")).toBe(BEATS.totals);
    expect(beatsFor("card")).toBe(BEATS.story);
  });
});
