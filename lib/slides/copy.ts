// Copy from docs/content/slides-copy.md. The doc is the source of truth; edit it there first.
import { formatCount } from "@/lib/content/format";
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

/**
 * The line that closes the Intro teaser when the hook is the missed sale. The Intro shows it on its own line. It never
 * promises the next tap (R1-05). Since wave 2 (deck-open) What if follows the quiz, so the payoff is two taps away.
 */
export const INTRO_CTA = "We'll get to what it cost.";

/**
 * The quiz drawer when the question is What if's lead sale (the regret and saved quizzes): its answer is What if's own
 * figure, so it carries What if's source, never the trades quiz's "tokens from the same wallet".
 */
export const QUIZ_LEAD_DRAWER =
  "The answer is the figure the What if screen shows for this sale, from CoinGecko's daily prices after you sold. The other choices are round dollar ranges.";

/** `INTRO_CTA` when the quiz right after the Intro asks what the missed sale cost (the regret quiz): the next tap is that guess. */
export const INTRO_CTA_GUESS = "First, guess what it cost.";

/**
 * The closing lines of the other two hooks, worded like `INTRO_CTA`: a promise for later, never for the next tap. Their
 * payoff (What if, or Best and toughest) is still at least two taps away, so "We'll get to" stays true.
 */
const INTRO_CTA_WIN = "We'll get to how well it paid.";
const INTRO_CTA_DODGED = "We'll get to what it saved.";

/**
 * D-058: the Intro hook tells without a number; What if owns the multiple. The hero names the token (R3-05: one mention in the
 * intro), so `before` and `after` never repeat it. R2-03: never "toughest" or "stings" (the trades screen owns "toughest", and the sale can be the best trade too:
 * 5FZf's MIHAO). It says only what What if shows: you sold it, and it rose afterwards. The hero tag says "the one you
 * let go too early", so the sentence uses other words (D-072: the tag never repeats the sentence).
 */
export const INTRO_HOOK = { before: "That one ran after you sold it.", after: "" } as const;

/**
 * A wallet with no swaps in the window (R3: a staker, dormant wallets). Kind and specific: what we read, said plainly,
 * and that this story is told in swaps. `{period}` is "2026 so far" or "2026".
 */
export const NO_SWAP_COPY = {
  introActive: "No swaps on this wallet in {period}, but it was not idle. Here is what we can see.",
  introStill: "Nothing moved on this wallet in {period}. Here is what we can see.",
  stillTotals: "No transactions on this wallet in {period}: no swaps, no transfers, nothing that moved it.",
  totalsNote:
    "Transactions are the ones that changed this wallet's balances or that it paid a fee for. Spam dust and transactions that never touched it are not counted. Staking, lending, NFTs and transfers are in that count, but the rest of this story is told in swaps.",
  heldSetup: "What this wallet holds now.",
  /** Receipt row of a no-swap wallet: tokens it received without trading (R4a). */
  freeTokensRow: "Free tokens in",
  solyearSetup: "Meanwhile, SOL, Solana's own token.",
  card: "No card this time: the card is made from swaps, and this wallet made none in {period}. Try another wallet, or come back after your first swap.",
} as const;

/**
 * The other two hooks, each paid off later in the same deck: the best trade on Best and toughest, the sale that dodged
 * a fall on What if. Never a token the deck does not come back to, never a number (D-058). The sentence ends on the
 * token slab: punctuation right after the slab's shadow read as a gap before the period (R1).
 */
export const INTRO_HOOKS = {
  missed: { ...INTRO_HOOK, cta: INTRO_CTA },
  win: { before: "That trade went right.", after: "", cta: INTRO_CTA_WIN },
  dodged: { before: "That sale came just in time.", after: "", cta: INTRO_CTA_DODGED },
} as const;

/**
 * Slide 1 of a report cut at the transaction cap (R4b): it covers January 1 to the cut day, not the year, so the
 * opener names neither. The tag line above already says the window ("January 1 to January 21").
 */
export const INTRO_CUT = {
  label: "Your stretch",
  headline: "Part of your 2026 on Solana",
  setup: "Part of your 2026",
  hooks: {
    missed: { before: "That one ran after you sold it.", after: "", cta: INTRO_CTA },
    win: { before: "That trade went right.", after: "", cta: INTRO_CTA_WIN },
    dodged: { before: "That sale came just in time.", after: "", cta: INTRO_CTA_DODGED },
  },
  teasers: {
    heavy: "A lot of trades in this stretch. Here is what they added up to.",
    degen: "Your trades in this stretch, each priced on its own day. Here is how it went.",
    graveyard: "Not every token you bought made it. Let's start at the beginning.",
    holder: "You bought and mostly held on. Here is how that went.",
    thin: "A short stretch on Solana, so every trade counts.",
  },
} as const;

/**
 * The opener when no trade or sale is big enough to lead with: one line per deck shape, each true by the shape's own
 * rule (lib/slides/deck-shape.ts pickShape), so it says something about this wallet without a number.
 */
/**
 * The rest of a cut report's frame (fourth lead): the Share button, the In numbers headline and hero tag, and the
 * sublines that said "your year". A cut report covers January 1 to the cut day, so none of them says "year".
 */
export const CUT_COPY = {
  sharePill: "Share",
  totalsHeadline: "Your stretch in numbers",
  /** The utility screen's headline (wave 3) without "year". */
  utilityHeadline: "Your report doesn't end here.",
  /** SETUP_LINES.totalsAfterFinding without "year" (R4b). */
  totalsAfterFinding: "The rest of your stretch.",
  totalsTrades: "trades in this stretch",
  day1Tag: "your first trade of the stretch",
  sublines: {
    quiz: "One question about this stretch before the numbers.",
    day1: "The first token you swapped in this stretch.",
    rhythm: "How this stretch spread across days.",
    narr: "This stretch in a few lines.",
    persona: "The kind of trader this stretch makes you.",
    card: "This stretch in one line, ready to post.",
  },
} as const;

export const INTRO_TEASERS = {
  heavy: "A lot of trades this year. Here is what they added up to.",
  degen: "Your trades this year, each priced on its own day. Here is how it went.",
  graveyard: "Not every token you bought made it. Let's start at the beginning.",
  holder: "You bought and mostly held on. Here is how that went.",
  thin: "A short year on Solana, so every trade counts.",
} as const;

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
  quiz: {
    label: "Quick guess",
    headline: "A quick guess",
    subline: "One question about your year before the numbers.",
    drawer:
      "The answer comes from your own trades on Solana. The other choices are tokens from the same wallet, so every option is real.",
    empty: "Not enough trades for a question yet.",
    source: "Answer from your Solana trades. Token names from CoinGecko.",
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
  day1: {
    label: "Day one",
    headline: "Where it started",
    subline: "The first token you swapped this year.",
    drawer:
      "The first swap we can see in your public Solana history for this window, in UTC. Wallets that traded before the window show their first swap inside it.",
    empty: "No first swap to show.",
    source: "First swap in the window, from Solana. Dates in UTC.",
  },
  busiest: {
    label: "Busiest day",
    headline: "Your busiest day",
    subline: "The day you swapped the most.",
    drawer:
      "The calendar day, in UTC, with the most swaps. A swap is counted once even if it went through several pools. The hour shown is also UTC.",
    empty: "No busiest day to show.",
    source: "Swaps per day from Solana. Days and hours in UTC.",
  },
  rhythm: {
    label: "Your rhythm",
    headline: "Your rhythm",
    subline: "How your year spread across days.",
    drawer:
      "Days traded are UTC days with at least one swap. Transfers, staking and other activity are not counted here. A streak is days in a row with a swap, and a break is days in a row without one.",
    empty: "Not enough active days to show a rhythm.",
    source: "Days with a swap, from Solana. Days in UTC.",
  },
  top5: {
    label: "Top five",
    headline: "Your top five",
    subline: "The tokens you traded most.",
    drawer:
      "Ranked by number of trades, each counted once, with ties going to the token that moved more dollars. Volume is shown only for tokens CoinGecko could price. When we could not see every token, this says top five we could see.",
    empty: "Not enough tokens for a top list.",
    source: "Swap counts from Solana. Volume priced by CoinGecko.",
  },
  held: {
    label: "Still holding",
    headline: "What you still hold",
    subline: "The tokens in your wallet right now.",
    drawer:
      "A snapshot of your wallet balances priced by CoinGecko. When the snapshot was cut short, this shows the top we could see.",
    empty: "Nothing we could price in this wallet right now.",
    source: "Balances now, priced by CoinGecko.",
  },
  nfts: {
    label: "NFTs",
    headline: "NFTs in this wallet",
    subline: "Counted today. Airdrops count too.",
    drawer:
      "We asked Helius for every NFT this wallet holds right now and counted the ones not burned. NFTs sent to the wallet unasked count too: the data cannot tell them apart. The top collection is the verified collection with the most NFTs here. We cannot see when each NFT arrived or which ones left this year, so this screen does not say.",
    empty: "No NFTs to show.",
    source: "NFTs held today, from Helius.",
  },
  ticker: {
    label: "Quick facts",
    headline: "Quick facts",
    subline: "A few small things we noticed.",
    drawer:
      "Each line comes from your own trades or from CoinGecko token data, and says where in its text.",
    empty: "Not enough facts to show.",
    source: "Facts from Solana trades and CoinGecko token data.",
  },
  fees: {
    label: "Fees",
    headline: "What fees cost",
    subline: "What it cost to trade, and what failed.",
    drawer:
      "Network fees and tips paid on your transactions, priced in dollars on the day each was paid. Failed transactions still pay a fee.",
    empty: "No fee total we could trust.",
    source: "Fees from Solana. Priced with CoinGecko daily prices.",
  },
  narr: {
    label: "Your story",
    headline: "Your story",
    subline: "Your year in a few lines.",
    drawer:
      "Every line is written from numbers on the other slides and cites where it came from.",
    empty: "No story to tell yet.",
    source: "Written from the numbers on your other slides.",
  },
  solyear: {
    label: "SOL's year",
    headline: "SOL's year",
    subline: "What SOL did while you traded.",
    drawer:
      "This is the price of SOL, not your chart. Daily prices from CoinGecko, in dollars, for the window shown.",
    empty: "No SOL history to show.",
    source: "SOL price, not your result. CoinGecko daily prices.",
  },
  when: {
    label: "When you trade",
    headline: "When you trade",
    subline: "The hours and days you trade most.",
    drawer:
      "Counted from your swaps, in UTC, so the hours may not match your local clock.",
    empty: "Not enough trades to show when.",
    source: "Swap times from Solana. All in UTC.",
  },
  solmoments: {
    label: "SOL moments",
    headline: "SOL's worst day",
    subline: "The worst single day SOL had.",
    drawer:
      "The worst single day of SOL in the window, and whether you traded that day. This is the market, not your trades.",
    empty: "No SOL moments to show.",
    source: "SOL price, not your result. CoinGecko daily prices.",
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
  longhold: {
    label: "Longest hold",
    headline: "Your longest hold",
    subline: "The token you held the longest.",
    drawer:
      "Days between the first buy and the last sale, or today if you still hold it. Days in UTC.",
    empty: "No long hold to show.",
    source: "Hold times from Solana trades. Days in UTC.",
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
  doa: {
    label: "Dead on arrival",
    headline: "Dead on arrival",
    subline: "Tokens that stopped trading almost at once.",
    drawer:
      "A token counts as dead on arrival when it stopped trading within a day of your first buy, using CoinGecko's daily volume.",
    empty: "No token died that fast.",
    source: "Death dates from CoinGecko daily volume.",
  },
  survivors: {
    label: "Survivors",
    headline: "The survivors",
    subline: "Tokens you traded that are all still alive.",
    drawer:
      "We checked each token you traded for trading volume in recent days on CoinGecko. All of these are still trading.",
    empty: "No survivors to show.",
    source: "Still trading, from CoinGecko daily volume.",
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
  persona: {
    label: "Your type",
    headline: "Your type",
    subline: "The kind of trader this year makes you.",
    drawer:
      "Chosen from your trades by simple rules shown here, never by guesswork. The rule that matched is named on the slide.",
    empty: "A quiet year has no type yet.",
    source: "Chosen from your trades by simple rules.",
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
  utility: {
    label: "What's next",
    headline: "Your year doesn't end here.",
    subline: "Four ways to keep using your report.",
    drawer:
      "Each line under a link is copied from your report: a question from the receipt's AI prompt, your type from the persona screen, the receipt's coverage line and your most-traded token as the Top five or your card shows it. Nothing new is computed on this screen.",
    empty: "Your receipt and your books open from here.",
    source: "The same numbers as the slides. Powered by CoinGecko API.",
  },
};

/** What-if variants: the on-slide source line follows what the slide shows (D-018 for the SOL one). */
export const WHAT_IF_SOURCE = {
  missed: "Highest daily close in the 30 days after you sold.",
  dodged: "Lowest daily close in the 30 days after you sold.",
} as const;

/**
 * The missed sale's method line (R1-06): which price the multiple uses, on which day, and what "Left behind" means.
 * `peakOn` is the formatted peak day ("January 21"), null when the report has none.
 */
export function whatIfMissedSource(peakOn: string | null): string {
  const peak = peakOn === null ? WHAT_IF_SOURCE.missed : `Peak: the highest daily close in the 30 days after you sold, on ${peakOn}.`;
  return `${peak} Left behind: what you sold, valued at that peak, minus what you got for it.`;
}

/** Price source sentence closing the what-if source line: said once, naming the SOL series only when the SOL comparison is on the slide. */
export const WHAT_IF_PRICES = "CoinGecko daily prices.";
export const WHAT_IF_PRICES_WITH_SOL = "Token and SOL/USD daily prices from CoinGecko.";

/** Result label on the card (audit #29): the number must say what it is. */
/** The receipt row for failed transactions: only the ones that still cost this wallet a network fee (R4b). */
export const RECEIPT_FAILED_LABEL = "Failed, fee paid";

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

/**
 * Jupiter Perps, said once: on the ticker, or under the receipt when the ticker is not in the deck. Counted in transactions
 * the wallet made, never positions (an open and a close request look alike). Only for a count above zero.
 */
/**
 * R2-08: the one non-swap activity the report can name. Said once (small print, else under the receipt), and it says the
 * numbers leave it out: the deck counts swaps only.
 */
export function perpsLine(count: number): string {
  const noun = count === 1 ? "transaction" : "transactions";
  return `You also traded perps on Jupiter: ${formatCount(count)} ${noun}. We count swaps, so perps aren't in these numbers.`;
}

/** One plain phrasing for a rank, short enough for one line at 375px. "Top X%" only where X is a real compliment, otherwise the share of wallets you are ahead of. */
export function rankText(topPct: number): string {
  if (topPct <= TOP_PHRASE_MAX) return `Top ${topPct}%`;
  const ahead = 100 - topPct;
  if (ahead < 1) return "Ahead of under 1%";
  return `Ahead of ${ahead}%`;
}

/** D-018: provenance line shown with the "if you had held SOL" comparison. */
/** The SOL comparison's heading: names its window in plain words, because it is not the calendar year the SOL hero covers. */
export const SOL_COMPARISON_LABEL = "Against just holding SOL, over the days you held each token";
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
  "Busy wallets can take up to two minutes. Your report is kept 7 days, a share link 90 days. No wallet connection is stored.";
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
    action: "Paste a wallet address",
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
  /** The receipt when What if or the graveyard came before it (wave 2, deck-open): it opens the rest of the deck. */
  totalsAfterFinding: "The rest of your year.",
  tradesBoth: "Two trades stood out.",
  tradesWinOnly: "One trade went right.",
  /** Thin: only the toughest trade exists. */
  tradesLossOnly: "One trade stood out.",
  graveyard: "The graveyard",
  whatIf: "One sale, looked at again.",
  /** What-if with no sale to look at again, only the SOL comparison. */
  whatIfSolOnly: "Your year, next to SOL.",
  percentile: "Next to other wallets",
  card: "Here is your card.",
  quiz: "Quick guess",
  day1: "Where it started",
  busiest: "Your busiest day",
  rhythm: "Your rhythm",
  top5: "Your top five",
  held: "Still in your wallet",
  nfts: "Not everything in here is a token.",
  ticker: "A few small things",
  fees: "What it cost",
  narr: "Your story",
  solyear: "SOL's year",
  when: "When you trade",
  solmoments: "SOL's big moments",
  longhold: "Your longest hold",
  doa: "Dead on arrival",
  survivors: "Still alive",
  persona: "So, who were you this year?",
  utility: "What now?",
} as const;

/**
 * The NFT screen's one punchline, one template per case (picked in lib/slides/beats/nfts.ts). Filled with count 1,284 and a
 * 25-character name every line stays under 90 characters (voice rule 9). `{collection}` is the name as given, never uppercased.
 */
export const NFTS_PUNCHLINES = {
  someOfThem: "{topCount} of the {count} NFTs here are {collection}. The rest keep them company.",
  allOfThem: "All {count} NFTs here are {collection}. One collection, start to finish.",
  allDifferent: "{count} NFTs here, and no two from the same collection.",
  plain: "{count} NFTs sit in this wallet right now.",
} as const;

/** Small caption under a hero number: says what the number is. */
export const HERO_TAGS = {
  /** R2-03: "toughest" belongs to the trades screen only. */
  introLead: "the one you let go too early",
  introWin: "your best trade",
  introDodged: "your best-timed sale",
  introYear: "on Solana",
  totalsVolume: "moved in trades",
  totalsTrades: "trades this year",
  totalsNoSwaps: "transactions, none of them a swap",
  winRealized: "on your best trade",
  winOnPaper: "on paper, still holding",
  loss: "lost on your toughest trade",
  graveyard: "stopped trading",
  whatIfMissed: "it climbed after you sold",
  whatIfDodged: "it fell after you sold",
  /** R3-02: the dollars are the hero. */
  whatIfMissedUsd: "left behind by selling too early",
  whatIfDodgedUsd: "saved by selling before the fall",
  day1: "your first trade of the year",
  busiest: "your busiest day",
  rhythm: "days you traded",
  top5: "your most-traded token",
  held: "still in your wallet",
  nfts: "NFTs in this wallet now",
  feesFailed: "failed attempts",
  feesPaid: "paid in network fees",
  solyear: "SOL's move, not your chart",
  solmomentsWorst: "SOL's worst day, not your chart",
  longhold: "your longest hold",
  doa: "the shortest life",
  survivors: "still trading",
} as const;

/**
 * Best and toughest, end frame (R1-04): two equal halves, the win on top. Each half carries its own tag, and the win's line
 * names its profit in dollars (its big figure is the multiple).
 */
export const TRADES_PAIR = { best: "Best trade", toughest: "Toughest trade", profit: "Profit" } as const;

/** The honesty line on the SOL market screens. */
export const SOL_NOT_YOURS = "This is SOL's price, not your chart.";

/** Shown in the receipt when the fee total is not known. Never $0. */
export const FEES_NOT_COUNTED = "not counted";
/** The top token's label everywhere it shows (receipt, card): it is the Top five's leader by swap count. */
export const TOP_TOKEN_LABEL = "Most traded";
/** A one-token year: there is nothing to rank, so the label says so. */
export const ONLY_TOKEN_LABEL = "Only token";

/** "Most traded" names the one ranking (lib/report/consistency.ts); a one-token year has nothing to rank. */
export function topTokenLabelFor(tokenCount: number): string {
  return tokenCount === 1 ? ONLY_TOKEN_LABEL : TOP_TOKEN_LABEL;
}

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

/**
 * The cover of a cut report whose window is a month or less (R2-12): "5 days of your 2026" says how much of the year this
 * is, where "Part of your 2026" left a 5-day stretch sounding like most of it. One day reads "1 day of your 2026".
 */
export const INTRO_SHORT_WINDOW_MAX_DAYS = 31;
export function introShortWindowSetup(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"} of your 2026`;
}
