/**
 * Assemble a Codex frame sequence into the motion layout (D-068): frames to mp4 + webm + poster, 540x960, each clip
 * under the 700 KB budget, in the folder MotionObject reads. Gates, in order: the no-green check on every frame (a
 * green frame rejects the object outright, never relaxed), then the shape-consistency check. A sequence that wobbles
 * does not ship as a clip: D-068 point 4, a generated still plus CSS motion, and the frames manifest says so.
 * Only a passing clip is added to the motion manifest (the one MotionObject plays through).
 *   pnpm tsx scripts/art/frames/assemble.ts --object intro --frames-dir <work-dir>/intro
 * writes public/motion/<id>.{mp4,webm,webp}, scripts/motion/manifest.json and scripts/art/frames/manifest.json.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { greenCheckFile } from "../../motion/check-green";
import { checkFrames } from "../../motion/lib/hue";
import { SIZES, TARGET_BYTES, mp4Args, nextCrf, posterFrameArgs, webmArgs, type Size } from "../../motion/lib/ffmpeg-args";
import { manifestSchema } from "../../motion/lib/manifest";
import { MAX_SILHOUETTE_JUMP, checkShapeConsistency, frameMask, type ShapeCheck } from "./shape";
import { flag } from "../../motion/lib/io";
import { MANIFEST_PATH, PUBLIC_DIR, PUBLIC_REL, REPO } from "../../motion/lib/paths";
import { CLIP_SECONDS, planFor } from "./plans";

export const GENERATOR = "codex-image";

export const framesEntrySchema = z.object({
  id: z.string().min(1),
  generator: z.literal(GENERATOR),
  promptHash: z.string().min(1),
  frameCount: z.number().int().positive(),
  delivery: z.enum(["clip", "still-css-motion", "rejected"]),
  reason: z.string().optional(),
  greenWorstFraction: z.number().nonnegative(),
  shape: z.object({ ok: z.boolean(), maxJump: z.number(), threshold: z.number() }).optional(),
  files: z.object({ mp4: z.string(), webm: z.string(), poster: z.string() }).partial(),
});
export const framesManifestSchema = z.object({ version: z.literal(1), objects: z.array(framesEntrySchema) });
export type FramesEntry = z.infer<typeof framesEntrySchema>;

export interface AssembleOptions {
  readonly id: string;
  readonly promptHash: string;
  readonly framesDir: string;
  /** Public motion dir (mp4, webm, poster land here). */
  readonly publicDir: string;
  /** Path of `publicDir` relative to `public/`, as the motion manifest stores it. */
  readonly publicRel: string;
  readonly motionManifestPath: string;
  readonly framesManifestPath: string;
  readonly sizeKey?: string;
  readonly maxJump?: number;
}

function run(cmd: string, args: readonly string[]): void {
  const r = spawnSync(cmd, [...args], { stdio: ["ignore", "ignore", "pipe"] });
  if (r.error !== undefined) throw new Error(`${cmd} could not start: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr.toString().slice(-300)}`);
}

export function listFrames(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => /^frame-\d+\.png$/.test(f))
    .sort()
    .map((f) => join(dir, f));
}

/** The intermediate's size: Codex returns odd, slightly varying sizes (941x1672, then 941x1671), which libx264 refuses. */
export const RAW_SIZE = { width: 1080, height: 1920 } as const;

/** ffmpeg args that turn the numbered frames into one lossless-ish 24 fps intermediate with blended in-betweens. */
export function framesToRawArgs(framesDir: string, frameCount: number, out: string): string[] {
  const inputFps = frameCount / CLIP_SECONDS;
  return [
    "-y", "-framerate", String(inputFps), "-start_number", "1", "-i", join(framesDir, "frame-%02d.png"),
    "-vf", `scale=${RAW_SIZE.width}:${RAW_SIZE.height}:flags=lanczos,setsar=1,framerate=fps=24:scene=100,tpad=stop_mode=clone:stop_duration=0.5`,
    "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", out,
  ];
}

function encode(kind: "mp4" | "webm", input: string, output: string, size: Size): number {
  let crf = kind === "mp4" ? 26 : 34;
  for (;;) {
    run("ffmpeg", kind === "mp4" ? mp4Args(input, output, size, crf) : webmArgs(input, output, size, crf));
    const bytes = statSync(output).size;
    const next = nextCrf(kind, crf, bytes);
    if (next === null) return bytes;
    crf = next;
  }
}

function loadFramesManifest(path: string): z.infer<typeof framesManifestSchema> {
  if (!existsSync(path)) return { version: 1, objects: [] };
  return framesManifestSchema.parse(JSON.parse(readFileSync(path, "utf8")));
}

function record(path: string, entry: FramesEntry): void {
  const m = loadFramesManifest(path);
  writeFileSync(path, `${JSON.stringify({ ...m, objects: [...m.objects.filter((o) => o.id !== entry.id), framesEntrySchema.parse(entry)] }, null, 2)}\n`);
}

/** PNG to WebP at quality 82 through ffmpeg's libwebp (cwebp is not installed everywhere; ffmpeg already is). */
export function webpArgs(png: string, out: string): string[] {
  return ["-y", "-v", "error", "-i", png, "-c:v", "libwebp", "-quality", "82", "-frames:v", "1", out];
}

function posterFromFrame(frame: string, out: string, size: Size): number {
  const png = `${out}.png`;
  run("ffmpeg", ["-y", "-i", frame, "-vf", `scale=${size.width}:${size.height}:flags=lanczos`, png]);
  run("ffmpeg", webpArgs(png, out));
  return statSync(out).size;
}

/** Same hue check as check-green.ts, for one still (the fps filter emits nothing for a single image). */
function greenCheckStill(path: string): ReturnType<typeof checkFrames> {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", path, "-vf", "scale=360:640:flags=area", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], { maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${path}: ${r.stderr.toString().slice(0, 300)}`);
  return checkFrames([new Uint8Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length)]);
}

export function assembleObject(opts: AssembleOptions): FramesEntry {
  const frames = listFrames(opts.framesDir);
  const base = { id: opts.id, generator: GENERATOR, promptHash: opts.promptHash, frameCount: frames.length } as const;
  if (frames.length < 2) {
    const entry: FramesEntry = { ...base, delivery: "rejected", reason: "fewer than 2 frames", greenWorstFraction: 0, files: {} };
    record(opts.framesManifestPath, entry);
    return entry;
  }
  let worst = 0;
  for (const f of frames) {
    const g = greenCheckStill(f);
    worst = Math.max(worst, g.worstFraction);
    if (!g.ok) {
      const entry: FramesEntry = { ...base, delivery: "rejected", reason: `green in ${f.split("/").pop()}: regenerate`, greenWorstFraction: worst, files: {} };
      record(opts.framesManifestPath, entry);
      return entry;
    }
  }
  const size = SIZES[opts.sizeKey ?? "540x960"];
  if (size === undefined) throw new Error(`unknown size ${opts.sizeKey}`);
  mkdirSync(opts.publicDir, { recursive: true });
  const poster = join(opts.publicDir, `${opts.id}.webp`);
  const shape: ShapeCheck = checkShapeConsistency(frames.map(frameMask), opts.maxJump ?? MAX_SILHOUETTE_JUMP);
  const shapeSummary = { ok: shape.ok, maxJump: shape.maxJump, threshold: shape.threshold };
  if (!shape.ok) {
    posterFromFrame(frames[frames.length - 1] as string, poster, size);
    const entry: FramesEntry = {
      ...base, delivery: "still-css-motion", reason: `${shape.reason}; ships as a generated still with CSS motion (D-068.4)`,
      greenWorstFraction: worst, shape: shapeSummary, files: { poster: `${opts.publicRel}/${opts.id}.webp` },
    };
    record(opts.framesManifestPath, entry);
    return entry;
  }
  const raw = join(opts.framesDir, "raw.mp4");
  run("ffmpeg", framesToRawArgs(opts.framesDir, frames.length, raw));
  const mp4 = join(opts.publicDir, `${opts.id}.mp4`);
  const webm = join(opts.publicDir, `${opts.id}.webm`);
  const mp4Bytes = encode("mp4", raw, mp4, size);
  const webmBytes = encode("webm", raw, webm, size);
  run("ffmpeg", posterFrameArgs(mp4, join(opts.framesDir, "poster.png"), size));
  run("ffmpeg", webpArgs(join(opts.framesDir, "poster.png"), poster));
  const posterBytes = statSync(poster).size;
  const clipGreen = greenCheckFile(mp4, 4);
  const overBudget = mp4Bytes > TARGET_BYTES || webmBytes > TARGET_BYTES;
  const files = { mp4: `${opts.publicRel}/${opts.id}.mp4`, webm: `${opts.publicRel}/${opts.id}.webm`, poster: `${opts.publicRel}/${opts.id}.webp` };
  if (!clipGreen.ok || overBudget) {
    const reason = clipGreen.ok ? `clip over the ${TARGET_BYTES} byte budget` : "the encoded clip carries green: regenerate";
    const entry: FramesEntry = { ...base, delivery: "rejected", reason, greenWorstFraction: Math.max(worst, clipGreen.worstFraction), shape: shapeSummary, files: {} };
    record(opts.framesManifestPath, entry);
    return entry;
  }
  const motion = manifestSchema.parse(JSON.parse(readFileSync(opts.motionManifestPath, "utf8")));
  const asset = {
    id: opts.id, promptId: `frames-${opts.id}`, ...files, width: size.width, height: size.height, seconds: CLIP_SECONDS + 0.5,
    bytes: { mp4: mp4Bytes, webm: webmBytes, poster: posterBytes },
    greenCheck: { ok: true, framesChecked: clipGreen.framesChecked, worstFraction: clipGreen.worstFraction },
    generator: GENERATOR, promptHash: opts.promptHash, delivery: "clip" as const,
  };
  writeFileSync(opts.motionManifestPath, `${JSON.stringify(manifestSchema.parse({ ...motion, assets: [...motion.assets.filter((a) => a.id !== opts.id), asset] }), null, 2)}\n`);
  const entry: FramesEntry = { ...base, delivery: "clip", greenWorstFraction: Math.max(worst, clipGreen.worstFraction), shape: shapeSummary, files };
  record(opts.framesManifestPath, entry);
  return entry;
}


/** The frames manifest: one entry per object, whatever its delivery (clip, still, rejected). */
export const FRAMES_MANIFEST_PATH = join(REPO, "scripts/art/frames/manifest.json");

function main(): void {
  const args = process.argv.slice(2);
  const id = flag(args, "object");
  const framesDir = flag(args, "frames-dir");
  if (id === undefined || framesDir === undefined) throw new Error("usage: assemble.ts --object <id> --frames-dir <dir>");
  const entry = assembleObject({
    id,
    promptHash: planFor(id).promptHash,
    framesDir,
    publicDir: PUBLIC_DIR,
    publicRel: PUBLIC_REL,
    motionManifestPath: MANIFEST_PATH,
    framesManifestPath: FRAMES_MANIFEST_PATH,
  });
  console.log(JSON.stringify(entry, null, 2));
}

if (process.argv[1]?.endsWith("assemble.ts")) main();
