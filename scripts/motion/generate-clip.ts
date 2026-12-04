/**
 * Clip generator: image to video with first and last frame. Reads a clip prompt, takes the chosen stills from the work
 * dir (`<variantId>.png`, for example gift-first-b), saves the raw mp4 and logs the call. Dry run unless --run.
 * Usage: pnpm tsx scripts/motion/generate-clip.ts --id gift-clip [--run]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { estimateClip, wouldExceedCap } from "./lib/cost";
import { generateClip } from "./lib/gemini";
import { flag, has, loadManifest, loadPicks, loadPrompts, nextLedgerId, saveManifest } from "./lib/io";
import { resolveStillId } from "./lib/picks";
import { appendLedger, totalSpentUsd } from "./lib/manifest";
import { WORK_DIR, ensureDir } from "./lib/paths";

export async function runClip(id: string | undefined, opts: { readonly run: boolean }): Promise<string | null> {
  const prompt = loadPrompts().find((p) => p.id === id);
  if (prompt === undefined || prompt.kind !== "clip") throw new Error(`no clip prompt with id ${String(id)}`);
  let manifest = loadManifest();
  const inputImages = prompt.lastFrame === undefined ? 1 : 2;
  const batch = estimateClip({ resolution: prompt.resolution, seconds: prompt.seconds, inputImages });
  console.log(`estimate: ${prompt.seconds}s ${prompt.resolution} clip = ${batch.toFixed(3)} USD; spent so far ${totalSpentUsd(manifest).toFixed(3)} of ${manifest.spendCapUsd}`);
  if (wouldExceedCap({ spentUsd: totalSpentUsd(manifest), batchUsd: batch, capUsd: manifest.spendCapUsd })) {
    throw new Error("batch would cross the spend cap; stopping");
  }
  if (!opts.run) {
    console.log("dry run; add --run to spend");
    return null;
  }
  const stills = join(WORK_DIR, "stills");
  const first = readFileSync(join(stills, `${resolveStillId(prompt.firstFrame, loadPicks())}.png`));
  const last = prompt.lastFrame === undefined ? undefined : readFileSync(join(stills, `${resolveStillId(prompt.lastFrame, loadPicks())}.png`));
  const rawDir = ensureDir(join(WORK_DIR, "raw"));
  const take = String(manifest.ledger.filter((e) => e.promptId === prompt.id && e.kind === "clip").length + 1);
  const out = join(rawDir, `${prompt.id}-take${take}.mp4`);
  const model = manifest.models.video;
  const ledgerId = nextLedgerId(manifest);
  try {
    const mp4 = await generateClip({ model, text: prompt.text, aspectRatio: prompt.aspectRatio, resolution: prompt.resolution, seconds: prompt.seconds, first, last });
    writeFileSync(out, mp4);
    manifest = appendLedger(manifest, { id: ledgerId, kind: "clip", model, promptId: prompt.id, seed: null, outputs: [out], estimatedCostUsd: batch, createdAt: new Date().toISOString() });
    console.log(out);
  } catch (e) {
    manifest = appendLedger(manifest, {
      id: ledgerId, kind: "clip", model, promptId: prompt.id, seed: null, outputs: [], estimatedCostUsd: 0,
      createdAt: new Date().toISOString(), status: "failed", note: String(e instanceof Error ? e.message : e).slice(0, 300),
    });
    saveManifest(manifest);
    throw e;
  }
  saveManifest(manifest);
  return out;
}

if (process.argv[1]?.endsWith("generate-clip.ts")) {
  const args = process.argv.slice(2);
  void runClip(flag(args, "id"), { run: has(args, "run") }).catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  });
}
