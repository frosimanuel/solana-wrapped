/**
 * The pilot in one command. Dry run by default: prints every call and the estimated total, spends nothing.
 *   pnpm motion:pilot                       dry run, whole pilot
 *   pnpm motion:pilot --run --budget 12     real run, refuses if the estimate is over the budget
 *   pnpm motion:pilot --stage lasts --run --budget 4
 * Stages, in order: firsts (first-frame stills), lasts (last frames, referencing the picked first), clips (image to
 * video), post (encode, poster, green check, manifest asset). Between firsts and lasts, look at the stills and write
 * the winner per still into scripts/motion/picks.json ({"gift-first": "b"}); the default pick is "a".
 */
import { join } from "node:path";
import { estimateClip, estimateStill, wouldExceedCap } from "./lib/cost";
import { flag, has, loadManifest, loadPrompts } from "./lib/io";
import { totalSpentUsd } from "./lib/manifest";
import { WORK_DIR } from "./lib/paths";
import { runClip } from "./generate-clip";
import { runStill } from "./generate-still";
import { spawnSync } from "node:child_process";

const STAGES = ["firsts", "lasts", "clips", "post"] as const;
type Stage = (typeof STAGES)[number];
const ASSETS: Readonly<Record<string, string>> = { "gift-clip": "intro-gift", "grave-clip": "graveyard-coin" };

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const only = flag(args, "stage");
  const stages: readonly Stage[] = only === undefined ? STAGES : STAGES.filter((s) => s === only);
  if (stages.length === 0) throw new Error(`unknown stage ${String(only)}; use ${STAGES.join(", ")}`);
  const run = has(args, "run");
  const budget = Number(flag(args, "budget") ?? "0");
  const manifest = loadManifest();
  const prompts = loadPrompts();
  const model = manifest.models.image;
  const stills = prompts.filter((p) => p.kind === "still");
  const clips = prompts.filter((p) => p.kind === "clip");
  const isFirst = (id: string): boolean => id.endsWith("-first");

  let estimate = 0;
  const plan: string[] = [];
  for (const s of stills) {
    const stage: Stage = isFirst(s.id) ? "firsts" : "lasts";
    if (!stages.includes(stage)) continue;
    const cost = estimateStill({ model, size: "1K", count: s.variants });
    estimate += cost;
    plan.push(`${stage}  ${s.id} x${s.variants}  ${cost.toFixed(3)} USD`);
  }
  if (stages.includes("clips")) {
    for (const c of clips) {
      const cost = estimateClip({ resolution: c.resolution, seconds: c.seconds, inputImages: c.lastFrame === undefined ? 1 : 2 });
      estimate += cost;
      plan.push(`clips  ${c.id} ${c.seconds}s ${c.resolution}  ${cost.toFixed(3)} USD`);
    }
  }
  console.log(plan.join("\n"));
  console.log(`estimated total ${estimate.toFixed(3)} USD; already spent ${totalSpentUsd(manifest).toFixed(3)}; cap ${manifest.spendCapUsd}; budget ${budget}`);
  if (!run) {
    console.log("dry run: nothing spent. Add --run --budget <usd> to go.");
    return;
  }
  if (!(budget > 0)) throw new Error("--run needs --budget <usd>");
  if (estimate > budget) throw new Error(`estimate ${estimate.toFixed(3)} is over --budget ${budget}; stopping`);
  if (wouldExceedCap({ spentUsd: totalSpentUsd(manifest), batchUsd: estimate, capUsd: manifest.spendCapUsd })) {
    throw new Error("estimate would cross the manifest spend cap; stopping");
  }

  for (const stage of stages) {
    if (stage === "firsts" || stage === "lasts") {
      for (const s of stills) if ((stage === "firsts") === isFirst(s.id)) await runStill(s.id, { run: true });
    }
    if (stage === "clips") for (const c of clips) await runClip(c.id, { run: true });
    if (stage === "post") {
      for (const c of clips) {
        const m = loadManifest();
        const raw = [...m.ledger].reverse().find((e) => e.promptId === c.id && e.kind === "clip" && e.status === "ok")?.outputs[0];
        const asset = ASSETS[c.id];
        if (raw === undefined || asset === undefined) throw new Error(`no raw clip for ${c.id}; run the clips stage`);
        const r = spawnSync("pnpm", ["-s", "tsx", join("scripts/motion/postprocess.ts"), "--in", raw, "--id", asset, "--prompt", c.id, "--size", "540x960"], { stdio: "inherit", env: { ...process.env, MOTION_WORK_DIR: WORK_DIR } });
        if (r.status !== 0) throw new Error(`postprocess failed for ${c.id}`);
      }
    }
  }
}

void main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
