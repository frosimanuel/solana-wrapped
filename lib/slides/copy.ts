// Copy from docs/content/slides-copy.md. The doc is the source of truth; edit it there first.
import type { SlideKey } from "@/lib/content/types";

export interface SlideCopy {
  readonly label: string;
  readonly headline: string;
  readonly subline: string;
  readonly drawer: string;
  readonly empty: string;
  /** The one plain line shown on the slide itself: where the numbers come from, in words (never an endpoint, never "credits"). */
  readonly source: string;
}

/** The intro slide title (motion.md section 6, Intro). Lane V2 imports this; the slide headline is the same string. */
export const INTRO_TITLE = "Your year on Solana";

/** The call to action that closes the Intro teaser when the hook is the missed sale. The Intro shows it on its own line. */
export const INTRO_CTA = "Tap to see what it cost.";

export const SLIDE_COPY: Readonly<Record<SlideKey, SlideCopy>> = {
  intro: {
    label: "Your year",
    headline: INTRO_TITLE,
    subline: "We read your public Solana trades and priced them with CoinGecko. Tap to see how it went.",
    drawer:
      "Your trades come from Solana, which is public for everyone. Prices come from CoinGecko's daily history, so every dollar figure is an estimate.",
    empty: "No trades found for this wallet in {period}. Try another wallet, or come back after your first trade.",
    source: "Trades from Solana, read through Helius. Prices and token history from CoinGecko.",
  },
  totals: {
    label: "In numbers",
    headline: "Your year in numbers",
    subline: "Trades, tokens and dollars moved. The big picture before the stories.",
    drawer:
      "A trade is one swap of one token for another, counted once even if it went through several steps. Dollar amounts use CoinGecko's daily price for each token on the day you traded.",
    empty: "No trades in {period}.",
    source: "Trades from Solana. Dollar amounts use CoinGecko daily prices on the day you traded.",
  },
  trades: {
    label: "Best and toughest",
    headline: "Your best and toughest trades",
    subline: "The high and the low, each priced on its own day.",
    drawer:
      "Profit is what you got when you sold, minus the average price you paid for that token, with both in dollars on the days you traded. Tokens you still hold show as still holding, never as profit taken. Prices come from CoinGecko's daily history.",
    empty: "No sold trades we could price yet.",
    source: "Profit on what you sold, at the average price you paid. CoinGecko daily prices.",
  },
  graveyard: {
    label: "Graveyard",
    headline: "The token graveyard",
    subline: "Tokens you traded that have stopped trading, with the day each one died.",
    drawer:
      "A token counts as dead when its trading volume stays under $100 a day from some day on, and 30 quiet days follow. Its death date is the last day above that line. Volume comes from CoinGecko's daily history, and we only check tokens your wallet traded, up to your 25 most traded.",
    empty: "No dead tokens. Everything you touched is still trading.",
    source: "Dead means no day with $100 of trading since that date. CoinGecko daily volume.",
  },
  "what-if": {
    label: "What if",
    headline: "What if?",
    subline: "Tokens you sold and what they did next, and how you did against plain SOL.",
    drawer:
      "For each token you sold, we look at its daily closing prices in the next 30 days. A climb shows what you missed, a fall shows what you dodged. We also compare each buy paid in SOL with holding that SOL until its sale, using SOL's daily price from CoinGecko.",
    empty: "Not enough priced trades for a what-if.",
    source: "Daily closing prices for the 30 days after you sold. CoinGecko daily prices.",
  },
  percentile: {
    label: "How you compare",
    headline: "How you compare",
    subline: "Your rank among active wallets we sampled, with the method shown.",
    drawer:
      "We sampled active wallets from popular Solana trading pools on the date shown. We counted their trades with CoinGecko's wallet trades, which miss some bonding-curve swaps that yours include. The sorted numbers and the method are in the open-source repo. Profit only counts trades we could price.",
    empty: "We could not rank this wallet yet: too few trades to compare fairly.",
    source: "Ranked against {N} Solana wallets we sampled on {date} from CoinGecko pool trades.",
  },
  card: {
    label: "Your card",
    headline: "Your card",
    subline: "Your year in one line, ready to post.",
    drawer:
      "A summary of the slides before it, with the same sources: your trades from Solana and prices from CoinGecko's daily history. Your report is kept 7 days and a share link 90 days. No wallet connection is stored. These are estimates for fun, not financial or tax advice.",
    empty: "A quiet year is a clean slate. See you in the next one.",
    source: "The same numbers as the slides. Powered by CoinGecko API.",
  },
};

/** What-if variants: the on-slide source line follows what the slide shows (D-018 for the SOL one). */
export const WHAT_IF_SOURCE = {
  missed: "Highest daily close in the 30 days after you sold.",
  dodged: "Lowest daily close in the 30 days after you sold.",
} as const;

/** Price source sentence closing the what-if source line: said once, naming the SOL series only when the SOL comparison is on the slide. */
/** Captions over the slide 5 amount. "Loss avoided" names the figure as the drop it dodged, not as a result. */
export const WHAT_IF_CAPTION = { missed: "Left behind", dodged: "Loss avoided" } as const;
export const WHAT_IF_PRICES = "CoinGecko daily prices.";
export const WHAT_IF_PRICES_WITH_SOL = "Token and SOL/USD daily prices from CoinGecko.";

/** Result label on the card (audit #29): the number must say what it is. */
export const RESULT_LABEL = "Your 2026 result, sold plus still held";

/** Same label for a report cut short by a long history: it names the last day it covers, in the short form so it stays on one line at 375px (freeze review 5). */
export function resultLabelThrough(date: string): string {
  return `Result to ${date}, sold plus still held`;
}

/** What-if window line for a truncated report: sales stop at the cut-off, prices run 30 days past each sale. */
export function whatIfWindowTruncated(date: string): string {
  return `Sales from January 1 to ${date}. Prices up to 30 days after each sale.`;
}

/** Rank is phrased "Top X%" only up to this X; above it a "top" would read as praise for a low rank. */
export const TOP_PHRASE_MAX = 25;

/** One plain phrasing for a rank, short enough for one line at 375px. "Top X%" only where X is a real compliment, otherwise the share of wallets you are ahead of. */
export function rankText(topPct: number): string {
  if (topPct <= TOP_PHRASE_MAX) return `Top ${topPct}%`;
  const ahead = 100 - topPct;
  if (ahead < 1) return "Ahead of under 1%";
  return `Ahead of ${ahead}%`;
}

/** D-018: provenance line shown with the "if you had held SOL" comparison. */
export const SOL_PROVENANCE_LINE = "SOL/USD daily prices from CoinGecko";

export const LOADING_LINES: readonly string[] = [
  "Reading your transactions from the Solana chain... (found {N} so far)",
  "Pricing {N} tokens with CoinGecko's daily history...",
  "Checking which tokens survived...",
  "Comparing you with {N} wallets...",
  "Writing your punchlines...",
];
/** Retention is real: REPORT_TTL_SECONDS (7 days) and SHARE_TTL_SECONDS (90 days) in lib/report/constants.ts. */
export const LOADING_NOTE =
  "Busy wallets can take up to a minute. Your report is kept 7 days, a share link 90 days. No wallet connection is stored.";
export const PARTIAL_NOTICE = "We priced the top {N} tokens. Smaller ones are left out of the dollar numbers.";
export const SHARING_OFF_NOTICE =
  "Sharing is off right now, so there is no link to copy. Take a screenshot of this slide to keep it.";
export const TRUNCATED_NOTICE = "This report covers January 1 to {date} only, because the wallet has a very long history.";

export interface ErrorCopy {
  readonly title: string;
  readonly body: string;
  readonly action: string;
}

export type ErrorCase =
  | "invalid-address"
  | "not-a-wallet"
  | "no-activity"
  | "rate-limit"
  | "missing-key"
  | "job-expired"
  | "not-ready"
  | "budget-exhausted"
  | "wallet-too-large"
  | "busy"
  | "jobs-off"
  | "slow"
  | "offline"
  | "unknown";

export const ERROR_COPY: Readonly<Record<ErrorCase, ErrorCopy>> = {
  "invalid-address": {
    title: "That does not look like a wallet",
    body: "Solana wallet addresses are 32 to 44 letters and numbers. Check for a missing character.",
    action: "Try again",
  },
  "not-a-wallet": {
    title: "That is a token or app, not a wallet",
    body: "That address belongs to a token or an app, not a wallet. Paste the wallet that holds it.",
    action: "Try again",
  },
  "no-activity": {
    title: "Nothing to show yet",
    body: "We found no trades for this wallet in {period}. It may be new, or it may only hold tokens.",
    action: "Try an example wallet",
  },
  "rate-limit": {
    title: "Too many reports from your connection",
    body: "We limit how many reports one connection can start each hour, to stay inside our data plan. Wait and try again. Reports you already opened still work.",
    action: "Try again",
  },
  "missing-key": {
    title: "This copy cannot read new wallets yet",
    body: "It has no data keys set up, so it can only show the example wallets. Running it yourself? New wallets need both a CoinGecko key and a Helius key (Helius reads the trades); the README has the steps.",
    action: "Try an example wallet",
  },
  "job-expired": {
    title: "That report has expired",
    body: "Reports are only kept for a short while. Start it again and it will be ready in about a minute.",
    action: "Start again",
  },
  "not-ready": {
    title: "Almost there",
    body: "That report is not finished yet. Give it a moment and check again.",
    action: "Check again",
  },
  "budget-exhausted": {
    title: "We hit today's data limit",
    body: "New wallets are paused until tomorrow so we stay inside our data plan. Saved reports and the example wallet still work.",
    action: "Try an example wallet",
  },
  "wallet-too-large": {
    title: "This wallet is too busy for us",
    body: "This wallet has more activity than we can process right now. Your address is fine. Try the example wallet to see how a report looks.",
    action: "Try an example wallet",
  },
  busy: {
    title: "The service is busy right now",
    body: "Too many people are using it at once. Your address is fine. Try again in a minute.",
    action: "Try again",
  },
  "jobs-off": {
    title: "New reports are off on this demo",
    body: "New reports are switched off here. The example wallet is ready to view.",
    action: "Try an example wallet",
  },
  slow: {
    title: "This is taking longer than usual",
    body: "This wallet has a lot of history. We are still working on it. You can keep waiting, nothing is lost.",
    action: "Keep waiting",
  },
  offline: {
    title: "No connection",
    body: "You seem to be offline. Check your connection.",
    action: "Try again",
  },
  unknown: {
    title: "Something went wrong on our side",
    body: "We could not finish your report. Your address is fine. Try again in a minute.",
    action: "Try again",
  },
};

/** Longest Retry-After (seconds) that still gets a live countdown button. Above it the wait is about the hourly window. */
export const RATE_LIMIT_COUNTDOWN_MAX_SECONDS = 90;

/** Rate limit with a long wait (ux-flows 3.3): no retry that would fail, the one action is the example wallet. */
export const RATE_LIMIT_LONG_COPY: ErrorCopy = {
  title: ERROR_COPY["rate-limit"].title,
  body: "You have used this connection's reports for the hour. You can try again in about {minutes} minutes.",
  action: "Try an example wallet",
};

/** Label of the disabled rate-limit button while the short countdown runs. */
export const RATE_LIMIT_RETRY_LABEL = "Retry in {N}s";

/** Shown above the loading lines once a job runs past the usual time. */
export const SLOW_NOTE = "Taking longer than usual. Big wallets can need a few more minutes, and we are still working.";

/** The privacy disclosure that sits with Share (ux-flows Q3). It lives in the card slide's Method drawer notes. */
export const CARD_PRIVACY_NOTE = "Only a short address shows on the image.";

/** Short setup line above each hero (wrapped-direction.md section 8). Every line is true for every wallet that reaches the screen. */
export const SETUP_LINES = {
  intro: "Your year",
  totals: "First, the receipt.",
  tradesBoth: "Two trades stood out.",
  tradesWinOnly: "One trade went right.",
  /** Thin: only the toughest trade exists. */
  tradesLossOnly: "One trade stood out.",
  graveyard: "The graveyard",
  whatIf: "One sale, looked at again.",
  /** What-if with no sale to look at again, only the SOL comparison. */
  whatIfSolOnly: "Against just holding SOL.",
  percentile: "Next to other wallets",
  card: "So, who were you this year?",
} as const;

/** Small caption under a hero number: says what the number is. */
export const HERO_TAGS = {
  introMissed: "it climbed after you sold",
  introTrades: "trades this year",
  totalsVolume: "moved in trades",
  totalsTrades: "trades this year",
  winRealized: "on your best trade",
  winOnPaper: "on paper, still holding",
  loss: "lost on your toughest trade",
  graveyard: "stopped trading",
  whatIfMissed: "it climbed after you sold",
  whatIfDodged: "it fell after you sold",
} as const;

/** Shown in the receipt when the fee total is not known. Never $0. */
export const FEES_NOT_COUNTED = "not counted";

/**
 * Three different profit figures exist, so each place that shows one names which it is. `method` is the sentence Method shows for it.
 */
export const PROFIT_LABELS = {
  bestTrade: {
    label: "Profit on this trade",
    method: "Profit on one trade: what you got when you sold, minus the average price you paid, both in dollars on the days you traded.",
  },
  solComparison: {
    label: "Your result on SOL-paid buys",
    method: "What your sold and still-held tokens are worth now, for the buys you paid in SOL, set against holding that SOL from each buy until its sale.",
  },
  total: {
    label: RESULT_LABEL,
    method: "Your whole year in one figure: what you sold plus what you still hold, at the prices we have.",
  },
} as const;

export const LOSS_AMOUNT_LABEL = "Loss on this trade";
