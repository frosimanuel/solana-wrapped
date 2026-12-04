// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { wipeSupported } from "@/components/stage/wipe";

// The runWipe assertions moved to tests/lib/motion/transitions/runners/runners.test.ts (flood runner). What stays here is
// the support check the shell reads.
afterEach(() => {
  delete (Element.prototype as unknown as { animate?: unknown }).animate;
});

describe("wipeSupported", () => {
  it("reports support from Element.animate", () => {
    (Element.prototype as unknown as { animate: unknown }).animate = () => ({});
    expect(wipeSupported()).toBe(true);
    delete (Element.prototype as unknown as { animate?: unknown }).animate;
    expect(wipeSupported()).toBe(false);
  });
});
