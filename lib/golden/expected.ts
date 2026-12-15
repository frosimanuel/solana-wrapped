// The committed score of the receipt against the golden questions (docs/specs/golden-questions-score.md), per baked fixture.
// `pnpm golden:questions` fails when any cell differs, better or worse: a PR that moves a question updates this table and the
// score doc in the same change.
import type { Status } from "./evaluate";

const A28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const A5F = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const AFK = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const AHF = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";

function row(a28: Status, a5f: Status, afk: Status, ahf: Status): Readonly<Record<string, Status>> {
  return { [A28]: a28, [A5F]: a5f, [AFK]: afk, [AHF]: ahf };
}

export const GOLDEN_EXPECTED: Readonly<Record<string, Readonly<Record<string, Status>>>> = {
  "money.leak": row("partial", "partial", "partial", "partial"),
  "money.win": row("answerable", "answerable", "answerable", "refuses"),
  "money.fees": row("answerable", "answerable", "answerable", "answerable"),
  "money.vsSol": row("answerable", "refuses", "answerable", "answerable"),
  "behaviour.frequency": row("answerable", "answerable", "answerable", "answerable"),
  "behaviour.worstWeek": row("refuses", "refuses", "refuses", "refuses"),
  "behaviour.heldTooLong": row("partial", "partial", "partial", "refuses"),
  "honesty.unpriced": row("partial", "partial", "partial", "partial"),
  "honesty.historyEnds": row("answerable", "answerable", "answerable", "answerable"),
  "honesty.trustProfit": row("partial", "partial", "partial", "partial"),
  "forward.change": row("answerable", "answerable", "answerable", "partial"),
  "forward.sellTiming": row("partial", "answerable", "partial", "partial"),
};
