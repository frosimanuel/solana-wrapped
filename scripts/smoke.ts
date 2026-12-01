// Live smoke. Runs only with SMOKE_LIVE=1. Never prints keys.
import { createCoinGeckoClient } from "../lib/clients/coingecko";
import { parseWalletAddress } from "../lib/solana/address";

async function main(): Promise<number> {
  const parsed = parseWalletAddress(process.env.SMOKE_ADDRESS ?? "");
  if (!parsed.ok) {
    console.error(`SMOKE_ADDRESS invalid (${parsed.reason})`);
    return 2;
  }
  if (process.env.SMOKE_LIVE !== "1") {
    console.log("skipped (no SMOKE_LIVE)");
    return 1;
  }
  const to = Math.floor(Date.now() / 1000);
  const from = to - 7 * 24 * 3600;
  const rows = await createCoinGeckoClient().getSolDailyUsd(from, to);
  console.log(`getSolDailyUsd rows: ${rows.length}`);
  return rows.length > 0 ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(err instanceof Error ? `${err.name}: ${err.message}` : "unknown error");
    process.exit(1);
  },
);
