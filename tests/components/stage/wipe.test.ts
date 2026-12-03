import { describe, expect, it } from "vitest";
import { bezierPoints } from "@/components/stage/wipe";
import { EASE } from "@/lib/motion/beats";

describe("wipe helpers", () => {
  it("parses E_IO from beats.ts into the four points", () => {
    expect(bezierPoints(EASE.io)).toEqual([0.65, 0, 0.35, 1]);
  });
});
