/**
 * Post-process a raw clip into the shipped assets: audio stripped, H.264 mp4 and VP9 webm under 700 KB each (the crf
 * ladder steps up until they fit), last-frame poster as webp, then the no-green check on the shipped mp4. A clip that
 * fails the check is not recorded as an asset.
 * Usage: pnpm tsx scripts/motion/postprocess.ts --in <raw.mp4> --id intro-gift --prompt gift-clip [--size 540x960]
 */
import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import { join } from "node:path";
import { SIZES, mp4Args, nextCrf, posterFrameArgs, webmArgs } from "./lib/ffmpeg-args";
import { flag, loadManifest, saveManifest } from "./lib/io";
import { PUBLIC_DIR, PUBLIC_REL, WORK_DIR, ensureDir } from "./lib/paths";
import { greenCheckFile } from "./check-green";

function run(cmd: string, args: string[]): void {
  const r = spawnSync(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr.toString().slice(-300)}`);
}

function encode(kind: "mp4" | "webm", input: string, output: string, size: { width: number; height: number }): number {
  let crf = kind === "mp4" ? 26 : 34;
  for (;;) {
    run("ffmpeg", kind === "mp4" ? mp4Args(input, output, size, crf) : webmArgs(input, output, size, crf));
    const bytes = statSync(output).size;
    const next = nextCrf(kind, crf, bytes);
    if (next === null) {
      console.log(`${kind}: ${bytes} bytes at crf ${crf}`);
      return bytes;
    }
    crf = next;
  }
}

function durationOf(path: string): number {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]);
  return Number(r.stdout.toString().trim());
}

function main(): void {
  const args = process.argv.slice(2);
  const input = flag(args, "in");
  const id = flag(args, "id");
  const promptId = flag(args, "prompt");
  if (input === undefined || id === undefined || promptId === undefined) throw new Error("usage: --in <raw.mp4> --id <asset> --prompt <clip prompt id> [--size 540x960]");
  const sizeKey = flag(args, "size") ?? "720x1280";
  const size = SIZES[sizeKey];
  if (size === undefined) throw new Error(`unknown size ${sizeKey}; use one of ${Object.keys(SIZES).join(", ")}`);
  const out = ensureDir(PUBLIC_DIR);
  const mp4 = join(out, `${id}.mp4`);
  const webm = join(out, `${id}.webm`);
  const poster = join(out, `${id}.webp`);
  const tmpPng = join(ensureDir(WORK_DIR), `${id}-poster.png`);
  const mp4Bytes = encode("mp4", input, mp4, size);
  const webmBytes = encode("webm", input, webm, size);
  run("ffmpeg", posterFrameArgs(mp4, tmpPng, size));
  run("cwebp", ["-quiet", "-q", "82", tmpPng, "-o", poster]);
  const green = greenCheckFile(mp4, 4);
  console.log(`green check: ${JSON.stringify(green)}`);
  if (!green.ok) {
    console.error("REJECTED: the clip carries green. Regenerate; the check is never relaxed.");
    process.exit(1);
  }
  const manifest = loadManifest();
  const asset = {
    id, promptId, mp4: `${PUBLIC_REL}/${id}.mp4`, webm: `${PUBLIC_REL}/${id}.webm`, poster: `${PUBLIC_REL}/${id}.webp`,
    width: size.width, height: size.height, seconds: Math.round(durationOf(mp4) * 10) / 10,
    bytes: { mp4: mp4Bytes, webm: webmBytes, poster: statSync(poster).size },
    greenCheck: { ok: green.ok, framesChecked: green.framesChecked, worstFraction: green.worstFraction },
  };
  saveManifest({ ...manifest, assets: [...manifest.assets.filter((a) => a.id !== id), asset] });
  console.log(JSON.stringify(asset));
}

main();
