/**
 * Still generator. Reads prompts/*.json, calls the Gemini image model, saves PNG variants into the work dir and logs
 * every call in the manifest ledger. Dry run by default: it prints the estimate and spends nothing. Pass --run to spend.
 * Usage: pnpm tsx scripts/motion/generate-still.ts --id gift-first [--variants 3] [--run]
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { estimateStill, wouldExceedCap } from "./lib/cost";
import { generateStill } from "./lib/gemini";
import { flag, has, loadManifest, loadPicks, loadPrompts, nextLedgerId, saveManifest } from "./lib/io";
import { resolveStillId } from "./lib/picks";
import { appendLedger, totalSpentUsd } from "./lib/manifest";
import { WORK_DIR, ensureDir } from "./lib/paths";
import { greenCheckFile } from "./check-green";

const SIZE = "1K";

export async function runStill(id: string | undefined, opts: { readonly run: boolean; readonly variants?: number }): Promise<void> {
  const prompt = loadPrompts().find((p) => p.id === id);
  if (prompt === undefined || prompt.kind !== "still") throw new Error(`no still prompt with id ${String(id)}`);
  let manifest = loadManifest();
  const variants = opts.variants ?? prompt.variants;
  const model = manifest.models.image;
  const batch = estimateStill({ model, size: SIZE, count: variants });
  console.log(`estimate: ${variants} x ${model} ${SIZE} = ${batch.toFixed(3)} USD; spent so far ${totalSpentUsd(manifest).toFixed(3)} of ${manifest.spendCapUsd}`);
  if (wouldExceedCap({ spentUsd: totalSpentUsd(manifest), batchUsd: batch, capUsd: manifest.spendCapUsd })) {
    throw new Error("batch would cross the spend cap; stopping");
  }
  if (!opts.run) {
    console.log("dry run; add --run to spend");
    return;
  }
  const dir = ensureDir(join(WORK_DIR, "stills"));
  const refs = prompt.references.map((r) => {
    const p = join(dir, `${resolveStillId(r, loadPicks())}.png`);
    if (!existsSync(p)) throw new Error(`reference still missing: ${p}`);
    return readFileSync(p);
  });
  for (let i = 0; i < variants; i += 1) {
    const letter = String.fromCharCode(97 + i);
    const seed = (prompt.seed ?? 100) + i;
    const out = join(dir, `${prompt.id}-${letter}.png`);
    const cost = estimateStill({ model, size: SIZE, count: 1 });
    const ledgerId = nextLedgerId(manifest);
    try {
      const png = await generateStill({ model, text: prompt.text, aspectRatio: prompt.aspectRatio, size: SIZE, seed, references: refs });
      writeFileSync(out, png);
      const green = greenCheckFile(out, 1);
      manifest = appendLedger(manifest, {
        id: ledgerId, kind: "still", model, promptId: prompt.id, seed, outputs: [out], estimatedCostUsd: cost,
        createdAt: new Date().toISOString(), status: green.ok ? "ok" : "rejected",
        note: green.ok ? undefined : `green check failed, worst fraction ${green.worstFraction.toFixed(4)}`,
      });
      console.log(`${out} ${green.ok ? "ok" : "REJECTED (green)"}`);
    } catch (e) {
      manifest = appendLedger(manifest, {
        id: ledgerId, kind: "still", model, promptId: prompt.id, seed, outputs: [], estimatedCostUsd: 0,
        createdAt: new Date().toISOString(), status: "failed", note: String(e instanceof Error ? e.message : e).slice(0, 300),
      });
      console.error(`variant ${letter} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    saveManifest(manifest);
  }
}

if (process.argv[1]?.endsWith("generate-still.ts")) {
  const args = process.argv.slice(2);
  void runStill(flag(args, "id"), { run: has(args, "run"), variants: flag(args, "variants") === undefined ? undefined : Number(flag(args, "variants")) }).catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  });
}
