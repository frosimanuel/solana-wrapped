/**
 * Codex frame runner (D-068). Dry run by default: prints the plan and its prompt hashes, makes no call.
 *   pnpm tsx scripts/art/frames/runner.ts --object intro                       # dry run
 *   pnpm tsx scripts/art/frames/runner.ts --auth-check                         # one trivial prompt, no image
 *   pnpm tsx scripts/art/frames/runner.ts --object intro --run --max-images 12 --work-dir <dir>
 * Each frame is one `codex exec --sandbox workspace-write` call in the work dir, with the previous frame attached for
 * consistency. The prompt goes in on stdin. A 401 "Failed to refresh token" stops the run with one line. Never reads
 * Codex's credential file and never uses the sandbox-bypass flag.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, copyFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { flag, has } from "../../motion/lib/io";
import { allPlans, planFor, type ObjectPlan } from "./plans";

export interface CodexResult {
  readonly status: number;
  readonly output: string;
}
/** Injectable so tests can count calls. `input` is the prompt, sent on stdin. */
export type CodexExec = (args: readonly string[], input: string, cwd: string) => CodexResult;

export class CodexAuthError extends Error {
  constructor() {
    super("Codex login is not working (401, token refresh failed). Run `codex login` and retry.");
  }
}

const AUTH_FAILURE = /Failed to refresh token|\b401\b.*(Unauthorized|token)|token_expired|refresh_token_reused/i;

export function isAuthFailure(output: string): boolean {
  return AUTH_FAILURE.test(output);
}

export function realCodexExec(args: readonly string[], input: string, cwd: string): CodexResult {
  const r = spawnSync("codex", [...args], { cwd, input, encoding: "utf8", timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status ?? 1, output: `${r.stdout ?? ""}\n${r.stderr ?? ""}` };
}

export function codexArgs(workDir: string, prevFrame: string | null): string[] {
  return ["exec", "--sandbox", "workspace-write", "--skip-git-repo-check", "-C", workDir, ...(prevFrame === null ? [] : ["-i", prevFrame])];
}

export function framePromptForCodex(prompt: string, file: string, hasPrev: boolean): string {
  const prev = hasPrev ? "The attached image is the previous frame of the same shot. " : "";
  return `Generate one image with your image generation tool. ${prev}${prompt}\nSave the finished image in the current directory as ${file} (PNG). Do nothing else.`;
}

/** One auth check: a trivial prompt, no image. Returns true when Codex answers. */
export function authCheck(exec: CodexExec, workDir: string): { ok: boolean; detail: string } {
  mkdirSync(workDir, { recursive: true });
  const r = exec(codexArgs(workDir, null), "Reply with the single word ok. Do not use any tool.", workDir);
  if (isAuthFailure(r.output)) return { ok: false, detail: "401 token refresh failed" };
  return r.status === 0 ? { ok: true, detail: "codex answered" } : { ok: false, detail: `codex exited ${r.status}` };
}

export interface RunOptions {
  readonly plan: ObjectPlan;
  readonly workDir: string;
  readonly maxImages: number;
  readonly exec: CodexExec;
  /** Where Codex's image tool saves its output (one folder per session). Defaults to `codexGeneratedImagesDir()`. */
  readonly generatedImagesDir?: string;
}
export interface RunResult {
  readonly generated: number;
  readonly skipped: number;
  readonly stoppedBy: "done" | "max-images" | "no-image";
}

/** Newest png in the work dir that is not a frame yet (Codex may name the file itself). */
function strayPng(dir: string, known: ReadonlySet<string>): string | null {
  const pngs = readdirSync(dir).filter((f) => f.endsWith(".png") && !known.has(f));
  const newest = pngs.map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t)[0];
  return newest === undefined ? null : newest.f;
}

/**
 * Codex 0.160's image tool does not write into the working directory: it saves
 * `$CODEX_HOME/generated_images/<session-id>/exec-<id>.png` (CODEX_HOME defaults to ~/.codex), and the sandboxed
 * model cannot copy it out. Found 2026-12-09 after the first intro run "stopped: no-image" with the image there.
 */
export function codexGeneratedImagesDir(): string {
  return join(process.env.CODEX_HOME ?? join(homedir(), ".codex"), "generated_images");
}

/** Newest png under `dir/<session>/` written at or after `sinceMs`, or null. */
export function newestGeneratedImage(dir: string, sinceMs: number): string | null {
  if (!existsSync(dir)) return null;
  const found: { path: string; t: number }[] = [];
  for (const session of readdirSync(dir)) {
    const sessionDir = join(dir, session);
    if (!statSync(sessionDir).isDirectory()) continue;
    for (const f of readdirSync(sessionDir)) {
      if (!f.endsWith(".png")) continue;
      const path = join(sessionDir, f);
      const t = statSync(path).mtimeMs;
      if (t >= sinceMs) found.push({ path, t });
    }
  }
  const newest = found.sort((a, b) => b.t - a.t)[0];
  return newest === undefined ? null : newest.path;
}

export function runPlan(opts: RunOptions): RunResult {
  mkdirSync(opts.workDir, { recursive: true });
  const generatedDir = opts.generatedImagesDir ?? codexGeneratedImagesDir();
  let generated = 0;
  let skipped = 0;
  let prev: string | null = null;
  for (const frame of opts.plan.frames) {
    const target = join(opts.workDir, frame.file);
    if (existsSync(target)) {
      skipped += 1;
      prev = target;
      continue;
    }
    if (generated >= opts.maxImages) return { generated, skipped, stoppedBy: "max-images" };
    const known = new Set(opts.plan.frames.map((f) => f.file));
    // Filesystem mtimes can sit a little behind Date.now(); a second of slack still excludes earlier frames.
    const callStart = Date.now() - 1000;
    const r = opts.exec(codexArgs(opts.workDir, prev), framePromptForCodex(frame.prompt, frame.file, prev !== null), opts.workDir);
    if (isAuthFailure(r.output)) throw new CodexAuthError();
    generated += 1;
    if (!existsSync(target)) {
      const stray = strayPng(opts.workDir, known);
      if (stray !== null) copyFileSync(join(opts.workDir, stray), target);
    }
    if (!existsSync(target)) {
      const saved = newestGeneratedImage(generatedDir, callStart);
      if (saved !== null) copyFileSync(saved, target);
    }
    if (!existsSync(target)) return { generated, skipped, stoppedBy: "no-image" };
    prev = target;
  }
  return { generated, skipped, stoppedBy: "done" };
}

export function dryRunLines(plans: readonly ObjectPlan[]): string[] {
  const lines = ["DRY RUN: no Codex call is made. Add --run --max-images N to generate."];
  for (const p of plans) {
    lines.push(`${p.id} (${p.screen}): ${p.frameCount} frames, ${p.seconds}s, prompt hash ${p.promptHash}`);
  }
  return lines;
}

function main(): void {
  const args = process.argv.slice(2);
  const exec = realCodexExec;
  const base = flag(args, "work-dir") ?? join(tmpdir(), "solana-wrapped-art-frames");
  if (has(args, "auth-check")) {
    const r = authCheck(exec, join(base, "_auth"));
    console.log(r.ok ? `auth check: ok (${r.detail})` : `auth check: FAILED (${r.detail})`);
    process.exit(r.ok ? 0 : 3);
  }
  const objectId = flag(args, "object");
  const plans = objectId === undefined ? allPlans() : [planFor(objectId)];
  if (!has(args, "run")) {
    const first = plans[0];
    for (const l of dryRunLines(plans)) console.log(l);
    if (objectId !== undefined && first !== undefined) {
      console.log(`first frame prompt: ${first.frames[0]?.prompt}`);
      console.log(`last frame prompt: ${first.frames[first.frames.length - 1]?.prompt}`);
    }
    return;
  }
  const max = Number(flag(args, "max-images"));
  if (!Number.isInteger(max) || max < 1) throw new Error("--run needs --max-images N (a whole number of at least 1)");
  if (objectId === undefined) throw new Error("--run needs --object <id>");
  const plan = plans[0] as ObjectPlan;
  try {
    const r = runPlan({ plan, workDir: join(base, plan.id), maxImages: max, exec });
    console.log(`${plan.id}: generated ${r.generated}, already there ${r.skipped}, stopped: ${r.stoppedBy}`);
  } catch (e) {
    if (e instanceof CodexAuthError) {
      console.error(e.message);
      process.exit(3);
    }
    throw e;
  }
}

if (process.argv[1]?.endsWith("runner.ts")) main();
