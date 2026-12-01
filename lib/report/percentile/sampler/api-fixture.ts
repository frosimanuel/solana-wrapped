import { readFileSync } from "node:fs";
import path from "node:path";
import type { Candle } from "../../graveyard/types";
import { parseWalletTradeRows } from "../rows";
import type { CgSampleApi, WalletTradesPage } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function readFixture(root: string, name: string): any {
  return JSON.parse(readFileSync(path.join(root, "fixtures", "coingecko", name), "utf8"));
}

/**
 * Offline stand-in for CoinGecko built from committed fixtures. Used by the dry run; makes no network call.
 * `newestFrom` is the `from` of window W1: that window gets the Hq48 page, every other window is empty.
 */
export function createFixtureApi(newestFrom: number, root: string = process.cwd()): CgSampleApi {
  const poolTrades = readFixture(root, "pool-trades-page.json");
  const w1Rows = parseWalletTradeRows(readFixture(root, "wallet-trades-Hq48-30d.json"));
  const ohlcv = readFixture(root, "ohlcv-day-dead-HOMELESS.json");
  const addresses: string[] = poolTrades.data.map((r: { attributes: { tx_from_address: string } }) => r.attributes.tx_from_address);

  return {
    async listPools(source, page) {
      return Array.from({ length: 20 }, (_, i) => `fixture-pool-${source}-${page}-${i}`);
    },
    async poolTradeAddresses() {
      return { addresses, nextCursor: "fixture-cursor" };
    },
    async walletTrades(_wallet, from, _to, cursor): Promise<WalletTradesPage> {
      const isNewest = from === newestFrom && cursor === null;
      return { rows: isNewest ? w1Rows : [], nextCursor: null };
    },
    async tokenOhlcvDay(): Promise<readonly Candle[]> {
      return ohlcv.data.attributes.ohlcv_list as Candle[];
    },
  };
}
