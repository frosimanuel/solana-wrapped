import type { Side, VersusResult } from "@/lib/versus/compare";

/**
 * What a duel says when it is sent: built only from strings the result page prints (the score, the round labels, the
 * handles), never a new claim and never the first person. The headline on the page and the share text both read these
 * helpers, so the two cannot drift apart.
 */

/** The scoreboard as the share text writes it: "5 : 1". */
export function duelScore(result: VersusResult): string {
  return `${result.score.a} : ${result.score.b}`;
}

/**
 * The first label the page hands this side, reading the rounds in the order they are shown: the award of a round it
 * won, or the roast of a round it lost (only rounds that carry one). A side the rounds never label (every round tied, or
 * lost without a roast) falls back to its handle. Labels are upper-cased the way the page draws them (`.type-tag`).
 */
export function duelLabel(result: VersusResult, side: Side): string {
  for (const round of result.rounds) {
    if (round.winner === "tie") continue;
    const title = round.winner === side ? round.award : round.roast;
    if (title !== null) return title.toUpperCase();
  }
  return result[side].handle;
}

/** "5 : 1. BUTTON MASHER vs WEEKEND TOURIST. Who had the worse 2026 on Solana?" */
export function duelShareText(result: VersusResult): string {
  return `${duelScore(result)}. ${duelLabel(result, "a")} vs ${duelLabel(result, "b")}. Who had the worse 2026 on Solana?`;
}

/** The X compose link for the same text and URL. */
export function postOnXHref(text: string, url: string): string {
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}
