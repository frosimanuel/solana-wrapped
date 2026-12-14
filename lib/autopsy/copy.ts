import type { ExclusionReason, TokenDeaths } from "./schema";

export const METHOD_URL = "https://github.com/frosimanuel/solana-wrapped/blob/main/docs/specs/token-deaths-v1.md";

const REASON_TEXT: Readonly<Record<ExclusionReason, string>> = {
  "death-date-before-a-wallet-trade": "a demo wallet traded it after its death date",
  "synthetic-demo-token": "placeholder tokens from our demo deck, not real",
  "not-dead-as-of-capture": "still trading when the candles were saved",
  "never-reached-threshold": "never had a $100 day",
};

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "5 tokens were left out: 1 …; 3 …; 1 …." Every exclusion is counted on the page, never silent. */
export function exclusionSentence(dataset: TokenDeaths): string {
  const total = dataset.excluded.reduce((n, e) => n + e.count, 0);
  if (total === 0) return "Nothing was left out.";
  const parts = dataset.excluded.map((e) => `${e.count} ${REASON_TEXT[e.reason]}`);
  return `${plural(total, "token was", "tokens were")} left out: ${parts.join("; ")}.`;
}
