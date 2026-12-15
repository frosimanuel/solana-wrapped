// The committed score of the receipt against the golden questions (docs/specs/golden-questions-score.md), per baked fixture.
// `pnpm golden:questions` fails when any cell differs, better or worse: a PR that moves a question updates this table and the
// score doc in the same change.
import type { Status } from "./evaluate";

const A28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const A5F = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const AFK = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const AHF = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";
const A6R = "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe";
const A3Y = "3YNcxtK6X1yfRRtrvXNeUgit2dNLg3qziWn6ikSrBB3N";
const AHE = "HEHuAEtncBvNrojE3UBUpnWN8R6UWfqBTbra8vjXpmpb";
const A5A = "5anmkDHciDB9uVfMVNy1pckYyow3pe7wyhV5bWzwCG6J";

function row(
  a28: Status,
  a5f: Status,
  afk: Status,
  ahf: Status,
  a6r: Status,
  a3y: Status,
  ahe: Status,
  a5a: Status,
): Readonly<Record<string, Status>> {
  return { [A28]: a28, [A5F]: a5f, [AFK]: afk, [AHF]: ahf, [A6R]: a6r, [A3Y]: a3y, [AHE]: ahe, [A5A]: a5a };
}

export const GOLDEN_EXPECTED: Readonly<Record<string, Readonly<Record<string, Status>>>> = {
  "money.leak": row("partial", "partial", "partial", "partial", "partial", "partial", "partial", "partial"),
  "money.win": row("answerable", "answerable", "answerable", "refuses", "answerable", "answerable", "answerable", "answerable"),
  "money.fees": row("answerable", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable"),
  "money.vsSol": row("answerable", "refuses", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable"),
  "behaviour.frequency": row("answerable", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable"),
  "behaviour.worstWeek": row("refuses", "refuses", "refuses", "refuses", "refuses", "refuses", "refuses", "refuses"),
  "behaviour.heldTooLong": row("partial", "partial", "partial", "refuses", "partial", "partial", "partial", "partial"),
  "honesty.unpriced": row("partial", "partial", "partial", "partial", "partial", "partial", "partial", "partial"),
  "honesty.historyEnds": row("answerable", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable", "answerable"),
  "honesty.trustProfit": row("partial", "partial", "partial", "partial", "partial", "partial", "partial", "partial"),
  "forward.change": row("answerable", "answerable", "answerable", "partial", "answerable", "answerable", "answerable", "answerable"),
  "forward.sellTiming": row("partial", "answerable", "partial", "partial", "answerable", "answerable", "answerable", "partial"),
};
