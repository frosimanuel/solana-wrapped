// Bakes committed demo reports (D-014): fixtures/report/<address>.json plus <address>.meta.json.
// Live run only: needs SMOKE_LIVE=1 and the provider keys in the environment. Never prints a key.
//
//   pnpm demo:bake --out <scratch dir> [--max-total 300] [--promote] <address[:cap]>...
//
//   pnpm demo:bake --nfts-only --out <scratch dir> [--promote] <address>...
//
// --nfts-only  patch mode: read the existing fixtures/report/<address>.json, add extras.nfts with ONE Helius DAS call
//              (getAssetsByOwner; each wallet has its own budget of 3 calls: the call plus two retries), re-render
//              punchlines and metrics, write the pair to --out. No CoinGecko call, no re-bake. A full or malformed page
//              is written without extras.nfts and says so. A failed call (budget, HTTP, key) writes nothing for that
//              wallet, is not promoted, and makes the run exit 1.
// --out        scratch dir for the report and meta pair (default: fixtures/report/, the old behaviour).
// address:cap  per-wallet CoinGecko cap (wave-c.md 3.4: 1.25x the cost-model estimate). A wallet that passes it aborts alone.
// --max-total  running CoinGecko cap across all wallets; the run stops when it is spent.
// --promote    copy each wallet from --out into fixtures/report/ only as a validated pair (report plus meta).
import path from "node:path";
import { bakeGuard, bakeWallet, NFTS_PATCH_CALLS_PER_WALLET, patchNftsTargets, promotePair, type CallLimit } from "../lib/report/demo-bake";
import { DEMO_REPORT_DIR } from "../lib/report/demo";
import { createHeliusClient } from "../lib/clients/helius";
import { readLimits } from "../lib/report/constants";

interface Target {
  readonly address: string;
  readonly cap: number | null;
}

interface Args {
  readonly out: string | null;
  readonly maxTotal: number;
  readonly promote: boolean;
  readonly targets: readonly Target[];
}

function parseArgs(argv: readonly string[]): Args {
  let out: string | null = null;
  let maxTotal = Number.POSITIVE_INFINITY;
  let promote = false;
  const targets: Target[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? "";
    if (arg === "") continue;
    if (arg === "--out") {
      out = argv[i + 1] ?? null;
      i += 1;
    } else if (arg === "--max-total") {
      maxTotal = Number(argv[i + 1]);
      i += 1;
    } else if (arg === "--promote") {
      promote = true;
    } else if (arg === "--nfts-only") {
      continue;
    } else {
      const [address = "", cap] = arg.split(":");
      targets.push({ address, cap: cap === undefined ? null : Number(cap) });
    }
  }
  return { out, maxTotal, promote, targets };
}

async function patchNfts(args: Args): Promise<number> {
  if (args.out === null) return 2;
  const outDir = args.out;
  // One budgeted client per wallet (NFTS_PATCH_CALLS_PER_WALLET calls each), never one shared budget across the list.
  const results = await patchNftsTargets(
    args.targets.map((t) => t.address),
    { outDir, makeClient: () => createHeliusClient({ env: process.env, maxCalls: NFTS_PATCH_CALLS_PER_WALLET }) },
  );
  let failed = 0;
  for (const r of results) {
    if (r.outcome === "failed") {
      failed += 1;
      console.error(`FAILED ${r.address}: ${r.error ?? "unknown error"} (helius calls ${r.calls}; nothing written, not promoted)`);
      continue;
    }
    const what = r.outcome === "patched" ? "patched" : `written WITHOUT extras.nfts (${r.reason ?? "untrustworthy page"}: the NFT screen skips)`;
    console.log(`${what} ${r.address} -> ${r.file ?? "?"} (helius calls ${r.calls})`);
    if (args.promote) {
      const promoted = promotePair(path.resolve(process.cwd(), outDir), path.resolve(process.cwd(), DEMO_REPORT_DIR), r.address);
      console.log(promoted.ok ? `promoted ${r.address}` : `NOT promoted ${r.address}: ${promoted.reason}`);
      if (!promoted.ok) failed += 1;
    }
  }
  const total = results.reduce((sum, r) => sum + r.calls, 0);
  console.log(`total helius calls ${total}, failed ${failed} of ${results.length}`);
  return failed === 0 ? 0 : 1;
}

async function main(): Promise<number> {
  if (process.argv.includes("--nfts-only")) {
    const parsed = parseArgs(process.argv.slice(2));
    if (parsed.out === null || parsed.targets.length === 0) {
      console.error("--nfts-only needs --out <scratch dir> and at least one address");
      return 2;
    }
    if ((process.env.HELIUS_API_KEY ?? "") === "" || process.env.SMOKE_LIVE !== "1") {
      console.error("refused: --nfts-only needs SMOKE_LIVE=1 and HELIUS_API_KEY");
      return 2;
    }
    return patchNfts(parsed);
  }
  const guard = bakeGuard(process.env);
  if (!guard.ok) {
    console.error(`refused: ${guard.reason}`);
    return 2;
  }
  const args = parseArgs(process.argv.slice(2));
  const targets = args.targets.length > 0 ? args.targets : readLimits(process.env).demoWallets.map((address) => ({ address, cap: null }));
  if (targets.length === 0) {
    console.error("no addresses: pass them as arguments or set DEMO_WALLETS");
    return 2;
  }
  if (args.promote && args.out === null) {
    console.error("--promote needs --out (a scratch dir to promote from)");
    return 2;
  }
  let spentTotal = 0;
  let failed = 0;
  for (const target of targets) {
    const remaining = args.maxTotal - spentTotal;
    if (remaining <= 0) {
      console.error(`stopped: --max-total ${args.maxTotal} spent, ${target.address} not baked`);
      failed += 1;
      continue;
    }
    const limit: CallLimit = { max: Math.min(target.cap ?? Number.POSITIVE_INFINITY, remaining), spent: 0 };
    try {
      const file = await bakeWallet(target.address, { env: process.env, limit, ...(args.out === null ? {} : { outDir: args.out }) });
      console.log(`baked ${target.address} -> ${file} (coingecko attempts ${limit.spent}, cap ${limit.max})`);
      if (args.promote && args.out !== null) {
        const promoted = promotePair(path.resolve(process.cwd(), args.out), path.resolve(process.cwd(), DEMO_REPORT_DIR), target.address);
        console.log(promoted.ok ? `promoted ${target.address}` : `NOT promoted ${target.address}: ${promoted.reason}`);
        if (!promoted.ok) failed += 1;
      }
    } catch (err) {
      failed += 1;
      const reason = err instanceof Error ? `${err.name}: ${err.message}` : "unknown error";
      console.error(`FAILED ${target.address} after ${limit.spent} coingecko attempts (cap ${limit.max}): ${reason}`);
    }
    spentTotal += limit.spent;
  }
  console.log(`total coingecko attempts ${spentTotal}${Number.isFinite(args.maxTotal) ? ` of ${args.maxTotal}` : ""}, failed ${failed}`);
  return failed === 0 ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(err instanceof Error ? `${err.name}: ${err.message}` : "unknown error");
    process.exit(1);
  },
);
