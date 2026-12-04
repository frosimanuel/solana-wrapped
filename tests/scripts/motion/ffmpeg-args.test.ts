import { describe, expect, it } from "vitest";
import { SIZES, TARGET_BYTES, mp4Args, nextCrf, posterFrameArgs, sampleFramesArgs, webmArgs } from "../../../scripts/motion/lib/ffmpeg-args";

describe("ffmpeg argument builders", () => {
  const size = SIZES["540x960"]!;
  it("always strips audio and targets yuv420p", () => {
    for (const args of [mp4Args("in.mp4", "o.mp4", size, 26), webmArgs("in.mp4", "o.webm", size, 34)]) {
      expect(args).toContain("-an");
      expect(args.join(" ")).toContain("format=yuv420p");
      expect(args.join(" ")).toContain("scale=540:960");
    }
  });
  it("uses H.264 for mp4 and VP9 for webm", () => {
    expect(mp4Args("a", "b", size, 26)).toContain("libx264");
    expect(webmArgs("a", "b", size, 34)).toContain("libvpx-vp9");
  });
  it("offers the two sizes the brief allows", () => {
    expect(SIZES["720x1280"]).toEqual({ width: 720, height: 1280 });
    expect(SIZES["540x960"]).toEqual({ width: 540, height: 960 });
  });
  it("takes the poster from the end of the clip", () => {
    expect(posterFrameArgs("a.mp4", "p.png", size)).toEqual(expect.arrayContaining(["-sseof", "-0.12", "-frames:v", "1"]));
  });
  it("samples raw rgb frames to stdout", () => {
    const a = sampleFramesArgs("a.mp4", 4, 360, 640);
    expect(a).toContain("rgb24");
    expect(a[a.length - 1]).toBe("pipe:1");
  });
});

describe("size ladder", () => {
  it("targets under 700 KB", () => {
    expect(TARGET_BYTES).toBe(700 * 1024);
  });
  it("stops when the file fits and steps the crf up when it does not", () => {
    expect(nextCrf("mp4", 26, TARGET_BYTES)).toBeNull();
    expect(nextCrf("mp4", 26, TARGET_BYTES + 1)).toBe(29);
  });
  it("gives up at the top of the ladder instead of looping", () => {
    expect(nextCrf("mp4", 40, TARGET_BYTES * 2)).toBeNull();
    expect(nextCrf("webm", 52, TARGET_BYTES * 2)).toBeNull();
  });
});
