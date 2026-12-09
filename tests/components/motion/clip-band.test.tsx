// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ClipBand } from "@/components/motion/ClipBand";
import type { MotionAsset } from "@/components/motion/motion-assets";
import manifest from "@/scripts/motion/manifest.json";

const TARGET_BYTES = 700 * 1024;

const ASSET: MotionAsset = {
  id: "quiz",
  mp4: "motion/quiz.mp4",
  webm: "motion/quiz.webm",
  poster: "motion/quiz.webp",
  width: 540,
  height: 960,
};

afterEach(() => {
  cleanup();
});

describe("ClipBand (one centred object per screen)", () => {
  it("renders nothing without a shipped clip, so the screen's layout is unchanged", () => {
    const { container } = render(<ClipBand asset={null} active />);
    expect(container.innerHTML).toBe("");
  });

  it("takes only the free space by default (flex-1, min-h-0), aria-hidden, webm before mp4", () => {
    const { container } = render(<ClipBand asset={ASSET} active testId="x-clip" />);
    const band = container.querySelector('[data-testid="x-clip"]');
    expect(band?.getAttribute("aria-hidden")).toBe("true");
    expect(band?.getAttribute("data-clip")).toBe("quiz");
    expect(band?.className).toContain("flex-1");
    expect(band?.className).toContain("min-h-0");
    expect(band?.className).toContain("clip-band");
    const sources = Array.from(band?.querySelectorAll("video source") ?? []).map((s) => s.getAttribute("src"));
    expect(sources).toEqual(["/motion/quiz.webm", "/motion/quiz.mp4"]);
  });

  it("a caller's minimum height replaces the default min-h-0", () => {
    const { container } = render(<ClipBand asset={ASSET} active className="min-h-[120px]" />);
    const band = container.querySelector("[data-clip]");
    expect(band?.className).toContain("min-h-[120px]");
    expect(band?.className).not.toContain("min-h-0");
  });

  it("every clip in the motion manifest exists on disk, 540x960, each file under the 700 KB budget", () => {
    for (const asset of manifest.assets) {
      expect(asset).toMatchObject({ width: 540, height: 960 });
      for (const rel of [asset.mp4, asset.webm, asset.poster]) {
        const path = join(process.cwd(), "public", rel);
        expect(existsSync(path), rel).toBe(true);
        expect(statSync(path).size, rel).toBeLessThan(TARGET_BYTES);
      }
    }
  });
});

describe("solYearClipId (the SOL clip follows SOL's move)", () => {
  it("up, down, and level under a 2% move", async () => {
    const { solYearClipId } = await import("@/components/slides/SolYearSlide");
    expect(solYearClipId([["Jan 1", 100], ["Dec 1", 150]], true)).toBe("solyear-up");
    expect(solYearClipId([["Jan 1", 100], ["Dec 1", 48]], false)).toBe("solyear-down");
    expect(solYearClipId([["Jan 1", 100], ["Dec 1", 101.5]], true)).toBe("solyear-flat");
    expect(solYearClipId([["Jan 1", 100], ["Dec 1", 98.5]], false)).toBe("solyear-flat");
    expect(solYearClipId([], false)).toBe("solyear-down");
  });
});
