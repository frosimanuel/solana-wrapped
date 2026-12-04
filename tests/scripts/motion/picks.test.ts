import { describe, expect, it } from "vitest";
import { resolveStillId } from "../../../scripts/motion/lib/picks";

describe("resolveStillId", () => {
  it("defaults to variant a", () => {
    expect(resolveStillId("gift-first", {})).toBe("gift-first-a");
  });
  it("uses the pick", () => {
    expect(resolveStillId("gift-first", { "gift-first": "c" })).toBe("gift-first-c");
  });
  it("leaves an explicit variant alone", () => {
    expect(resolveStillId("gift-first-b", { "gift-first": "c" })).toBe("gift-first-b");
  });
});
