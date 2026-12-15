import type { DrawerEntry } from "@/lib/slides/view-model";

/**
 * What the Method drawer says about every screen the Wave C story added (docs/plans/wave-c.md 2.2). One row per
 * screen: the endpoint it reads, the window and the method. Sources: `lib/report/extras-schema.ts` (the fields each
 * screen draws) and `docs/research/story-data-audit.md` (the endpoints behind them). A screen that is skipped for a
 * wallet is still described, because Method explains the whole story, not only the screens one wallet saw.
 */
export interface MethodBeat {
  readonly id: string;
  /** The screen's name as the person sees it, plain words. */
  readonly name: string;
  readonly entries: readonly DrawerEntry[];
}

const TRADES_ENTRY: DrawerEntry = {
  source: "helius",
  endpoint: "getTransactionsForAddress (full) and /v1/parsed-events/transactions",
  window: "Jan 1 of the year to the end of your window. Past 5,000 transactions we keep the newest 5,000, so the window starts where they reach back to",
};

const OHLCV_ENDPOINT = "onchain/networks/solana/tokens/{mint}/ohlcv/day";

export const METHOD_BEATS: readonly MethodBeat[] = [
  {
    id: "rhythm",
    name: "Your rhythm",
    entries: [{ ...TRADES_ENTRY, method: "We count your swaps per UTC day. A streak is days in a row with a swap. A break is the longest gap between two active spells." }],
  },
  {
    id: "held",
    name: "How long you held",
    entries: [
      {
        ...TRADES_ENTRY,
        method: "For each token: first buy to last sell, moving-average cost basis. The median and the fastest flip use the same pairs.",
      },
    ],
  },
  {
    id: "busiest",
    name: "Your busiest day",
    entries: [{ ...TRADES_ENTRY, method: "The UTC day with the most swaps; the busiest hour is the UTC hour of that day with the most. Volume is in dollars on that day." }],
  },
  {
    id: "sells",
    name: "Sells and what happened next",
    entries: [
      { ...TRADES_ENTRY, method: "Win rate is the share of sells that closed above your average buy price, over the sells we could price." },
      {
        source: "coingecko",
        endpoint: OHLCV_ENDPOINT,
        method: "Missed and saved totals compare your sell with the token's later daily closes. Only tokens we could price are counted.",
        window: "Your sell day to the end of your window",
      },
    ],
  },
  {
    id: "solyear",
    name: "SOL's year",
    entries: [
      {
        source: "coingecko",
        endpoint: "coins/solana/market_chart/range",
        method: "SOL's price, not your chart. Daily prices at 00:00 UTC, drawn as one point a week. High, low and worst day come from the daily series.",
        window: "Jan 1 to the end of your window (the day your report was cut, or the report date)",
      },
    ],
  },
  {
    id: "solmoments",
    name: "SOL and your trades",
    entries: [
      {
        source: "coingecko",
        endpoint: "coins/solana/market_chart/range",
        method: "Each buy you paid for in SOL is set against holding that SOL until the sale, at SOL's daily price.",
        window: "Your buy day to your sell day",
      },
    ],
  },
  {
    id: "ticker",
    name: "The small print",
    entries: [
      {
        ...TRADES_ENTRY,
        method: "Network fees come from each transaction's own fee. Airdrops and free tokens count only when they had a price; a free token never shows as a dollar value.",
      },
    ],
  },
  {
    id: "dead",
    name: "Dead on arrival and survivors",
    entries: [
      {
        source: "coingecko",
        endpoint: OHLCV_ENDPOINT,
        method: "A token is dead after its last day with real trading volume, not its last trade or its liquidity.",
        window: "From the token's first candle to the end of your window",
      },
    ],
  },
  {
    id: "token-facts",
    name: "Token facts (kept, not shown yet)",
    entries: [
      {
        source: "coingecko",
        endpoint: "onchain/networks/solana/tokens/{mint}/info",
        method: "Today's CoinGecko tags, holder count and graduation date, for up to 12 tokens. These are today's tags, not the tags on the day you traded.",
        window: "Read once when the report is made",
      },
    ],
  },
];
