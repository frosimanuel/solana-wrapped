// Bakes committed demo reports (D-014): fixtures/report/<address>.json plus <address>.meta.json.
// Live run only: needs SMOKE_LIVE=1 and the provider keys in the environment. Never prints a key.
import { bakeGuard, bakeWallet } from "../lib/report/demo-bake";
import { readLimits } from "../lib/report/constants";

async function main(): Promise<number> {
  const guard = bakeGuard(process.env);
  if (!guard.ok) {
    console.error(`refused: ${guard.reason}`);
    return 2;
  }
  const fromArgs = process.argv.slice(2).filter((a) => a !== "");
  const addresses = fromArgs.length > 0 ? fromArgs : [...readLimits(process.env).demoWallets];
  if (addresses.length === 0) {
    console.error("no addresses: pass them as arguments or set DEMO_WALLETS");
    return 2;
  }
  for (const address of addresses) {
    const file = await bakeWallet(address, { env: process.env });
    console.log(`baked ${address} -> ${file}`);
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
