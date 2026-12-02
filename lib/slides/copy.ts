// Copy from docs/content/slides-copy.md. The doc is the source of truth; edit it there first.
import type { SlideKey } from "@/lib/content/types";

export interface SlideCopy {
  readonly label: string;
  readonly headline: string;
  readonly subline: string;
  readonly drawer: string;
  readonly empty: string;
}

export const SLIDE_COPY: Readonly<Record<SlideKey, SlideCopy>> = {
  intro: {
    label: "Intro",
    headline: "Your Solana year, wrapped",
    subline: "We read your public transactions and priced every token. Tap to see how it went.",
    drawer:
      "Your transactions come from the Solana chain, which is public for everyone. Prices come from CoinGecko's daily history, so every dollar figure is an estimate.",
    empty: "No trades found for this wallet in {period}. Try another address, or come back after your first trade.",
  },
  totals: {
    label: "Totals",
    headline: "Your year in numbers",
    subline: "Trades, tokens and dollars moved. The big picture before the stories.",
    drawer:
      "A trade is one swap of one token for another, counted once even if it went through several steps. Dollar amounts use CoinGecko's daily prices for each token on the day you traded.",
    empty: "No trades in {period}.",
  },
  "busiest-day": {
    label: "Busiest day",
    headline: "Your busiest day",
    subline: "One date stood out. Here is what happened.",
    drawer:
      "We group your trades by calendar day in UTC, the world clock, so a day may start at a different hour where you live. The busiest day is the one with the most trades, using your transactions from the Solana chain.",
    empty: "No single day stood out yet. Your trades were spread evenly.",
  },
  "biggest-win": {
    label: "Biggest win",
    headline: "Your best trade",
    subline: "The one you can brag about, with the receipts.",
    drawer:
      "Profit is what you got when you sold, minus the average price you paid for that token, with both in dollars on the days you traded. Prices come from CoinGecko's daily history, and your trades from the Solana chain.",
    empty: "No winning trades found yet. Your big one is still out there.",
  },
  "biggest-loss": {
    label: "Toughest trade",
    headline: "Your toughest trade",
    subline: "Every trader has one. This is yours, with no judgment.",
    drawer:
      "Loss is what you paid on average for that token, minus what you got when you sold, in dollars on the days you traded. Prices come from CoinGecko's daily history, and your trades from the Solana chain.",
    empty: "No losing trades found. Suspiciously good.",
  },
  counterfactual: {
    label: "What if",
    headline: "What if you had waited?",
    subline: "Tokens you sold, and what they did next. A little painful, mostly funny.",
    drawer:
      "For each token you sold, we look for its highest daily closing price in the next 30 days. The gap is that price minus your sale price, times the amount you sold, from CoinGecko's daily price history.",
    empty: "No sell-then-climb moments we could price. Clean timing, or tokens without price history.",
  },
  graveyard: {
    label: "Graveyard",
    headline: "The token graveyard",
    subline: "Tokens you held that have stopped trading, with their last day.",
    drawer:
      "A token counts as dead when its trading volume stays under $100 a day from some day on, and its death date is the last day above that line. Volume comes from CoinGecko's daily history, and we only list tokens your wallet held.",
    empty: "No dead tokens. Everything you touched is still trading.",
  },
  percentile: {
    label: "How you compare",
    headline: "How you compare",
    subline: "Your rank among active wallets we sampled, with the method shown.",
    drawer:
      "We sampled active wallets from popular Solana trading pools on the date shown and measured each one the same way as yours. The full list and method are in the open-source repo, and profit only counts trades CoinGecko can see.",
    empty: "We could not rank this wallet yet: too few trades to compare fairly.",
  },
  "airdrops-and-fees": {
    label: "Freebies and fees",
    headline: "Freebies and fees",
    subline: "Free tokens, plus the small per-transaction charge Solana calls a network fee.",
    drawer:
      "Free tokens are valued at the price on the day they arrived, from CoinGecko's daily history, and tiny dust amounts are left out. Fees come straight from your transactions on the Solana chain, converted to dollars at that day's SOL price.",
    empty: "No free tokens found and almost no fees. A light footprint.",
  },
  "sol-story": {
    label: "You vs SOL",
    headline: "SOL's year versus yours",
    subline: "What plain SOL did, and what your trades did with the same money.",
    drawer:
      "For each of your buys, we asked what would have happened if the same dollars had gone into SOL that day, and held until now. SOL prices come from CoinGecko's daily history.",
    empty: "Not enough priced trades to compare against SOL.",
  },
  "closing-card": {
    label: "The short version",
    headline: "That was your year",
    subline: "Thanks for riding along. Here is the short version.",
    drawer:
      "Everything here is a summary of the slides before it, with the same sources: your transactions from the Solana chain and prices from CoinGecko's daily history. These are estimates for fun, not financial or tax advice.",
    empty: "A quiet year is a clean slate. See you in the next one.",
  },
  "share-card": {
    label: "Share card",
    headline: "Your share card",
    subline: "One moment, ready to post. Only a short address shows on the image.",
    drawer:
      "The card is a picture made from the numbers on your slides, using your transactions from the Solana chain and CoinGecko's daily prices. We keep only the card image and its share page so the link can preview, and nothing else about you.",
    empty: "We could not build a card for this wallet yet. Try another moment or refresh.",
  },
};

/** D-018: provenance line shown with the "if you had held SOL" comparison. */
export const SOL_PROVENANCE_LINE = "SOL/USD daily prices from CoinGecko";

export const LOADING_LINES: readonly string[] = [
  "Reading your transactions from the Solana chain... (found {N} so far)",
  "Pricing {N} tokens with CoinGecko's daily history...",
  "Checking which tokens survived...",
  "Comparing you with {N} wallets...",
  "Writing your punchlines...",
];
export const LOADING_NOTE = "Busy wallets can take up to a minute. Nothing is stored while we wait.";
export const PARTIAL_NOTICE = "We priced the top {N} tokens. Smaller ones are left out of the dollar numbers.";
export const FALLBACK_BANNER =
  "Some meme-coin trades from launch sites may be missing, so this report can be a little incomplete.";
export const SHARING_OFF_NOTICE =
  "Sharing is off right now, so there is no link to copy. You can still download your card as an image.";
export const TRUNCATED_NOTICE = "This report covers Jan 1 to {date} only, because the wallet has a very long history.";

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
  | "unknown";

export const ERROR_COPY: Readonly<Record<ErrorCase, ErrorCopy>> = {
  "invalid-address": {
    title: "That does not look like a wallet",
    body: "Solana wallet addresses are 32 to 44 letters and numbers. Check for a missing character.",
    action: "Try again",
  },
  "not-a-wallet": {
    title: "That is a token or app, not a wallet",
    body: "You pasted the address of a token or a program. Paste the address of a person's wallet instead.",
    action: "Try again",
  },
  "no-activity": {
    title: "Nothing to show yet",
    body: "We found no trades for this wallet in {period}. It may be new, or it may only hold tokens.",
    action: "Try an example wallet",
  },
  "rate-limit": {
    title: "We are a little busy",
    body: "Our data provider asked us to slow down. Give it a minute and we will pick up where we left off.",
    action: "Retry in 60 seconds",
  },
  "missing-key": {
    title: "Add your CoinGecko key to run this",
    body: "The app needs a CoinGecko API key in the `.env` file, copied from `.env.example`. A Helius key is optional and makes the report more complete.",
    action: "Open the setup steps",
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
    body: "New wallets are paused until tomorrow so we stay inside our data plan. Saved reports and the demo wallets still work.",
    action: "Try the demo",
  },
  "wallet-too-large": {
    title: "This wallet is too busy for us",
    body: "This wallet has more activity than we can process right now. Your address is fine. Try the demo to see how a report looks.",
    action: "Try the demo",
  },
  busy: {
    title: "The service is busy right now",
    body: "Too many people are using it at once. Your address is fine. Try again in a minute.",
    action: "Try again",
  },
  "jobs-off": {
    title: "New reports are off here",
    body: "This copy of the app has new reports switched off. Saved reports and the demo wallets still work.",
    action: "Try the demo",
  },
  slow: {
    title: "This is taking longer than usual",
    body: "This wallet has a lot of history. We are still working on it. You can keep waiting, nothing is lost.",
    action: "Keep waiting",
  },
  unknown: {
    title: "Something went wrong on our side",
    body: "We could not finish your report. Your address is fine, and nothing was stored.",
    action: "Try again",
  },
};

/** Shown above the loading lines once a job runs past the usual time. */
export const SLOW_NOTE = "Taking longer than usual. Big wallets can need a few more minutes, and we are still working.";
