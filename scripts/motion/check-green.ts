/**
 * No-green check over sampled frames of a clip or a still (D-064). Exit 0 when clean, 1 when a frame carries green.
 * Usage: pnpm tsx scripts/motion/check-green.ts <file.mp4|webm|png|webp> [--fps 4]
 */
import { spawnSync } from "node:child_process";
import { sampleFramesArgs } from "./lib/ffmpeg-args";
import { checkFrames, type GreenCheck } from "./lib/hue";
import { flag } from "./lib/io";

const W = 360;
const H = 640;

export function greenCheckFile(path: string, fps = 4): GreenCheck {
  const r = spawnSync("ffmpeg", sampleFramesArgs(path, fps, W, H), { maxBuffer: 1024 * 1024 * 512 });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${path}: ${r.stderr.toString().slice(0, 300)}`);
  const buf = r.stdout;
  const size = W * H * 3;
  const frames: Uint8Array[] = [];
  for (let off = 0; off + size <= buf.length; off += size) frames.push(new Uint8Array(buf.buffer, buf.byteOffset + off, size));
  return checkFrames(frames);
}

if (process.argv[1]?.endsWith("check-green.ts")) {
  const args = process.argv.slice(2);
  const file = args[0];
  if (file === undefined) {
    console.error("usage: check-green.ts <file> [--fps 4]");
    process.exit(2);
  }
  const result = greenCheckFile(file, Number(flag(args, "fps") ?? 4));
  console.log(JSON.stringify(result));
  process.exit(result.ok ? 0 : 1);
}
