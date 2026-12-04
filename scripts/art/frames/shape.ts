/**
 * Shape-consistency check between consecutive frames (D-068 point 4). A frame's silhouette is the set of pixels that
 * are visible against the near-black base (same visibility rule as the no-green check). The jump between two frames
 * is 1 minus the overlap of their silhouettes (intersection over union). A jump above the threshold means the object
 * was redrawn instead of moved, so the sequence fails and the object ships as a still with CSS motion.
 */
import { spawnSync } from "node:child_process";
import { VISIBLE_VALUE_MIN } from "../../motion/lib/hue";

export const MASK_W = 90;
export const MASK_H = 160;
/** Largest allowed silhouette jump between two consecutive frames. */
export const MAX_SILHOUETTE_JUMP = 0.6;

export function silhouetteMask(rgb: Uint8Array): Uint8Array {
  const mask = new Uint8Array(Math.floor(rgb.length / 3));
  for (let i = 0; i < mask.length; i += 1) {
    const max = Math.max(rgb[i * 3] as number, rgb[i * 3 + 1] as number, rgb[i * 3 + 2] as number) / 255;
    mask[i] = max >= VISIBLE_VALUE_MIN ? 1 : 0;
  }
  return mask;
}

/** 0 for identical silhouettes, 1 for disjoint ones. Two empty masks count as identical. */
export function silhouetteJump(a: Uint8Array, b: Uint8Array): number {
  let inter = 0;
  let union = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    const x = a[i] === 1;
    const y = b[i] === 1;
    if (x || y) union += 1;
    if (x && y) inter += 1;
  }
  return union === 0 ? 0 : 1 - inter / union;
}

export interface ShapeCheck {
  readonly ok: boolean;
  readonly maxJump: number;
  readonly threshold: number;
  /** Index of the first frame (0-based) whose jump from the previous one is over the threshold. */
  readonly failedAt: number | null;
  readonly reason?: string;
}

export function checkShapeConsistency(masks: readonly Uint8Array[], threshold = MAX_SILHOUETTE_JUMP): ShapeCheck {
  let maxJump = 0;
  let failedAt: number | null = null;
  const empty = masks.findIndex((m) => !m.includes(1));
  if (empty !== -1) return { ok: false, maxJump: 1, threshold, failedAt: empty, reason: `frame ${empty + 1} shows no object` };
  for (let i = 1; i < masks.length; i += 1) {
    const jump = silhouetteJump(masks[i - 1] as Uint8Array, masks[i] as Uint8Array);
    if (jump > maxJump) maxJump = jump;
    if (jump > threshold && failedAt === null) failedAt = i;
  }
  if (failedAt !== null) {
    return { ok: false, maxJump, threshold, failedAt, reason: `silhouette jumps ${maxJump.toFixed(2)} between frames ${failedAt} and ${failedAt + 1}` };
  }
  return { ok: true, maxJump, threshold, failedAt: null };
}

export function frameMask(path: string): Uint8Array {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", path, "-vf", `scale=${MASK_W}:${MASK_H}:flags=area`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], { maxBuffer: 1024 * 1024 * 64 });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${path}: ${r.stderr.toString().slice(0, 300)}`);
  return silhouetteMask(new Uint8Array(r.stdout.buffer, r.stdout.byteOffset, MASK_W * MASK_H * 3));
}
