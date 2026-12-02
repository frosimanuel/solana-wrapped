/**
 * Renders the share card to PNG, offline: the two baked wallets to docs/media/cards/<first4>-<last4>.png, plus the
 * demo report and the unknown-share fallback to data/cards/ (gitignored).
 * Usage: pnpm tsx scripts/render-card.ts [--hide-amounts] [--out <dir for the baked wallets>]
 * Run from the repo root (fonts are read from ./public/fonts).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { buildSharePayload, type SharePayload } from "@/lib/api/share-card";
import { loadAttributionLogo, loadCardFonts, totalFontBytes } from "@/lib/card/fonts";
import { respondWithCard } from "@/lib/card/respond";
import { reportSchema } from "@/lib/report/types";

const CARDS_DIR = "docs/media/cards";
const SCRATCH_DIR = "data/cards";
const BAKED = [
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
] as const;

async function payloadFor(file: string): Promise<SharePayload> {
  const report = reportSchema.parse(JSON.parse(await readFile(file, "utf8")));
  return buildSharePayload(report, Date.now());
}

function flagValue(name: string): string | undefined {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
}

async function main(): Promise<void> {
  const hideAmounts = process.argv.includes("--hide-amounts");
  const outDir = flagValue("--out") ?? CARDS_DIR;
  const jobs: { path: string; loadPayload: () => Promise<SharePayload | null> }[] = [];
  for (const address of BAKED) {
    const payload = await payloadFor(join("fixtures/report", `${address}.json`));
    jobs.push({ path: join(outDir, `${address.slice(0, 4)}-${address.slice(-4)}.png`), loadPayload: async () => payload });
  }
  const demo = await payloadFor("fixtures/report/demo-report.json");
  jobs.push({ path: join(SCRATCH_DIR, "demo.png"), loadPayload: async () => demo });
  jobs.push({ path: join(SCRATCH_DIR, "fallback.png"), loadPayload: async () => null });

  for (const job of jobs) {
    const res = await respondWithCard("demoshare01", {
      loadPayload: job.loadPayload,
      loadFonts: loadCardFonts,
      loadLogo: loadAttributionLogo,
      hideAmounts,
    });
    await mkdir(dirname(job.path), { recursive: true });
    await writeFile(job.path, Buffer.from(await res.arrayBuffer()));
    console.log(`${res.status} ${res.headers.get("content-type")} ${res.headers.get("cache-control")} -> ${job.path}`);
  }
  console.log(`font bytes loaded: ${totalFontBytes(await loadCardFonts())}`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
