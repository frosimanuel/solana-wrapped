import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

export const REPO = process.cwd();
export const PROMPTS_DIR = join(REPO, "scripts/motion/prompts");
export const MANIFEST_PATH = process.env.MOTION_MANIFEST ?? join(REPO, "scripts/motion/manifest.json");
export const PUBLIC_DIR = process.env.MOTION_PUBLIC_DIR ?? join(REPO, "public/motion");
/** Path of PUBLIC_DIR relative to public/, as the manifest stores it (default "motion"). */
export const PUBLIC_REL = relative(join(REPO, "public"), PUBLIC_DIR);
/** Raw stills and raw clips live outside the repo. Override with MOTION_WORK_DIR. */
export const WORK_DIR = process.env.MOTION_WORK_DIR ?? join(tmpdir(), "solana-wrapped-motion");

export function ensureDir(p: string): string {
  mkdirSync(p, { recursive: true });
  return p;
}
