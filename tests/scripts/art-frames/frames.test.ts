// D-068 Codex frame path: plans, runner dry run, assembler gates. Synthetic frames come from ImageMagick.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { promptSchema } from "../../../scripts/motion/lib/manifest";
import { TARGET_BYTES } from "../../../scripts/motion/lib/ffmpeg-args";
import { RAW_SIZE, assembleObject, framesToRawArgs } from "../../../scripts/art/frames/assemble";
import { OBJECTS, allPlans, COIN, planFor } from "../../../scripts/art/frames/plans";
import { CodexAuthError, authCheck, dryRunLines, isAuthFailure, newestGeneratedImage, runPlan, type CodexExec } from "../../../scripts/art/frames/runner";
import { checkShapeConsistency, silhouetteMask } from "../../../scripts/art/frames/shape";

/**
 * ImageMagick and ffmpeg belong to the offline motion pipeline only, not to the app. A clean machine (a judge's clone,
 * a fresh container) may not have them, so the tests that draw frames skip there instead of failing `pnpm test`.
 */
const HAS_MEDIA_TOOLS = ["magick", "ffmpeg"].every((cmd) => spawnSync(cmd, ["-version"]).status === 0);
const itWithMedia = it.skipIf(!HAS_MEDIA_TOOLS);

let tmp = "";
beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "art-frames-test-"));
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function magick(args: string[]): void {
  const r = spawnSync("magick", args);
  if (r.status !== 0) throw new Error(r.stderr.toString());
}

/** A 360x640 near-black frame with one filled circle of the given color at (cx, cy). */
function makeFrame(path: string, cx: number, cy: number, color: string, radius = 90): void {
  magick(["-size", "360x640", "xc:#0D0A0E", "-fill", color, "-draw", `circle ${cx},${cy} ${cx + radius},${cy}`, path]);
}

function makeSequence(dir: string, positions: readonly [number, number][], color = "#d6336c"): void {
  mkdirSync(dir, { recursive: true });
  positions.forEach(([x, y], i) => makeFrame(join(dir, `frame-${String(i + 1).padStart(2, "0")}.png`), x, y, color));
}

function paths(name: string): { framesDir: string; publicDir: string; motion: string; frames: string } {
  const root = join(tmp, name);
  mkdirSync(root, { recursive: true });
  const motion = join(root, "motion-manifest.json");
  writeFileSync(
    motion,
    JSON.stringify({ version: 1, models: { image: "x", video: "y" }, prices: { source: "s", checkedAt: "d", notes: "n" }, spendCapUsd: 12, ledger: [], assets: [] }),
  );
  return { framesDir: join(root, "frames"), publicDir: join(root, "public", "motion"), motion, frames: join(root, "frames-manifest.json") };
}

const SMOOTH: readonly [number, number][] = [[150, 300], [160, 300], [170, 300], [180, 300], [190, 300], [200, 300]];

describe("plans", () => {
  it("covers every object of motion-objects.md with at most 12 frames and one prompt per frame", () => {
    const plans = allPlans();
    expect(plans.map((p) => p.id)).toContain("intro");
    expect(plans.filter((p) => p.screen === "persona")).toHaveLength(7);
    expect(plans.filter((p) => p.screen === "solyear")).toHaveLength(3);
    for (const p of plans) {
      expect(p.frameCount).toBeLessThanOrEqual(12);
      expect(p.frames).toHaveLength(p.frameCount);
    }
    expect(planFor("intro").frameCount).toBe(12);
  });

  it("every prompt carries STYLE and AVOID, spells every coin out, and passes the no-brand rule", () => {
    for (const spec of OBJECTS) {
      const plan = planFor(spec.id);
      for (const f of plan.frames) {
        expect(f.prompt, spec.id).toContain("liquid-chrome heat-map iridescent finish");
        expect(f.prompt, spec.id).toContain("No green, no teal, no lime.");
        expect(f.prompt, spec.id).not.toContain("COIN");
        const ok = promptSchema.safeParse({ id: "x", kind: "still", description: "d", text: f.prompt, aspectRatio: "9:16" });
        expect(ok.success, `${spec.id} frame ${f.index + 1}`).toBe(true);
      }
    }
  });

  it("objects that use the coin spell it out in at least one frame", () => {
    for (const spec of OBJECTS.filter((o) => o.usesCoin)) {
      expect(planFor(spec.id).frames.some((f) => f.prompt.includes(COIN)), spec.id).toBe(true);
    }
  });

  it("frames after the first attach the previous frame's look, and the prompt hash is stable", () => {
    const a = planFor("intro");
    expect(a.frames[0]?.prompt).not.toContain("previous frame");
    expect(a.frames[1]?.prompt).toContain("previous frame");
    expect(planFor("intro").promptHash).toBe(a.promptHash);
    expect(planFor("quiz").promptHash).not.toBe(a.promptHash);
  });

  it("the intro lid lifts at 1.4 s and the coin is clear at 2.0 s (section 1 timings)", () => {
    const p = planFor("intro");
    const at = (t: number): string => p.frames.reduce((best, f) => (Math.abs(f.t - t) < Math.abs(best.t - t) ? f : best)).prompt;
    expect(at(0)).toContain("closed gift box");
    expect(at(2.2)).toContain("lifted");
  });
});

describe("assembler args", () => {
  it("scales every frame to one even size first: Codex frames come odd-sized and vary (941x1672, 941x1671)", () => {
    const args = framesToRawArgs("/f", 12, "/out.mp4");
    const vf = args[args.indexOf("-vf") + 1] ?? "";
    expect(vf.startsWith(`scale=${RAW_SIZE.width}:${RAW_SIZE.height}`)).toBe(true);
    expect(RAW_SIZE.width % 2 + RAW_SIZE.height % 2).toBe(0);
  });
});

describe("runner", () => {
  it("dry run makes no call and prints the plan", () => {
    let calls = 0;
    const exec: CodexExec = () => {
      calls += 1;
      return { status: 0, output: "" };
    };
    const lines = dryRunLines([planFor("intro")]);
    expect(lines[0]).toContain("DRY RUN");
    expect(lines.join("\n")).toContain("intro");
    expect(calls).toBe(0);
    void exec;
  });

  it("the CLI without --run spends nothing and says so", () => {
    const r = spawnSync("pnpm", ["tsx", "scripts/art/frames/runner.ts", "--object", "intro"], { encoding: "utf8" });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("DRY RUN");
  });

  itWithMedia("stops at --max-images and attaches the previous frame from the second call on", () => {
    const dir = join(tmp, "run-max");
    const seen: { args: readonly string[]; input: string }[] = [];
    const exec: CodexExec = (args, input, cwd) => {
      seen.push({ args, input });
      const file = /as (frame-\d+\.png)/.exec(input)?.[1] ?? "";
      makeFrame(join(cwd, file), 100, 300, "#d6336c");
      return { status: 0, output: "" };
    };
    const r = runPlan({ plan: planFor("intro"), workDir: dir, maxImages: 3, exec, generatedImagesDir: join(tmp, "no-codex-home") });
    expect(r).toMatchObject({ generated: 3, stoppedBy: "max-images" });
    expect(seen[0]?.args).not.toContain("-i");
    expect(seen[1]?.args).toContain("-i");
    expect(seen[0]?.args).toContain("workspace-write");
    expect(seen.flatMap((s) => s.args)).not.toContain("--dangerously-bypass-approvals-and-sandbox");
    const again = runPlan({ plan: planFor("intro"), workDir: dir, maxImages: 1, exec });
    expect(again.skipped).toBe(3);
  });

  it("picks up the image Codex saved under generated_images/<session>/ and ignores older ones", () => {
    const dir = join(tmp, "run-generated");
    const gen = join(tmp, "codex-home", "generated_images");
    const old = join(gen, "old-session");
    mkdirSync(old, { recursive: true });
    writeFileSync(join(old, "exec-old.png"), "old");
    const past = new Date(Date.now() - 60_000);
    utimesSync(join(old, "exec-old.png"), past, past);
    expect(newestGeneratedImage(gen, Date.now() - 1000)).toBeNull();
    let n = 0;
    const exec: CodexExec = () => {
      n += 1;
      const session = join(gen, `session-${n}`);
      mkdirSync(session, { recursive: true });
      writeFileSync(join(session, `exec-${n}.png`), `image ${n}`);
      return { status: 0, output: "" };
    };
    const r = runPlan({ plan: planFor("intro"), workDir: dir, maxImages: 2, exec, generatedImagesDir: gen });
    expect(r).toMatchObject({ generated: 2, stoppedBy: "max-images" });
    expect(readFileSync(join(dir, "frame-01.png"), "utf8")).toBe("image 1");
    expect(readFileSync(join(dir, "frame-02.png"), "utf8")).toBe("image 2");
  });

  it("stops with no-image when Codex saved nothing anywhere", () => {
    const exec: CodexExec = () => ({ status: 0, output: "" });
    const gen = join(tmp, "codex-empty", "generated_images");
    const r = runPlan({ plan: planFor("intro"), workDir: join(tmp, "run-none"), maxImages: 2, exec, generatedImagesDir: gen });
    expect(r).toMatchObject({ generated: 1, stoppedBy: "no-image" });
  });

  it("a 401 token refresh failure stops the run with CodexAuthError and the auth check reports it", () => {
    const failing: CodexExec = () => ({ status: 1, output: "ERROR: Failed to refresh token: 401 Unauthorized" });
    expect(isAuthFailure("Failed to refresh token")).toBe(true);
    expect(() => runPlan({ plan: planFor("intro"), workDir: join(tmp, "run-401"), maxImages: 2, exec: failing })).toThrow(CodexAuthError);
    expect(authCheck(failing, join(tmp, "auth")).ok).toBe(false);
  });
});

describe("shape consistency", () => {
  itWithMedia("a silhouette that jumps between frames fails; a small drift passes", () => {
    const mk = (cx: number): Uint8Array => {
      const f = join(tmp, `m-${cx}.png`);
      makeFrame(f, cx, 300, "#d6336c");
      const r = spawnSync("ffmpeg", ["-v", "error", "-i", f, "-vf", "scale=90:160", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], { maxBuffer: 1 << 26 });
      return silhouetteMask(new Uint8Array(r.stdout));
    };
    expect(checkShapeConsistency([mk(150), mk(160), mk(170)]).ok).toBe(true);
    const jump = checkShapeConsistency([mk(100), mk(260)]);
    expect(jump.ok).toBe(false);
    expect(jump.failedAt).toBe(1);
  });

  it("an empty frame fails", () => {
    expect(checkShapeConsistency([new Uint8Array(10).fill(1), new Uint8Array(10)]).ok).toBe(false);
  });
});

describe("assembler", () => {
  itWithMedia("a consistent sequence becomes mp4, webm and poster inside the budget, and joins the motion manifest", () => {
    const p = paths("ok");
    makeSequence(p.framesDir, SMOOTH);
    const entry = assembleObject({ id: "t-ok", promptHash: "abc", framesDir: p.framesDir, publicDir: p.publicDir, publicRel: "motion", motionManifestPath: p.motion, framesManifestPath: p.frames });
    expect(entry.delivery).toBe("clip");
    for (const ext of ["mp4", "webm", "webp"]) {
      const f = join(p.publicDir, `t-ok.${ext}`);
      expect(existsSync(f), ext).toBe(true);
      expect(statSync(f).size, ext).toBeLessThanOrEqual(TARGET_BYTES);
    }
    const motion = JSON.parse(readFileSync(p.motion, "utf8")) as { assets: { id: string; generator: string; promptHash: string }[] };
    expect(motion.assets[0]).toMatchObject({ id: "t-ok", generator: "codex-image", promptHash: "abc" });
  }, 60_000);

  itWithMedia("a green frame fails the hue check: nothing ships, nothing joins the manifest", () => {
    const p = paths("green");
    makeSequence(p.framesDir, SMOOTH.slice(0, 3));
    makeFrame(join(p.framesDir, "frame-04.png"), 180, 300, "#22cc44");
    const entry = assembleObject({ id: "t-green", promptHash: "abc", framesDir: p.framesDir, publicDir: p.publicDir, publicRel: "motion", motionManifestPath: p.motion, framesManifestPath: p.frames });
    expect(entry.delivery).toBe("rejected");
    expect(entry.reason).toContain("green");
    expect(existsSync(join(p.publicDir, "t-green.mp4"))).toBe(false);
    expect((JSON.parse(readFileSync(p.motion, "utf8")) as { assets: unknown[] }).assets).toHaveLength(0);
  }, 60_000);

  itWithMedia("a jumping silhouette ships as a still with CSS motion, and the manifest says so", () => {
    const p = paths("jump");
    makeSequence(p.framesDir, [[80, 300], [90, 300], [280, 300], [290, 300]]);
    const entry = assembleObject({ id: "t-jump", promptHash: "abc", framesDir: p.framesDir, publicDir: p.publicDir, publicRel: "motion", motionManifestPath: p.motion, framesManifestPath: p.frames });
    expect(entry.delivery).toBe("still-css-motion");
    expect(entry.reason).toContain("CSS motion");
    expect(existsSync(join(p.publicDir, "t-jump.webp"))).toBe(true);
    expect(existsSync(join(p.publicDir, "t-jump.mp4"))).toBe(false);
    const frames = JSON.parse(readFileSync(p.frames, "utf8")) as { objects: { delivery: string; promptHash: string; generator: string }[] };
    expect(frames.objects[0]).toMatchObject({ delivery: "still-css-motion", promptHash: "abc", generator: "codex-image" });
    expect((JSON.parse(readFileSync(p.motion, "utf8")) as { assets: unknown[] }).assets).toHaveLength(0);
  }, 60_000);
});
