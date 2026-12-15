import { describe, expect, it } from "vitest";
import {
  ART_ASSETS,
  KIT_ART,
  SLIDE_ART,
  SLIDE_KEYS,
  artAsset,
  artUrl,
  nextSlideKey,
  preloadIds,
} from "@/lib/art/manifest";
import { SLIDE_KEYS as CONTRACT_KEYS } from "@/lib/content/types";

describe("art manifest (A1)", () => {
  it("every manifest slide key is in the V1 contract SLIDE_KEYS, and the manifest has exactly those", () => {
    const contract: readonly string[] = CONTRACT_KEYS;
    for (const key of Object.keys(SLIDE_ART)) expect(contract, key).toContain(key);
    expect(Object.keys(SLIDE_ART).sort()).toEqual([...CONTRACT_KEYS].sort());
    expect(SLIDE_KEYS).toEqual(CONTRACT_KEYS);
  });

  it("every visual key in SLIDE_KEYS has a .hero (fees, longhold and persona included)", () => {
    for (const key of CONTRACT_KEYS) {
      expect(SLIDE_ART[key].hero, key).toBe(`${key}.hero`);
      expect(artAsset(`${key}.hero`).role, key).toBe("hero");
    }
    for (const key of ["fees", "longhold", "persona"] as const) expect(SLIDE_ART[key]).toBeDefined();
  });

  it("every slide has a hero, a field and a focal point inside the frame", () => {
    for (const key of SLIDE_KEYS) {
      const s = SLIDE_ART[key];
      expect(artAsset(s.hero).role, key).toBe("hero");
      expect(s.field, key).toBeTruthy();
      expect(s.focal.x, key).toBeGreaterThanOrEqual(0);
      expect(s.focal.x, key).toBeLessThanOrEqual(1);
      expect(s.focal.y, key).toBeGreaterThanOrEqual(0);
      expect(s.focal.y, key).toBeLessThanOrEqual(1);
    }
  });

  it("at most two overlays per slide; overlay and carried ids resolve to their role", () => {
    for (const key of SLIDE_KEYS) {
      const s = SLIDE_ART[key];
      expect(s.overlays.length, key).toBeLessThanOrEqual(2);
      for (const id of s.overlays) expect(artAsset(id).role).toBe("overlay");
      if (s.carried) expect(artAsset(s.carried).role).toBe("carried");
    }
  });

  it("neighbouring slides in the master order never share a field", () => {
    // The stage re-runs the rule after skips (V1 assignFields); the master order itself must hold it.
    const master = SLIDE_KEYS.filter((k) => !["busiest", "held", "narr", "when", "solmoments", "doa", "survivors"].includes(k));
    for (let i = 1; i < master.length; i += 1) {
      const a = master[i - 1] as (typeof SLIDE_KEYS)[number];
      const b = master[i] as (typeof SLIDE_KEYS)[number];
      expect(SLIDE_ART[a].field, `${a} -> ${b}`).not.toBe(SLIDE_ART[b].field);
    }
  });

  it("ids are unique and every id has a public url under /art/", () => {
    const ids = ART_ASSETS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of ART_ASSETS) expect(artUrl(a.id)).toMatch(/^\/art\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/);
  });

  it("every kit shape has a raster id", () => {
    for (const id of Object.values(KIT_ART)) expect(artAsset(id).id).toBe(id);
    expect(Object.keys(KIT_ART).sort()).toEqual(
      ["burst", "comet", "dots", "ring", "scribbleLoop", "scribbleUnderline", "tomb"].sort(),
    );
  });

  it("artAsset throws on an unknown id instead of returning undefined", () => {
    expect(() => artAsset("nope.hero" as never)).toThrow(/unknown art id/);
  });

  it("next map: follows the master order, the last screen has none, unknown keys have none", () => {
    expect(nextSlideKey("intro")).toBe("quiz");
    expect(nextSlideKey("card")).toBe("utility");
    expect(nextSlideKey("utility")).toBeNull();
    for (let i = 0; i < SLIDE_KEYS.length - 1; i += 1) {
      expect(nextSlideKey(SLIDE_KEYS[i] as (typeof SLIDE_KEYS)[number])).toBe(SLIDE_KEYS[i + 1]);
    }
  });

  it("preloadIds(key) is the hero, overlays and carried element of the NEXT slide only", () => {
    const quiz = SLIDE_ART.quiz;
    expect(preloadIds("intro")).toEqual([quiz.hero, ...quiz.overlays, ...(quiz.carried ? [quiz.carried] : [])]);
    expect(preloadIds("card")).toEqual([SLIDE_ART.utility.hero]);
    expect(preloadIds("utility")).toEqual([]);
  });
});
