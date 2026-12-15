// Every word the receipt prints, in English and in Spanish (rioplatense). Numbers never live here: each entry takes the
// figures it prints as arguments and formats them with its locale's `formatNumber`, so both documents carry the same values
// (tests/lib/receipt/i18n.test.ts compares them). The deck's own prose (headlines, sublines, punchlines, method and source
// lines) comes from lib/slides and stays in English: the receipt copies it verbatim and the honesty gate holds it to that.
import type { SlideKey } from "@/lib/content/types";
import { noBasisNoteFor } from "@/lib/slides/view-model";
import { perpsLine } from "@/lib/slides/copy";
import type { ReceiptSeries, ReceiptUnit } from "./types";
import { BRAND_NAME } from "@/lib/content/brand";

export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** `?lang=es` → "es". Anything else, missing or repeated, is the default: the switch is a plain link, never an error. */
export function localeOf(value: string | readonly string[] | undefined): Locale {
  return value === "es" ? "es" : DEFAULT_LOCALE;
}

type PercentileKey = "trades" | "volume" | "profit" | "tokens";

/** One label per named amount, keyed by the field it reads (indices dropped). */
export interface AmountLabels {
  readonly tradeCount: string;
  readonly realizedPnlUsd: string;
  readonly volumeUsd: string;
  readonly tokenCount: string;
  readonly activeDays: string;
  readonly pnlTotalUsd: string;
  readonly pnlUnrealizedShare: string;
  readonly winProfitUsd: string;
  readonly winMultiple: string;
  readonly winHoldDays: string;
  readonly lossUsd: string;
  readonly lossHoldDays: string;
  readonly holdsMedianDays: string;
  readonly holdsLongestDays: string;
  readonly missedUsd: string;
  readonly missedMultiple: string;
  readonly missedDaysBetween: string;
  readonly savedUsd: string;
  readonly savedDropPct: string;
  readonly sells: string;
  readonly winRate: string;
  readonly missedTotalUsd: string;
  readonly savedTotalUsd: string;
  readonly yourResultUsd: string;
  readonly holdSolResultUsd: string;
  readonly solFromUsd: string;
  readonly solToUsd: string;
  readonly livedDays: string;
  readonly busiestSwaps: string;
  readonly busiestVolumeUsd: string;
  readonly topSwaps: string;
  readonly topVolumeUsd: string;
  readonly feesUsd: string;
  readonly feesSol: string;
  readonly failedCount: string;
  readonly tipsUsd: string;
  readonly holdingsValueUsd: string;
  readonly holdingsCount: string;
  readonly airdropsCount: string;
  readonly airdropsValueUsd: string;
  readonly rankBy: (key: PercentileKey) => string;
}

/** One sentence per coverage gap, keyed by the field that sets it. Each takes the counts it names. */
export interface LimitSentences {
  readonly coverageMissing: string;
  /** `deckLine` is the deck's own banner line; `truncatedAt` the ISO day the history stops; `year` the report's year. */
  readonly truncated: (deckLine: string | null, truncatedAt: string | undefined, transactions: number, year: number) => string;
  readonly pricingBudgetHit: (priced: number, requested: number) => string;
  readonly parserOutage: string;
  readonly unlabeledMonths: (count: number) => string;
  readonly malformed: (count: number) => string;
  readonly unpricedSwaps: (count: number) => string;
  readonly noBasis: (count: number) => string | null;
  readonly noPriceHistory: (count: number) => string;
  readonly tokensFailed: (count: number) => string;
  readonly unpricedHoldings: (count: number) => string;
  readonly feesUnknown: string;
  readonly perps: (count: number) => string;
  readonly droppedDust: (count: number) => string;
  readonly droppedUntouched: (count: number) => string;
  readonly holdingsTruncated: string;
  readonly solStoryDropped: (truncatedAt: string, valuedOn: string) => string;
  readonly tipsUnmeasured: string;
}

/** The words of receipt.md around the figures. */
export interface MarkdownStrings {
  readonly title: string;
  readonly wallet: string;
  readonly windowLabel: string;
  /** "Window: 2026-01-01 to 2026-11-13, UTC (2026 so far)". */
  readonly window: (from: string, to: string, period: string) => string;
  readonly generated: string;
  readonly coverage: string;
  readonly format: string;
  readonly coverageNotRecorded: string;
  readonly coverageRead: (transactions: string, priced: string, requested: string) => string;
  readonly historyComplete: string;
  readonly historyCut: (day: string) => string;
  readonly noGaps: string;
  readonly gapsAtEnd: string;
  readonly deckHeading: string;
  readonly noData: string;
  readonly method: string;
  readonly asRead: string;
  readonly from: string;
  readonly source: string;
  readonly amountsHeading: string;
  readonly amountsHeader: string;
  readonly field: string;
  readonly date: string;
  readonly limitsHeading: string;
  readonly limitsNone: string;
  /** Tag after an unmeasured sentence: the field is null, not zero. */
  readonly notMeasured: string;
  readonly data: string;
  readonly tradesThroughHelius: string;
}

/** The "Data sources" block: one sentence per endpoint, each taking the counts it names (already formatted by the caller). */
export interface DataSourceStrings {
  readonly heading: string;
  readonly intro: string;
  readonly coingeckoHeading: string;
  readonly heliusHeading: string;
  readonly solPrice: (points: string) => string;
  readonly currentPrices: string;
  readonly priceHistory: (priced: string, requested: string) => string;
  readonly priceFailed: (count: string) => string;
  readonly budgetNote: (count: string) => string;
  readonly counterfactuals: (count: string) => string;
  readonly graveyard: (count: string) => string;
  readonly poolLookup: (count: string) => string;
  readonly poolHistory: (count: string) => string;
  readonly tokenInfo: (count: string) => string;
  readonly peerBest: (symbol: string) => string;
  readonly balances: (count: string) => string;
  readonly transactions: (count: string) => string;
  readonly transactionsCut: (count: string) => string;
  readonly parsedEvents: (count: string) => string;
  readonly nfts: (count: string) => string;
}

/** The words of the receipt page around the figures. */
export interface PageStrings {
  readonly metadataTitle: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly walletPrefix: string;
  readonly methodLabel: string;
  readonly offDeckHeading: string;
  readonly offDeckBody: string;
  readonly tablesHeading: string;
  readonly seriesValueHeader: Readonly<Record<ReceiptSeries["unit"], string>>;
  readonly dateHeader: string;
  /** Caption tail before the field path: "62 rows, from". */
  readonly captionRows: (rows: string) => string;
  readonly rowsHint: (rows: string) => string;
  readonly scrollInside: string;
  readonly limitsHeading: string;
  readonly limitsNone: string;
  readonly takeHeading: string;
  readonly takeBody: string;
  readonly promptLabel: string;
  readonly copyIdle: string;
  readonly copyDone: string;
  readonly copyFailed: string;
  readonly downloadMarkdown: string;
  readonly downloadJson: string;
  /** The "use it from an AI app" block: the /api/mcp server (lib/mcp/tools.ts). */
  readonly mcpHeading: string;
  readonly mcpBody: string;
  readonly mcpCommandLabel: string;
  readonly mcpCopyIdle: string;
  readonly mcpOtherApps: string;
  readonly tradesThroughHelius: string;
  readonly coverageSources: string;
  readonly coverageNotRecorded: string;
  readonly coveragePriced: (priced: string, requested: string) => string;
  readonly coverageComplete: (day: string) => string;
  readonly coverageCut: (day: string, transactions: string) => string;
  readonly stampReceipt: string;
  readonly stampGenerated: string;
  /** Three-letter months for the page's dates in words, January first. */
  readonly months: readonly string[];
  /** "Nov 13" in English, "13 nov" in Spanish. */
  readonly dayMonth: (day: number, month: string) => string;
  /** "Dec 4, 2026" in English, "4 dic 2026" in Spanish. */
  readonly fullDate: (day: number, month: string, year: string) => string;
  readonly days: (count: number, digits: string) => string;
  readonly shareOf: (digits: string) => string;
  /** The link to the other language, written in that language. */
  readonly switchLabel: string;
  /** The short block near the top that points to /w/<address>/ask (an English page in both locales). */
  readonly askBody: string;
  readonly askLink: string;
  /** The header link to /w/<address>/export (wave 4). */
  readonly exportLink: string;
}

export interface ReceiptStrings {
  /** BCP 47 tag for `lang` attributes. */
  readonly lang: Locale;
  /** A figure with `decimals` places and the locale's thousands separator. The digits are the same in every locale. */
  readonly formatNumber: (value: number, decimals: number) => string;
  /** A count inside a sentence (limits): integers, thousands separated. */
  readonly count: (value: number) => string;
  /** A dollar figure: the sign apart, then the currency mark, then the digits. */
  readonly usd: (digits: string) => string;
  readonly units: Readonly<Record<ReceiptUnit, string>>;
  readonly seriesValueHeader: Readonly<Record<ReceiptSeries["unit"], string>>;
  readonly seriesLabels: Readonly<Record<ReceiptSeries["id"], string>>;
  /** Screen names. English reads the deck's own label, so it has none here. */
  readonly sectionLabels: Readonly<Partial<Record<SlideKey, string>>>;
  /** The window's period in words, or null to print the deck's own period label. */
  readonly period: ((year: string, isYearOver: boolean) => string) | null;
  readonly amounts: AmountLabels;
  readonly limits: LimitSentences;
  /** One sentence per figure the Report never holds (`ReceiptUnmeasured`, keyed by the last part of its path). */
  readonly unmeasured: { readonly swapFeesUsd: string; readonly dailyResultUsd: string };
  readonly markdown: MarkdownStrings;
  readonly prompt: { readonly preamble: string; readonly questions: readonly string[] };
  readonly page: PageStrings;
  readonly dataSources: DataSourceStrings;
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

// ---- English: the strings the receipt shipped with, moved here verbatim ----

function enCount(value: number): string {
  return value.toLocaleString("en-US");
}

function enNumber(value: number, decimals: number): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

const en: ReceiptStrings = {
  lang: "en",
  formatNumber: enNumber,
  count: enCount,
  usd: (digits) => `$${digits}`,
  units: { usd: "USD", sol: "SOL", count: "count", days: "days", multiple: "times", share: "share", pct: "percent" },
  seriesValueHeader: { swaps: "Swaps", usd: "USD" },
  seriesLabels: { activeDays: "Days you traded (UTC) and swaps that day", solWeekly: "SOL price in USD, one point a week" },
  sectionLabels: {},
  period: null,
  amounts: {
    tradeCount: "Trades",
    realizedPnlUsd: "Profit or loss on what you sold",
    volumeUsd: "Dollars moved in trades",
    tokenCount: "Tokens traded",
    activeDays: "Days with a trade",
    pnlTotalUsd: "Profit or loss, sold and still held",
    pnlUnrealizedShare: "Share of that result still unsold",
    winProfitUsd: "Best trade: profit",
    winMultiple: "Best trade: times the money",
    winHoldDays: "Best trade: days held",
    lossUsd: "Toughest trade: loss",
    lossHoldDays: "Toughest trade: days held",
    holdsMedianDays: "Typical hold: median days from first buy to last sale",
    holdsLongestDays: "Longest hold: days from first buy to last sale",
    missedUsd: "Sold, then it climbed: dollars left behind",
    missedMultiple: "Sold, then it climbed: peak over sale price",
    missedDaysBetween: "Sold, then it climbed: days from sale to peak",
    savedUsd: "Sold before a fall: dollars saved",
    savedDropPct: "Sold before a fall: percent it fell",
    sells: "Sales",
    winRate: "Share of priced sales above what you paid",
    missedTotalUsd: "Total left behind by selling early",
    savedTotalUsd: "Total saved by selling before a fall",
    yourResultUsd: "Your result over the window",
    holdSolResultUsd: "Result if you had held SOL instead",
    solFromUsd: "SOL price at the start",
    solToUsd: "SOL price at the end",
    livedDays: "Stopped trading: days it lived after your first trade",
    busiestSwaps: "Busiest day: swaps",
    busiestVolumeUsd: "Busiest day: dollars moved",
    topSwaps: "Most traded: swaps",
    topVolumeUsd: "Most traded: dollars moved",
    feesUsd: "Network fees in dollars",
    feesSol: "Network fees in SOL",
    failedCount: "Failed transactions",
    tipsUsd: "Jito tips in dollars",
    holdingsValueUsd: "Value held now",
    holdingsCount: "Tokens held now",
    airdropsCount: "Airdrops received",
    airdropsValueUsd: "Airdrops: dollar value",
    rankBy: (key) => `Rank by ${key}: top percent of sampled wallets`,
  },
  limits: {
    coverageMissing: "This report was made before we kept a coverage record, so its gaps are not listed.",
    truncated: (deckLine) => deckLine ?? "This wallet has more history than we read: the newest transactions are not in this receipt.",
    pricingBudgetHit: (priced, requested) =>
      `We reached our limit of CoinGecko price lookups for this report: ${enCount(priced)} of ${enCount(requested)} tokens have prices, and the other tokens have no price in this report.`,
    parserOutage: "The service that names which app a trade went through was down, so trades are not labeled by app. Amounts are still exact.",
    unlabeledMonths: (c) => `${enCount(c)} ${plural(c, "month has", "months have")} trades without an app label. Amounts are still exact.`,
    malformed: (c) => `${enCount(c)} ${plural(c, "transaction", "transactions")} came back in a shape we could not read and ${plural(c, "is", "are")} left out.`,
    unpricedSwaps: (c) => `${enCount(c)} ${plural(c, "swap", "swaps")} had no CoinGecko price on the day, so ${plural(c, "it carries", "they carry")} no dollar amount.`,
    noBasis: noBasisNoteFor,
    noPriceHistory: (c) => `${enCount(c)} ${plural(c, "time", "times")} a token had no daily price history on CoinGecko, so it carries no dollar amount.`,
    tokensFailed: (c) => `CoinGecko had no price history at all for ${enCount(c)} ${plural(c, "token", "tokens")} (dead or unknown).`,
    unpricedHoldings: (c) => `${enCount(c)} ${plural(c, "token", "tokens")} still held had no price, so ${plural(c, "it is", "they are")} left out of the dollar figures.`,
    feesUnknown: "Network fees were not available for this report, so they are not counted.",
    perps: perpsLine,
    droppedDust: (c) => `${enCount(c)} tiny unsolicited token ${plural(c, "transfer was", "transfers were")} skipped as spam.`,
    droppedUntouched: (c) =>
      `${enCount(c)} ${plural(c, "transaction", "transactions")} listed this address without moving its balances, so ${plural(c, "it is", "they are")} not counted.`,
    holdingsTruncated: "The balance list we can read was cut, so what you hold now shows the top tokens we could see.",
    solStoryDropped: (truncatedAt, valuedOn) =>
      `The comparison with simply holding SOL is left out. Your trades stop on ${truncatedAt}, but both sides of that comparison are valued on ${valuedOn}, outside this window.`,
    tipsUnmeasured: "Tips paid to Jito validators were not measured, so this receipt has no figure for them. Network and priority fees are counted.",
  },
  unmeasured: {
    swapFeesUsd:
      "Swap and launchpad fees (pool, pump.fun and app fees) are not in the fee total. They are already inside what you paid and received on each trade, so they show up in your profit or loss and are not split out.",
    dailyResultUsd:
      "This receipt has no profit or loss by day or by week, only how many swaps you made each day. It can't name your best or worst week.",
  },
  markdown: {
    title: "Solana Wrapped receipt",
    wallet: "Wallet",
    windowLabel: "Window",
    window: (from, to, period) => `${from} to ${to}, UTC (${period})`,
    generated: "Report generated",
    coverage: "Coverage",
    format: "Format: receipt v1. Every amount below names the field it comes from.",
    coverageNotRecorded: "not recorded for this report.",
    coverageRead: (transactions, priced, requested) => `${transactions} transactions read, ${priced} of ${requested} tokens priced`,
    historyComplete: "History complete for the window.",
    historyCut: (day) => `History cut on ${day}.`,
    noGaps: "No gaps recorded.",
    gapsAtEnd: "Gaps are listed at the end.",
    deckHeading: "The deck, screen by screen",
    noData: "No data",
    method: "Method",
    asRead: "as read, no pricing",
    from: "from",
    source: "Source",
    amountsHeading: "Amounts",
    amountsHeader: "| Field | What | Token | Mint | Date | Value | Unit |",
    field: "Field",
    date: "Date",
    limitsHeading: "What this receipt does not cover",
    limitsNone: "No gaps were recorded for this report.",
    notMeasured: "not measured: the field is null, not zero",
    data: "Data",
    tradesThroughHelius: "Trades read from Solana through Helius.",
  },
  prompt: {
    preamble:
      "Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing.",
    questions: [
      "What did I miss by selling too early, and what did I win?",
      "Which of my tokens died, and when did each one stop trading?",
      "What was my best decision of the year, and what was my worst?",
      "What would simply holding SOL have paid, next to what I actually did?",
      "Where does this receipt have gaps in coverage, and which answers above could they change?",
      "Going only by this receipt, what is one thing I should do differently next year?",
    ],
  },
  dataSources: {
    heading: "Data sources",
    intro: "Where this receipt's numbers come from, endpoint by endpoint, with what each one gave this wallet. Every count is read from the report.",
    coingeckoHeading: "CoinGecko",
    heliusHeading: "Helius",
    solPrice: (points) => `The price of SOL in dollars across the year (${points} weekly points), used to value SOL and to compare with simply holding it.`,
    currentPrices: "Today's price of the tokens we priced, used to value what you still hold.",
    priceHistory: (priced, requested) => `Daily price history for ${priced} of ${requested} tokens. Each swap is priced at that day's close; the same history finds the sales that came before a rise and the tokens that stopped trading.`,
    priceFailed: (count) => `${count} tokens have no price history on CoinGecko (dead or unknown).`,
    budgetNote: (count) => `${count} more tokens were not looked up because of our per-wallet call budget.`,
    counterfactuals: (count) => `${count} sold tokens checked against the days after the sale (a rise you missed or a fall you dodged).`,
    graveyard: (count) => `${count} tokens in the graveyard, each with a death date taken from the last day it traded with real volume.`,
    poolLookup: (count) => `Finds the pool a token traded in, for ${count} tokens whose own history had gaps.`,
    poolHistory: (count) => `Fills the missing days from that pool's daily candles, for ${count} tokens (for example days before a pump.fun token graduated).`,
    tokenInfo: (count) => `Name, today's category tags and holder count for ${count} tokens.`,
    peerBest: (symbol) => `The best realized profit of other traders in ${symbol}, to set against yours.`,
    balances: (count) => `What the wallet holds now: ${count} tokens, valued today.`,
    transactions: (count) => `${count} transactions read from the chain: the list of your swaps.`,
    transactionsCut: (count) => `${count} transactions read from the chain, then stopped at the transaction cap: the list of your swaps.`,
    parsedEvents: (count) => `Labels for the swaps (which app, such as Jupiter or pump.fun) in ${count} calls.`,
    nfts: (count) => `${count} NFTs the wallet holds now.`,
  },
  page: {
    metadataTitle: "Your Solana year, the receipt",
    eyebrow: `${BRAND_NAME} · the receipt`,
    title: "Your year, line by line",
    walletPrefix: "Wallet ",
    methodLabel: "Method",
    offDeckHeading: "In the report, not on a screen",
    offDeckBody: "Numbers the report holds for screens your deck did not show.",
    tablesHeading: "Day by day",
    seriesValueHeader: { usd: "SOL in USD", swaps: "Swaps" },
    dateHeader: "Date (UTC)",
    captionRows: (rows) => `${rows} rows, from`,
    rowsHint: (rows) => `${rows} rows`,
    scrollInside: "scroll inside the table",
    limitsHeading: "What this receipt does not cover",
    limitsNone: "No gaps were recorded for this report.",
    takeHeading: "Take it with you",
    takeBody: "Paste this into any assistant. It answers only from the receipt and names the field behind every number.",
    promptLabel: "The prompt, with your receipt",
    copyIdle: "Copy the prompt",
    copyDone: "Copied",
    copyFailed: "Copy failed: select the text above",
    downloadMarkdown: "Download the receipt (Markdown)",
    downloadJson: "Download the receipt (JSON)",
    mcpHeading: "Use it from Claude or another AI app",
    mcpBody:
      "Connect this site once, then ask your assistant about this wallet's year by its address. It reads finished reports only and changes nothing.",
    mcpCommandLabel: "Command to add this site to Claude Code",
    mcpCopyIdle: "Copy the command",
    mcpOtherApps: "Apps that add an MCP server by its URL:",
    tradesThroughHelius: "Trades read from Solana through Helius.",
    coverageSources: "Prices: CoinGecko daily close · Trades: Helius",
    coverageNotRecorded: "coverage not recorded for this report",
    coveragePriced: (priced, requested) => `${priced} of ${requested} tokens priced`,
    coverageComplete: (day) => `history complete to ${day}`,
    coverageCut: (day, transactions) => `history ends ${day} (${transactions}-transaction cap)`,
    stampReceipt: "RECEIPT",
    stampGenerated: "generated",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    dayMonth: (day, month) => `${month} ${day}`,
    fullDate: (day, month, year) => `${month} ${day}, ${year}`,
    days: (c, digits) => `${digits} ${plural(c, "day", "days")}`,
    shareOf: (digits) => `${digits} of 1`,
    switchLabel: "Leer en español",
    askBody: "Every number here names its field, so any AI can answer questions about your year from it.",
    askLink: "Ask an AI about this receipt →",
    exportLink: "Take all your data: receipt, books, CSV, one zip →",
  },
};

// ---- Spanish (rioplatense). Same figures, same order; thousands split by a narrow space (RAE), dollars as US$ ----

/** U+202F NARROW NO-BREAK SPACE: the RAE's thousands separator. A comma would read as a decimal point in most of LATAM. */
const ES_GROUP = " ";

function esNumber(value: number, decimals: number): string {
  return enNumber(value, decimals).replaceAll(",", ES_GROUP);
}

function esCount(value: number): string {
  return enCount(value).replaceAll(",", ES_GROUP);
}

const ES_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] as const;

/** "13 de noviembre", plus the year when it is not the report's: the same figures the deck's English date prints. */
function esDate(iso: string, year: number): string {
  const d = new Date(iso);
  const base = `${d.getUTCDate()} de ${ES_MONTHS[d.getUTCMonth()] ?? ""}`;
  return d.getUTCFullYear() === year ? base : `${base} de ${d.getUTCFullYear()}`;
}

function esTruncated(truncatedAt: string | undefined, transactions: number, year: number): string {
  if (truncatedAt === undefined) return "Esta billetera tiene más historial del que leímos: las transacciones más nuevas no están en este recibo.";
  const span = `Cubre del 1 de enero al ${esDate(truncatedAt, year)}`;
  if (transactions <= 0) return `${span} nada más: esta billetera tiene más historial del que leímos.`;
  return `${span}: dejamos de leer una billetera al llegar a ${esCount(transactions)} transacciones.`;
}

const PERCENTILE_KEYS_ES: Readonly<Record<PercentileKey, string>> = {
  trades: "operaciones",
  volume: "volumen",
  profit: "ganancia",
  tokens: "tokens",
};

const es: ReceiptStrings = {
  lang: "es",
  formatNumber: esNumber,
  count: esCount,
  usd: (digits) => `US$${digits}`,
  units: { usd: "USD", sol: "SOL", count: "cantidad", days: "días", multiple: "veces", share: "proporción", pct: "por ciento" },
  seriesValueHeader: { swaps: "Swaps", usd: "USD" },
  seriesLabels: { activeDays: "Días en que operaste (UTC) y swaps de ese día", solWeekly: "Precio de SOL en USD, un punto por semana" },
  sectionLabels: {
    intro: "Tu año",
    quiz: "Adiviná",
    totals: "En números",
    day1: "El primer día",
    busiest: "El día de más movimiento",
    rhythm: "Tu ritmo",
    top5: "Tus cinco principales",
    held: "Lo que seguís teniendo",
    nfts: "NFTs",
    ticker: "Datos rápidos",
    fees: "Comisiones",
    narr: "Tu historia",
    solyear: "El año de SOL",
    when: "Cuándo operás",
    solmoments: "Momentos de SOL",
    trades: "La mejor y la más dura",
    longhold: "Lo que más tiempo tuviste",
    graveyard: "Cementerio",
    doa: "Muertos de entrada",
    survivors: "Sobrevivientes",
    "what-if": "Qué hubiera pasado",
    percentile: "Cómo te comparás",
    persona: "Tu tipo",
    card: "Tu tarjeta",
    utility: "Qué sigue",
  },
  period: (year, isYearOver) => (isYearOver ? year : `${year} hasta ahora`),
  amounts: {
    tradeCount: "Operaciones",
    realizedPnlUsd: "Ganancia o pérdida en lo que vendiste",
    volumeUsd: "Dólares movidos en operaciones",
    tokenCount: "Tokens operados",
    activeDays: "Días con alguna operación",
    pnlTotalUsd: "Ganancia o pérdida, lo vendido y lo que seguís teniendo",
    pnlUnrealizedShare: "Parte de ese resultado todavía sin vender",
    winProfitUsd: "Mejor operación: ganancia",
    winMultiple: "Mejor operación: veces lo que pusiste",
    winHoldDays: "Mejor operación: días que la tuviste",
    lossUsd: "Operación más dura: pérdida",
    lossHoldDays: "Operación más dura: días que la tuviste",
    holdsMedianDays: "Tenencia típica: mediana de días de la primera compra a la última venta",
    holdsLongestDays: "Tenencia más larga: días de la primera compra a la última venta",
    missedUsd: "Vendiste y después subió: dólares que quedaron en la mesa",
    missedMultiple: "Vendiste y después subió: pico sobre el precio de venta",
    missedDaysBetween: "Vendiste y después subió: días de la venta al pico",
    savedUsd: "Vendiste antes de una caída: dólares que te ahorraste",
    savedDropPct: "Vendiste antes de una caída: por ciento que cayó",
    sells: "Ventas",
    winRate: "Parte de las ventas con precio que superaron lo que pagaste",
    missedTotalUsd: "Total que quedó en la mesa por vender temprano",
    savedTotalUsd: "Total que te ahorraste por vender antes de una caída",
    yourResultUsd: "Tu resultado en la ventana",
    holdSolResultUsd: "Resultado si te hubieras quedado con SOL",
    solFromUsd: "Precio de SOL al inicio",
    solToUsd: "Precio de SOL al final",
    livedDays: "Dejó de operarse: días que vivió después de tu primera operación",
    busiestSwaps: "Día de más movimiento: swaps",
    busiestVolumeUsd: "Día de más movimiento: dólares movidos",
    topSwaps: "Más operado: swaps",
    topVolumeUsd: "Más operado: dólares movidos",
    feesUsd: "Comisiones de red en dólares",
    feesSol: "Comisiones de red en SOL",
    failedCount: "Transacciones fallidas",
    tipsUsd: "Propinas a Jito en dólares",
    holdingsValueUsd: "Valor que tenés hoy",
    holdingsCount: "Tokens que tenés hoy",
    airdropsCount: "Airdrops recibidos",
    airdropsValueUsd: "Airdrops: valor en dólares",
    rankBy: (key) => `Puesto por ${PERCENTILE_KEYS_ES[key]}: por ciento de arriba entre las billeteras de la muestra`,
  },
  limits: {
    coverageMissing: "Este reporte se hizo antes de que guardáramos un registro de cobertura, así que sus faltantes no están listados.",
    truncated: (_deckLine, truncatedAt, transactions, year) => esTruncated(truncatedAt, transactions, year),
    pricingBudgetHit: (priced, requested) =>
      `Llegamos a nuestro límite de consultas de precios a CoinGecko para este reporte: ${esCount(priced)} de ${esCount(requested)} tokens tienen precio, y los demás no tienen precio en este reporte.`,
    parserOutage:
      "El servicio que indica por qué app pasó cada operación estaba caído, así que las operaciones no tienen etiqueta de app. Los montos siguen siendo exactos.",
    unlabeledMonths: (c) => `${esCount(c)} ${plural(c, "mes tiene", "meses tienen")} operaciones sin etiqueta de app. Los montos siguen siendo exactos.`,
    malformed: (c) =>
      `${esCount(c)} ${plural(c, "transacción llegó", "transacciones llegaron")} en una forma que no pudimos leer y ${plural(c, "quedó", "quedaron")} afuera.`,
    unpricedSwaps: (c) =>
      `${esCount(c)} ${plural(c, "swap no tuvo", "swaps no tuvieron")} precio de CoinGecko ese día, así que ${plural(c, "no lleva", "no llevan")} monto en dólares.`,
    noBasis: (c) => {
      if (c <= 0) return null;
      const times = c === 1 ? "Una vez" : `${esCount(c)} veces`;
      return `${times} no pudimos ver cuánto pagaste: los tokens llegaron sin un swap, o no teníamos precio para ellos. Esos montos quedan afuera de la ganancia.`;
    },
    noPriceHistory: (c) =>
      `${esCount(c)} ${plural(c, "vez", "veces")} un token no tuvo historial de precio diario en CoinGecko, así que no lleva monto en dólares.`,
    tokensFailed: (c) =>
      `CoinGecko no tuvo ningún historial de precio para ${esCount(c)} ${plural(c, "token (muerto o desconocido)", "tokens (muertos o desconocidos)")}.`,
    unpricedHoldings: (c) =>
      `${esCount(c)} ${plural(c, "token que seguís teniendo no tuvo", "tokens que seguís teniendo no tuvieron")} precio, así que ${plural(c, "queda", "quedan")} afuera de las cifras en dólares.`,
    feesUnknown: "Las comisiones de red no estaban disponibles para este reporte, así que no se cuentan.",
    perps: (c) =>
      `También operaste perps en Jupiter: ${esCount(c)} ${plural(c, "transacción", "transacciones")}. Contamos swaps, así que los perps no están en estos números.`,
    droppedDust: (c) =>
      `${esCount(c)} ${plural(c, "transferencia mínima de un token que no pediste se salteó", "transferencias mínimas de tokens que no pediste se saltearon")} por spam.`,
    droppedUntouched: (c) =>
      `${esCount(c)} ${plural(c, "transacción nombraba", "transacciones nombraban")} esta dirección sin mover sus saldos, así que no ${plural(c, "se cuenta", "se cuentan")}.`,
    holdingsTruncated: "La lista de saldos que podemos leer vino cortada, así que lo que tenés hoy muestra los tokens principales que pudimos ver.",
    solStoryDropped: (truncatedAt, valuedOn) =>
      `La comparación con quedarte con SOL queda afuera. Tus operaciones terminan el ${truncatedAt}, pero los dos lados de esa comparación están valuados el ${valuedOn}, fuera de esta ventana.`,
    tipsUnmeasured: "Las propinas a los validadores de Jito no se midieron, así que este recibo no tiene una cifra para ellas. Las comisiones de red y de prioridad sí se cuentan.",
  },
  unmeasured: {
    swapFeesUsd:
      "Las comisiones de swap y de launchpad (del pool, de pump.fun y de las apps) no están en el total de comisiones. Ya están dentro de lo que pagaste y recibiste en cada operación, así que se ven en tu ganancia o pérdida y no se separan.",
    dailyResultUsd:
      "Este recibo no tiene ganancia o pérdida por día ni por semana, solo cuántos swaps hiciste cada día. No puede decir cuál fue tu mejor o tu peor semana.",
  },
  markdown: {
    title: "Recibo de Solana Wrapped",
    wallet: "Billetera",
    windowLabel: "Ventana",
    window: (from, to, period) => `${from} a ${to}, UTC (${period})`,
    generated: "Reporte generado",
    coverage: "Cobertura",
    format: "Formato: recibo v1. Cada monto de abajo nombra el campo del que sale.",
    coverageNotRecorded: "no quedó registrada para este reporte.",
    coverageRead: (transactions, priced, requested) => `${transactions} transacciones leídas, ${priced} de ${requested} tokens con precio`,
    historyComplete: "Historial completo para la ventana.",
    historyCut: (day) => `Historial cortado el ${day}.`,
    noGaps: "Sin faltantes registrados.",
    gapsAtEnd: "Los faltantes están al final.",
    deckHeading: "Pantalla por pantalla",
    noData: "Sin datos",
    method: "Método",
    asRead: "tal como se leyó, sin precios",
    from: "de",
    source: "Fuente",
    amountsHeading: "Montos",
    amountsHeader: "| Campo | Qué | Token | Mint | Fecha | Valor | Unidad |",
    field: "Campo",
    date: "Fecha",
    limitsHeading: "Lo que este recibo no cubre",
    limitsNone: "No se registraron faltantes para este reporte.",
    notMeasured: "no medido: el campo es null, no cero",
    data: "Datos",
    tradesThroughHelius: "Operaciones leídas de Solana a través de Helius.",
  },
  prompt: {
    preamble:
      "Respondé solo a partir de este recibo. Citá el nombre del campo de cada número. Si el recibo no responde una pregunta, decilo y nombrá qué falta.",
    questions: [
      "¿Qué me perdí por vender demasiado temprano, y qué gané?",
      "¿Cuáles de mis tokens murieron, y cuándo dejó de operarse cada uno?",
      "¿Cuál fue mi mejor decisión del año, y cuál la peor?",
      "¿Cuánto me habría dado quedarme con SOL, al lado de lo que hice de verdad?",
      "¿Dónde tiene faltantes de cobertura este recibo, y qué respuestas de arriba podrían cambiar por eso?",
      "Mirando solo este recibo, ¿qué es una cosa que debería hacer distinto el año que viene?",
    ],
  },
  dataSources: {
    heading: "Fuentes de datos",
    intro: "De dónde salen los números de este recibo, endpoint por endpoint, con lo que cada uno aportó a esta billetera. Cada cantidad sale del reporte.",
    coingeckoHeading: "CoinGecko",
    heliusHeading: "Helius",
    solPrice: (points) => `El precio de SOL en dólares durante el año (${points} puntos semanales), para valuar SOL y compararlo con simplemente tenerlo.`,
    currentPrices: "El precio de hoy de los tokens con precio, para valuar lo que todavía tenés.",
    priceHistory: (priced, requested) => `Historial diario de precios de ${priced} de ${requested} tokens. Cada swap se valúa al cierre de ese día; el mismo historial encuentra las ventas previas a una suba y los tokens que dejaron de operar.`,
    priceFailed: (count) => `${count} tokens no tienen historial de precios en CoinGecko (muertos o desconocidos).`,
    budgetNote: (count) => `${count} tokens más no se consultaron por el presupuesto de llamadas por billetera.`,
    counterfactuals: (count) => `${count} tokens vendidos revisados contra los días posteriores a la venta (una suba que te perdiste o una caída que esquivaste).`,
    graveyard: (count) => `${count} tokens en el cementerio, cada uno con una fecha de muerte tomada del último día que operó con volumen real.`,
    poolLookup: (count) => `Encuentra el pool donde operó un token, para ${count} tokens cuyo historial tenía huecos.`,
    poolHistory: (count) => `Completa los días faltantes con las velas diarias de ese pool, para ${count} tokens (por ejemplo días antes de que un token de pump.fun se graduara).`,
    tokenInfo: (count) => `Nombre, etiquetas de categoría de hoy y cantidad de holders de ${count} tokens.`,
    peerBest: (symbol) => `La mayor ganancia realizada de otros traders en ${symbol}, para ponerla al lado de la tuya.`,
    balances: (count) => `Lo que tiene la billetera ahora: ${count} tokens, valuados hoy.`,
    transactions: (count) => `${count} transacciones leídas de la cadena: la lista de tus swaps.`,
    transactionsCut: (count) => `${count} transacciones leídas de la cadena, y ahí se cortó por el tope de transacciones: la lista de tus swaps.`,
    parsedEvents: (count) => `Etiquetas de los swaps (qué app, como Jupiter o pump.fun) en ${count} llamadas.`,
    nfts: (count) => `${count} NFTs que tiene la billetera ahora.`,
  },
  page: {
    metadataTitle: "Tu año en Solana, el recibo",
    eyebrow: `${BRAND_NAME} · el recibo`,
    title: "Tu año, con recibos.",
    walletPrefix: "Billetera ",
    methodLabel: "Método",
    offDeckHeading: "En el reporte, no en una pantalla",
    offDeckBody: "Números que el reporte guarda para pantallas que tu resumen no mostró.",
    tablesHeading: "Día por día",
    seriesValueHeader: { usd: "SOL en USD", swaps: "Swaps" },
    dateHeader: "Fecha (UTC)",
    captionRows: (rows) => `${rows} filas, de`,
    rowsHint: (rows) => `${rows} filas`,
    scrollInside: "deslizá dentro de la tabla",
    limitsHeading: "Lo que este recibo no cubre",
    limitsNone: "No se registraron faltantes para este reporte.",
    takeHeading: "Llevátelo",
    takeBody: "Pegalo en cualquier asistente. El asistente responde solo a partir del recibo y nombra el campo detrás de cada número.",
    promptLabel: "El prompt, con tu recibo",
    copyIdle: "Copiar el prompt",
    copyDone: "Copiado",
    copyFailed: "No se pudo copiar: seleccioná el texto de arriba",
    downloadMarkdown: "Descargar el recibo (Markdown)",
    downloadJson: "Descargar el recibo (JSON)",
    mcpHeading: "Usalo desde Claude u otra app de IA",
    mcpBody:
      "Conectá este sitio una vez y preguntale a tu asistente por el año de esta billetera con su dirección. Solo lee reportes terminados y no cambia nada.",
    mcpCommandLabel: "Comando para sumar este sitio a Claude Code",
    mcpCopyIdle: "Copiar el comando",
    mcpOtherApps: "Apps que suman un servidor MCP por su URL:",
    tradesThroughHelius: "Operaciones leídas de Solana a través de Helius.",
    coverageSources: "Precios: cierre diario de CoinGecko · Operaciones: Helius",
    coverageNotRecorded: "cobertura no registrada para este reporte",
    coveragePriced: (priced, requested) => `${priced} de ${requested} tokens con precio`,
    coverageComplete: (day) => `historial completo hasta el ${day}`,
    coverageCut: (day, transactions) => `el historial termina el ${day} (tope de ${transactions} transacciones)`,
    stampReceipt: "RECIBO",
    stampGenerated: "generado",
    months: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    dayMonth: (day, month) => `${day} ${month}`,
    fullDate: (day, month, year) => `${day} ${month} ${year}`,
    days: (c, digits) => `${digits} ${plural(c, "día", "días")}`,
    shareOf: (digits) => `${digits} de 1`,
    switchLabel: "Read in English",
    askBody: "Cada número de acá nombra su campo, así que cualquier IA puede responder preguntas sobre tu año a partir de él.",
    askLink: "Preguntale a una IA por este recibo (en inglés) →",
    exportLink: "Llevate todos tus datos: recibo, libros, CSV, un zip (en inglés) →",
  },
};

const STRINGS: Readonly<Record<Locale, ReceiptStrings>> = { en, es };

export function receiptStrings(locale: Locale): ReceiptStrings {
  return STRINGS[locale];
}

/** A screen's name: the deck's own label in English, the dictionary's in Spanish. */
export function sectionLabel(t: ReceiptStrings, key: SlideKey, deckLabel: string): string {
  return t.sectionLabels[key] ?? deckLabel;
}
