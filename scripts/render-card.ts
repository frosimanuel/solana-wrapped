/**
 * Renders the demo share card and the unknown-share fallback to PNG, offline.
 * Usage: pnpm tsx scripts/render-card.ts [demoPng] [fallbackPng]
 * Run from the repo root (fonts are read from ./public/fonts).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { buildSharePayload } from "@/lib/api/share-card";
import { loadAttributionLogo, loadCardFonts, totalFontBytes } from "@/lib/card/fonts";
import { respondWithCard } from "@/lib/card/respond";
import type { Report } from "@/lib/report/types";

const DEFAULT_DIR = "data/cards";

async function main(): Promise<void> {
  const demoPath = process.argv[2] ?? join(DEFAULT_DIR, "demo.png");
  const fallbackPath = process.argv[3] ?? join(DEFAULT_DIR, "fallback.png");
  const report = JSON.parse(await readFile("fixtures/report/demo-report.json", "utf8")) as Report;
  const payload = buildSharePayload(report, Date.now());

  const jobs = [
    { path: demoPath, loadPayload: async () => payload },
    { path: fallbackPath, loadPayload: async () => null },
  ];
  for (const job of jobs) {
    const res = await respondWithCard("demoshare01", { loadPayload: job.loadPayload, loadFonts: loadCardFonts, loadLogo: loadAttributionLogo });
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
