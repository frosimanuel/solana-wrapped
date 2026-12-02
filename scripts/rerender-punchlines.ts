// Re-renders the punchlines stored in the baked fixtures/report/<address>.json, offline (lane 15).
// Same selection path as the bake (toSlideViewModel -> selectDeck, copied into the report by
// lib/report/stages/pipeline.ts). Writes back only `punchlines`. Zero provider calls, no keys needed.
// Run twice: the second run changes nothing (selection is a pure function of the stored report).
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { reportSchema } from "../lib/report/types";
import { toSlideViewModel } from "../lib/slides/view-model";

type Json = Record<string, unknown>;

const ADDRESS_FILE = /^[1-9A-HJ-NP-Za-km-z]{32,44}\.json$/;

/** Pure: the fixture with only `punchlines` re-picked from its own stored data. Key order is kept. */
export function rerenderReport(fixture: Json): Json {
  const report = reportSchema.parse(fixture);
  const vm = toSlideViewModel(report);
  const punchlines: Record<string, unknown> = {};
  for (const slide of vm.slides) punchlines[slide.key] = slide.punchlines;
  return { ...fixture, punchlines };
}

export interface RerenderResult {
  readonly file: string;
  readonly changed: boolean;
}

/** Reads one fixture, re-renders it and writes it back only when the text differs. */
export function rerenderFile(file: string): RerenderResult {
  const before = readFileSync(file, "utf8");
  const after = `${JSON.stringify(rerenderReport(JSON.parse(before) as Json), null, 2)}\n`;
  if (after === before) return { file, changed: false };
  writeFileSync(file, after);
  return { file, changed: true };
}

export function fixtureFiles(dir: string): readonly string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => ADDRESS_FILE.test(name))
    .sort()
    .map((name) => path.join(dir, name));
}

function main(): number {
  const dir = path.resolve(process.cwd(), "fixtures/report");
  const args = process.argv.slice(2).filter((a) => a !== "");
  const files = args.length > 0 ? args.map((a) => path.join(dir, `${a}.json`)) : fixtureFiles(dir);
  if (files.length === 0) {
    console.error("no fixtures found");
    return 2;
  }
  for (const f of files) {
    const r = rerenderFile(f);
    console.log(`${r.changed ? "rewrote  " : "unchanged"} ${path.basename(f)}`);
  }
  return 0;
}

const isEntry = process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isEntry) process.exit(main());
