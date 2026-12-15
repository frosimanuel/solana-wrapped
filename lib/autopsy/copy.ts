import type { ExclusionReason, TokenDeaths } from "./schema";

export const METHOD_URL = "https://github.com/frosimanuel/solana-wrapped/blob/main/docs/specs/token-deaths-v1.md";

/**
 * What a "not kept" peak means, in plain words (docs/specs/token-deaths-v1.md, source `baked-report`): the rule ran on
 * real CoinGecko day candles during the demo bake, which stored the death date but not the candles.
 */
export const NOT_KEPT_NOTE =
  "\u201cNot kept\u201d means we read that token\u2019s CoinGecko daily candles when we built the demo wallets but did not save them: its last $100 day was recorded then, its busiest day was not.";

/**
 * Which demo wallets the dataset came from, against the whole pool the landing serves: "4 of our 8 demo wallets". The
 * dataset was derived from the first wallets baked (`dataset.source.demoWallets`), the pool grew later
 * (`DEMO_POOL.length`), so both counts are passed in and neither is a literal. Equal counts read "our 8 demo wallets".
 */
export function walletSource(usedWallets: number, poolWallets: number): string {
  if (usedWallets >= poolWallets) return `our ${plural(usedWallets, "demo wallet", "demo wallets")}`;
  return `${usedWallets} of our ${plural(poolWallets, "demo wallet", "demo wallets")}`;
}

/** Each reason reads after its count: "1 was …", "3 were …". */
const REASON_TEXT: Readonly<Record<ExclusionReason, { readonly one: string; readonly many: string }>> = {
  "death-date-before-a-wallet-trade": {
    one: "was traded by a demo wallet after its death date",
    many: "were traded by a demo wallet after their death date",
  },
  "synthetic-demo-token": {
    one: "was a stand-in address from a design mock-up, not a real Solana token",
    many: "were stand-in addresses from a design mock-up, not real Solana tokens",
  },
  "not-dead-as-of-capture": {
    one: "was still trading when we saved its price history",
    many: "were still trading when we saved their price history",
  },
  "never-reached-threshold": {
    one: "never had a $100 day",
    many: "never had a $100 day",
  },
};

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "5 tokens were left out: 1 …; 3 …; 1 …." Every exclusion is counted on the page, never silent. */
export function exclusionSentence(dataset: TokenDeaths): string {
  const total = dataset.excluded.reduce((n, e) => n + e.count, 0);
  if (total === 0) return "Nothing was left out.";
  const parts = dataset.excluded.map((e) => {
    const text = REASON_TEXT[e.reason];
    return `${e.count} ${e.count === 1 ? text.one : text.many}`;
  });
  return `${plural(total, "token was", "tokens were")} left out: ${parts.join("; ")}.`;
}
