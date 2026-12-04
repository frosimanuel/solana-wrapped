// C3 scout probe (wave-c.md 3.3): wallet PnL for the holder candidates, one call each, to pick the holder fixture.
// Live: needs SMOKE_LIVE=1 and COINGECKO_API_KEY in the environment. Prints numbers only, never a key.
import { createCoinGeckoClient } from "../lib/clients/coingecko";
import { createMemoryCache } from "../lib/cache/memory";

async function main(): Promise<number> {
  if (process.env.SMOKE_LIVE !== "1") {
    console.error("refused: set SMOKE_LIVE=1");
    return 2;
  }
  const addresses = process.argv.slice(2).filter((a) => a !== "");
  const client = createCoinGeckoClient({ env: process.env, cache: createMemoryCache() });
  for (const address of addresses) {
    const pnl = await client.getWalletPnl(address);
    if (pnl === null) {
      console.log(`${address} no pnl (404)`);
      continue;
    }
    const gross = Math.abs(pnl.realizedUsd) + Math.abs(pnl.unrealizedUsd);
    const share = gross === 0 ? 0 : Math.abs(pnl.unrealizedUsd) / gross;
    console.log(`${address} realized ${pnl.realizedUsd} unrealized ${pnl.unrealizedUsd} tokens ${pnl.tokens} unrealizedShare ${share.toFixed(2)}`);
  }
  console.log(`calls ${JSON.stringify(client.budget.stats())}`);
  return 0;
}

main().then((c) => process.exit(c), (e: unknown) => { console.error(e instanceof Error ? e.message : "error"); process.exit(1); });
