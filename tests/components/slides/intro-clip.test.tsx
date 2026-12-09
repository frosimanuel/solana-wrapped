// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { getMotionAsset } from "@/components/motion/motion-assets";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type IntroSlide as IntroView } from "@/lib/slides/view-model";

// D-074: the intro's Codex clip (12 frames, gift box to coin) ships through the motion manifest and plays in the band
// between the headline and the body, where the comet would be (motion-objects.md rule 1: one centred object).
const TARGET_BYTES = 700 * 1024;

function intro(json: unknown): IntroView {
  const slide = toSlideViewModel(reportSchema.parse(json)).slides.find((s) => s.key === "intro");
  if (slide === undefined) throw new Error("no intro slide");
  return slide as IntroView;
}

afterEach(() => {
  cleanup();
});

describe("Intro clip (D-074)", () => {
  it("the manifest's intro clip exists on disk, 540x960, each file under the 700 KB budget", () => {
    const asset = getMotionAsset("intro");
    expect(asset).not.toBeNull();
    expect(asset).toMatchObject({ width: 540, height: 960 });
    for (const rel of [asset?.mp4, asset?.webm, asset?.poster]) {
      const path = join(process.cwd(), "public", rel ?? "missing");
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBeLessThan(TARGET_BYTES);
    }
  });

  it("plays in the middle band, aria-hidden, webm first then mp4, with no comet beside it", () => {
    const { container } = render(<IntroSlide view={intro(mihaoJson)} />);
    const band = container.querySelector('[data-testid="intro-clip"]');
    expect(band).not.toBeNull();
    expect(band?.getAttribute("aria-hidden")).toBe("true");
    const sources = Array.from(band?.querySelectorAll("video source") ?? []).map((s) => s.getAttribute("src"));
    expect(sources).toEqual(["/motion/intro.webm", "/motion/intro.mp4"]);
    expect(container.querySelector('img[src^="/art/kit/"]')).toBeNull();
  });
});
