// Cold-cache per-stage call measurement. Live: needs SMOKE_LIVE=1 and both keys. Writes only under MEASURE_OUT_DIR
// (never fixtures/). The pipeline runs over a throwaway memory cache, so every run starts cold.
// Usage: MEASURE_OUT_DIR=<dir> pnpm tsx --conditions=react-server scripts/measure-stages.ts <address…>
import { bakeGuard, bakeWallet } from "../lib/report/demo-bake";

async function main(): Promise<number> {
  const guard = bakeGuard(process.env);
  if (!guard.ok) {
    console.error(`refused: ${guard.reason}`);
    return 2;
  }
  const outDir = process.env.MEASURE_OUT_DIR ?? "";
  if (outDir === "" || /(^|\/)fixtures(\/|$)/.test(outDir)) {
    console.error("refused: set MEASURE_OUT_DIR to a directory outside fixtures/");
    return 2;
  }
  const addresses = process.argv.slice(2).filter((a) => a !== "");
  for (const address of addresses) {
    const file = await bakeWallet(address, { env: process.env, outDir });
    console.log(`measured ${address} -> ${file}`);
  }
  return 0;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(err instanceof Error ? `${err.name}: ${err.message}` : "unknown error");
    process.exit(1);
  },
);
