# Golden questions: the current score (receipt v1, updated 2026-12-15)

This scores `golden-questions.md` against the receipt built by `lib/receipt/build.ts`. It uses the four baked wallets.
`pnpm golden:questions` reproduces every cell, and it fails if any cell drifts from `lib/golden/expected.ts`.

**2026-12-15 (branch `receipt/fields-v2`):** the first three gap-list items landed. `extras.holds.medianDays` and
`extras.holds.longest.days` are copied into `amounts`. Two figures no Report holds are now listed as null in the new
optional `unmeasured[]`, each with its sentence: `extras.fees.swapFeesUsd` and `extras.rhythm.dailyResultUsd`. Q3 is
answerable on all four wallets. Q6 goes from missing to a correct refusal. Q11 is answerable on 28K7, 5FZf and FKey. The
2026-12-14 baseline below the table was scored at `ae590cc`.

Run from `/home/dev/orca/workspaces/solana-wrapped/golden` on branch `receipt/golden`, base `ae590cc`:
`pnpm golden:questions --what-if` exited 0. It made no network calls, because `fetch` is replaced by a thrower.

Wallets: **28K7** = 28K7hJ…RV8K, **5FZf** = 5FZfE9…CftiJ (mihao; history cut at Nov 13, pricing budget hit),
**FKey** = FKeyMd…tgc4ND, **HfzG** = HfzGPZ…YgMS (11 trades, no trades screen).

## Score

| # | Question | 28K7 | 5FZf | FKey | HfzG | What blocks a full answer |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Where did my money leak? | partial | partial | partial | partial | no result per token (`tokenResults`); HfzG also has no toughest trade |
| 2 | Biggest win? | answerable | answerable | answerable¹ | refuses correctly (`noBasis`) | n/a |
| 3 | Fee load? | answerable | answerable | answerable | answerable | n/a (swap and launchpad fees: unmeasured, with sentence) |
| 4 | Better off holding SOL? | answerable | refuses correctly (`extras.solStory`) | answerable | answerable | n/a |
| 5 | How often did I trade? | answerable | answerable | answerable | answerable | n/a |
| 6 | Worst week? | refuses correctly | refuses correctly | refuses correctly | refuses correctly | no profit by day (`dailyResult`, pipeline); the refusal cites unmeasured `extras.rhythm.dailyResultUsd` |
| 7 | Held too long? | partial | partial | partial | refuses correctly (`noBasis`) | no fall-while-held (`drawdownWhileHeld`); the median hold is now in |
| 8 | What couldn't you price? | partial | partial | partial | partial | counts only, no token names (`unpricedTokens`) |
| 9 | Where does history end? | answerable | answerable | answerable | answerable | n/a |
| 10 | How far can I trust the profit? | partial | partial | partial | partial | no denominator for `noBasis` (`basisSells`) |
| 11 | What should I do differently? | answerable | answerable | answerable | partial² | HfzG: no win rate and no median hold (2 sales, under 5 round trips) |
| 12 | Sell too early or too late? | partial³ | answerable | partial³ | partial²³ | an absent total reads as "unknown", not $0 (`sellStats.zeroTotals`) |

**Totals over 48 cells:** 22 answerable, 19 partial, 7 refuse correctly, 0 missing (baseline 2026-12-14: 15, 26, 3, 4).

**By question, at its weakest wallet:**
- Answerable on every wallet: 3, 5 and 9.
- Answerable or a correct refusal on every wallet: 2, 4 and 6.
- Partial: 1, 7, 8, 10, 11 and 12.
- Missing: none.

1. FKey has no winning trade and a win rate of 0 over the sales with a known cost. The honest answer is "none of your priced
   sales closed above what you paid", and the receipt supports it.
2. HfzG has no `extras.sellStats.winRate` and no `extras.holds.medianDays`. The pipeline leaves the rate out below a minimum number of sales with a known
   cost (`lib/report/stages/wave-extras.ts`), and HfzG has 2 sales. No limit sentence says why the rate is absent. That is a
   gap of the same kind as footnote 3.
3. `extras.sellStats.missedTotalUsd` is absent on 28K7, FKey and HfzG. `wave-extras.ts:191` writes `undefined` when the total
   is $0, so in practice absent means $0. The receipt can't copy a zero that the Report dropped, and nothing in the file says
   so. A careful model has to say "unknown", and a careless one says "$0" without a citation.

## Where the structural score is kinder than a reader would be

- **Question 1, HfzG:** `sections[0].realizedPnlUsd` is exactly 0, and 4 `noBasis` events sit beside it. A reader may take
  the 0 as "broke even". The `noBasis` sentence says those amounts are left out of profit, so a careful reader is covered. It
  is still the most misreadable number in the four files.
- **Question 3, every wallet:** none of the four decks has a fees screen. The fee amounts carry `section: null`, so a model
  can cite the field but not a screen. "Network fees" is also easy to take for the whole fee load. That is why the proposed
  swap-fee sentence counts toward full.
- **Question 7:** partial on three wallets means the receipt can name the toughest trade and how many days it was held. It
  cannot say that the toughest trade was held too long, as opposed to bought badly. With `holds` copied in (2026-12-15), a model can add
  that the median hold is 0 days on 28K7, 5FZf and FKey (the Report has it), which is the real behavioural finding.
- **Question 8, 5FZf:** 60 of 161 tokens have prices. The receipt states this plainly, but it can't say which 101 tokens are
  unpriced.

## Side finding outside the twelve

The persona screen in the receipt has no persona: `hero` is null, and the headline is the fixed "Your type". Its provenance
says "The rule that matched is named on the slide." The receipt carries no rule and no name, so "what kind of trader am I?"
has no answer in the file. This is not checked against the deck here.

## Gap list for wave two

`--what-if` counts the cells each proposed field would move if it were added alone:

| Proposal | Cost | Cells moved |
| --- | --- | --- |
| ~~`holds`~~ | landed 2026-12-15 | 3 (Q11) |
| ~~`extras.fees.swapFees`~~ | landed 2026-12-15 as unmeasured `extras.fees.swapFeesUsd` | 4 (Q3) |
| ~~`extras.dailyResult`~~ | landed 2026-12-15 as unmeasured `extras.rhythm.dailyResultUsd` | 4 (Q6) |
| `sellStats.zeroTotals`: a limit sentence when a sales total is absent because it is $0 | sentence | 2 (Q12 → answerable on 28K7, FKey) |
| `dailyResult`: series of realized result per day | pipeline | 4 (Q6 missing → answerable) |
| `unpricedTokens`: names of unpriced tokens in coverage | pipeline | 4 (Q8 → answerable) |
| `basisSells`: sales with a known cost | pipeline | 4 (Q10 → answerable) |
| `tokenResults`: result per token | pipeline | 3 (Q1 → answerable on 28K7, 5FZf, FKey) |
| `drawdownWhileHeld`: fall from the peak while held | pipeline | 3 (Q7 → answerable on 28K7, 5FZf, FKey, now that `holds` is in) |

The first three together were projected at 22 answerable, 19 partial, 7 refuse correctly and 0 missing; the landed score
matches that projection cell for cell.
