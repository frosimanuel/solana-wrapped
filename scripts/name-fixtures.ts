// D-062 names-only pass over the baked fixtures: names every token ref that still shows its truncated mint, with ONE
// Helius DAS getAssetBatch call per wallet (native SOL and wSOL map to SOL with no call). No re-bake: figures, mints and
// every other field stay as they were. Patches only `symbol` fields in fixtures/report/<address>.json and adds the calls
// to <address>.meta.json. Run `pnpm demo:rerender` afterwards: the punchline text carries the names.
//
//   set -a; source .env; set +a; pnpm name:fixtures [--max-calls 10] [address...]
//
// Never prints a key (the client builds the URL; nothing here logs it). Zero CoinGecko calls.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createHeliusClient } from "../lib/clients/helius";
import { nameUnnamed, unnamedMints } from "../lib/report/stages/names";

type Json = Record<string, unknown>;

const ADDRESS_FILE = /^[1-9A-HJ-NP-Za-km-z]{32,44}\.json$/;
const CALL_KEY = "helius:getAssetBatch";

export interface NamesPassResult {
  readonly report: Json;
  readonly meta: Json;
  readonly calls: number;
  readonly named: number;
  readonly before: number;
  readonly after: number;
}

/** Pure given a naming client: the fixture with names patched, and its meta with the call added. Key order is kept. */
export async function nameFixture(
  report: Json,
  meta: Json,
  helius: Parameters<typeof nameUnnamed>[1],
  countCalls: () => number,
): Promise<NamesPassResult> {
  const before = unnamedMints(report).length;
  const callsBefore = countCalls();
  const out = await nameUnnamed(report, helius);
  const calls = countCalls() - callsBefore;
  const patched = out.report as Json;
  const after = unnamedMints(patched).length;
  if (calls === 0) return { report: patched, meta, calls, named: out.named, before, after };

  const counts = { ...(meta.calls as Json) };
  counts.helius = Number(counts.helius ?? 0) + calls;
  const byStage = { ...(meta.byStage as Record<string, Json>) };
  byStage.render = { ...(byStage.render ?? {}), [CALL_KEY]: calls };
  return { report: patched, meta: { ...meta, calls: counts, byStage }, calls, named: out.named, before, after };
}

function main(): Promise<number> {
  return run();
}

async function run(): Promise<number> {
  const dir = path.resolve(process.cwd(), "fixtures/report");
  const args = process.argv.slice(2);
  const maxIndex = args.indexOf("--max-calls");
  const maxCalls = maxIndex === -1 ? 10 : Number(args[maxIndex + 1]);
  const addresses = args.filter((a, i) => !a.startsWith("--") && (maxIndex === -1 || i !== maxIndex + 1));
  const files =
    addresses.length > 0
      ? addresses.map((a) => path.join(dir, `${a}.json`))
      : readdirSync(dir).filter((n) => ADDRESS_FILE.test(n)).sort().map((n) => path.join(dir, n));

  const helius = createHeliusClient({ maxCalls });
  let spent = 0;
  for (const file of files) {
    const metaFile = file.replace(/\.json$/, ".meta.json");
    if (!existsSync(file) || !existsSync(metaFile)) {
      console.error(`missing fixture or meta: ${path.basename(file)}`);
      return 2;
    }
    const report = JSON.parse(readFileSync(file, "utf8")) as Json;
    const meta = JSON.parse(readFileSync(metaFile, "utf8")) as Json;
    const result = await nameFixture(report, meta, helius, () => helius.usage().calls);
    spent += result.calls;
    if (result.after > 0) console.error(`${path.basename(file)}: ${result.after} mint(s) Helius could not name stay as they are`);
    writeFileSync(file, `${JSON.stringify(result.report, null, 2)}\n`);
    if (result.calls > 0) writeFileSync(metaFile, `${JSON.stringify(result.meta, null, 2)}\n`);
    console.log(`${path.basename(file)}: truncated names ${result.before} -> ${result.after}, helius calls ${result.calls}, coingecko calls 0`);
  }
  console.log(`total helius calls ${spent}`);
  return 0;
}

const isEntry = process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isEntry) void main().then((code) => process.exit(code));
