import { describe, expect, it, vi } from "vitest";
import { createArtPreloader } from "@/components/art/useArtPreload";
import { SLIDE_ART, artUrl, preloadIds } from "@/lib/art/manifest";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

function fakeImage(log: string[]): () => { src: string; decode: () => Promise<void> } {
  return () => {
    const img = {
      decode: (): Promise<void> => Promise.resolve(),
      set src(v: string) {
        log.push(v);
      },
    };
    return img as unknown as { src: string; decode: () => Promise<void> };
  };
}

describe("art preloader (A1, wave-c 5.1 step 4)", () => {
  it("requests the next screen's ids once", () => {
    const log: string[] = [];
    const preload = createArtPreloader(fakeImage(log));
    preload("intro");
    preload("intro");
    expect(log).toEqual(preloadIds("intro").map(artUrl));
    expect(log).toContain(artUrl(SLIDE_ART.quiz.hero));
  });

  it("requests nothing for the last screen", () => {
    const log: string[] = [];
    createArtPreloader(fakeImage(log))("utility");
    expect(log).toEqual([]);
  });

  it("an explicit next list (a skipped deck) overrides the master order", () => {
    const log: string[] = [];
    createArtPreloader(fakeImage(log))("intro", ["totals"]);
    expect(log).toContain(artUrl(SLIDE_ART.totals.hero));
    expect(log).not.toContain(artUrl(SLIDE_ART.quiz.hero));
  });

  it("an id already requested is not requested again by a later screen", () => {
    const log: string[] = [];
    const preload = createArtPreloader(fakeImage(log));
    preload("intro", ["quiz"]);
    preload("totals", ["quiz"]);
    expect(log.filter((u) => u === artUrl(SLIDE_ART.quiz.hero))).toHaveLength(1);
  });
});
