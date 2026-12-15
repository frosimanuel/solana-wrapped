// The receipt's "Data sources" block, as data: which provider endpoint produced what for THIS wallet. Pure: every count is
// read from the Report (never from call logs, never estimated); a row is left out when the report holds nothing for it, and
// a row whose count the report does not hold is written without a number. `paths` names the report fields each count was
// read from (dotted; `.length` for an array's size; `[key=value]` filters an array), so a reader can check any figure.
import { receiptStrings, type Locale } from "./i18n";
import type { Report } from "@/lib/report/types";

export interface DataSourceRow {
  readonly provider: "CoinGecko" | "Helius";
  /** The endpoint path as called (placeholders in braces). Rendered in a <code> element. */
  readonly endpoint: string;
  /** Plain-language sentence: what this endpoint produced for this wallet. */
  readonly produced: string;
  /** Report fields the counts in `produced` were read from. Empty when the sentence carries no count. */
  readonly paths: readonly string[];
}

const SOL_PRICE = "coins/solana/market_chart/range";
const CURRENT_PRICES = "onchain/simple/networks/solana/token_price/{mints}";
const TOKEN_OHLCV = "onchain/networks/solana/tokens/{mint}/ohlcv/day";
const TOKEN_POOLS = "onchain/networks/solana/tokens/{mint}/pools";
const POOL_OHLCV = "onchain/networks/solana/pools/{pool}/ohlcv/day";
const TOKEN_INFO = "onchain/networks/solana/tokens/{mint}/info";
const TOP_TRADERS = "onchain/networks/solana/tokens/{mint}/top_traders";
const WALLET_BALANCES = "onchain/wallets/{address}/balances";
const HELIUS_TRANSACTIONS = "getTransactionsForAddress";
const HELIUS_PARSED = "parsed-events/transactions";
const HELIUS_NFTS = "getAssetsByOwner";

/** Sentences for the CoinGecko price-history row and the notes that follow it, from `coverage` alone. */
function priceRows(report: Report, locale: Locale): readonly DataSourceRow[] {
  const t = receiptStrings(locale).dataSources;
  const { count } = receiptStrings(locale);
  const c = report.coverage;
  if (c === undefined) return [];
  const rows: DataSourceRow[] = [];
  const notLookedUp = c.tokensRequested - c.tokensPriced - c.tokensFailed;
  const hasBudgetNote = c.pricingBudgetHit && notLookedUp > 0;
  const budgetPaths = ["coverage.pricingBudgetHit", "coverage.tokensRequested", "coverage.tokensPriced", "coverage.tokensFailed"];
  const sentences = [t.priceHistory(count(c.tokensPriced), count(c.tokensRequested))];
  if (c.tokensFailed > 0) sentences.push(t.priceFailed(count(c.tokensFailed)));
  if (hasBudgetNote) sentences.push(t.budgetNote(count(notLookedUp)));
  const paths = ["coverage.tokensPriced", "coverage.tokensRequested"];
  if (c.tokensFailed > 0) paths.push("coverage.tokensFailed");
  rows.push({ provider: "CoinGecko", endpoint: TOKEN_OHLCV, produced: sentences.join(" "), paths: hasBudgetNote ? budgetPaths : paths });
  const poolFilled = c.tokensPoolFilled ?? 0;
  if (poolFilled > 0) {
    rows.push({ provider: "CoinGecko", endpoint: TOKEN_POOLS, produced: t.poolLookup(count(poolFilled)), paths: ["coverage.tokensPoolFilled"] });
    rows.push({ provider: "CoinGecko", endpoint: POOL_OHLCV, produced: t.poolHistory(count(poolFilled)), paths: ["coverage.tokensPoolFilled"] });
  }
  return rows;
}

/** The report's graveyard screen: how many tokens it lists with a death date. */
function graveyardCount(report: Report): number {
  return report.sections.reduce((n, s) => (s.kind === "graveyard" ? n + s.tokens.length : n), 0);
}

function coingeckoRows(report: Report, locale: Locale): readonly DataSourceRow[] {
  const t = receiptStrings(locale).dataSources;
  const { count } = receiptStrings(locale);
  const x = report.extras;
  const rows: DataSourceRow[] = [];
  if (x?.solYear !== undefined) {
    rows.push({ provider: "CoinGecko", endpoint: SOL_PRICE, produced: t.solPrice(count(x.solYear.points.length)), paths: ["extras.solYear.points.length"] });
  }
  if (report.coverage !== undefined && report.coverage.tokensPriced > 0) {
    rows.push({ provider: "CoinGecko", endpoint: CURRENT_PRICES, produced: t.currentPrices, paths: [] });
  }
  rows.push(...priceRows(report, locale));
  const pricedSales = (x?.counterfactuals ?? []).filter((c) => c.priced).length;
  if (pricedSales > 0) {
    rows.push({ provider: "CoinGecko", endpoint: TOKEN_OHLCV, produced: t.counterfactuals(count(pricedSales)), paths: ["extras.counterfactuals[priced=true].length"] });
  }
  const dead = graveyardCount(report);
  if (dead > 0) {
    rows.push({ provider: "CoinGecko", endpoint: TOKEN_OHLCV, produced: t.graveyard(count(dead)), paths: ["sections[kind=graveyard].tokens.length"] });
  }
  const facts = x?.tokenFacts?.length ?? 0;
  if (facts > 0) rows.push({ provider: "CoinGecko", endpoint: TOKEN_INFO, produced: t.tokenInfo(count(facts)), paths: ["extras.tokenFacts.length"] });
  if (x?.peerBest !== undefined) {
    rows.push({ provider: "CoinGecko", endpoint: TOP_TRADERS, produced: t.peerBest(x.peerBest.token.symbol), paths: ["extras.peerBest.token.symbol"] });
  }
  if (x?.holdings !== undefined) {
    rows.push({ provider: "CoinGecko", endpoint: WALLET_BALANCES, produced: t.balances(count(x.holdings.count)), paths: ["extras.holdings.count"] });
  }
  return rows;
}

function heliusRows(report: Report, locale: Locale): readonly DataSourceRow[] {
  const t = receiptStrings(locale).dataSources;
  const { count } = receiptStrings(locale);
  const c = report.coverage;
  const rows: DataSourceRow[] = [];
  if (c !== undefined) {
    const text = c.truncated ? t.transactionsCut(count(c.transactions)) : t.transactions(count(c.transactions));
    const paths = c.truncated ? ["coverage.transactions", "coverage.truncated"] : ["coverage.transactions"];
    rows.push({ provider: "Helius", endpoint: HELIUS_TRANSACTIONS, produced: text, paths });
    if (c.parsedEventsCalls > 0) {
      rows.push({ provider: "Helius", endpoint: HELIUS_PARSED, produced: t.parsedEvents(count(c.parsedEventsCalls)), paths: ["coverage.parsedEventsCalls"] });
    }
  }
  if (report.extras?.nfts !== undefined) {
    rows.push({ provider: "Helius", endpoint: HELIUS_NFTS, produced: t.nfts(count(report.extras.nfts.count)), paths: ["extras.nfts.count"] });
  }
  return rows;
}

/** One row per endpoint that produced something in this report, CoinGecko rows first, then Helius. */
export function buildDataSources(report: Report, locale: Locale): readonly DataSourceRow[] {
  return [...coingeckoRows(report, locale), ...heliusRows(report, locale)];
}
