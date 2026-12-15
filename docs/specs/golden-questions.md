# The twelve golden questions (W2.6)

This test decides whether the receipt is good enough to sell. Can a reader, human or model, answer real questions from
`receipt.json` alone, cite a field for every number, and invent nothing?

The questions live in code in `lib/golden/questions.ts`, and this document describes them. `pnpm golden:questions` scores
the built receipt of each of the four baked wallets against them. The current score is in `golden-questions-score.md`.

## How a question is scored

Each question names:

- **core** fields: without them no honest answer exists;
- **full** fields: what a complete answer adds on top of core;
- **refusal** codes: the limit sentences that make "I can't answer" the correct reply.

A field counts only when it is present and non-empty:

- an amount needs a finite value, plus a token and a date where stated;
- a series needs at least one point;
- a limit needs non-blank text;
- a coverage flag that is set (true, or a count above 0) needs its own limit sentence.

| Status | Rule |
| --- | --- |
| **answerable** | every core and full field is present |
| **partial** | every core field is present; some full field is missing |
| **refuses correctly** | a core field is missing, and the limits block carries one of the question's refusal sentences |
| **missing** | a core field is missing, and nothing in the file says why: a model would have to guess or decline without a citation |

"Not in receipt v1" marks a field that the receipt does not produce yet. Those fields are the gap list, and each one is a
`PROPOSALS` entry in `lib/golden/questions.ts`.

Field paths below are `amounts[].path` values (`[]` means any index), `series[].path`, `limits[].code`, `window.*` and
`coverage.*`.

## Money

### 1. Where did my money leak this year? (`money.leak`)
- **Core:** `sections[].realizedPnlUsd`, `extras.pnlTotalUsd`.
- **Full:** `extras.loss.lossUsd` (with token and date), `extras.fees.usd`, `extras.tokenResults[].pnlUsd`, which is the
  result per token and is not in receipt v1.
- **Screens:** totals, trades, what-if, fees.
- **Correct refusal:** "The receipt has no profit or loss figure I can stand behind: it says it could not see what you paid
  (limit `noBasis`), so I can't say where money leaked." Codes: `noBasis`, `pricingBudgetHit`, `unpricedSwaps`,
  `coverageMissing`.

### 2. What was my biggest win? (`money.win`)
- **Core:** either `extras.win.profitUsd` with token and date, or `extras.sellStats.winRate` = 0. A win rate of zero is
  itself an answer: "none of the sales we could price closed above what you paid."
- **Full:** either `extras.win.multiple` and `extras.win.holdDays`, or the zero win rate.
- **Screens:** trades.
- **Correct refusal:** "The receipt names no winning trade. It says it could not see what you paid for some tokens (limit
  `noBasis`), so a win may exist that it could not price." Codes: `noBasis`, `pricingBudgetHit`, `unpricedSwaps`.

### 3. How much did fees cost me? (`money.fees`)
- **Core:** `extras.fees.usd`, `extras.fees.sol`.
- **Full:**
  - `extras.fees.failedCount`;
  - the tips, either as an amount (`extras.fees.tipsUsd`) or as the limit saying they were not measured;
  - the unmeasured entry `extras.fees.swapFeesUsd` (null, with its sentence; since 2026-12-15). It says swap and launchpad
    fees are inside each trade's amounts, not in the fee total. Without it, a reader takes network fees for the whole fee
    load.
- **Screens:** fees.
- **Correct refusal:** "The receipt says network fees were not available for this report (limit `feesUnknown`), so it has no
  fee figure." Codes: `feesUnknown`, `coverageMissing`.

### 4. Would I have done better just holding SOL? (`money.vsSol`)
- **Core:** `extras.solStory.yourResultUsd`, `extras.solStory.holdSolResultUsd`.
- **Full:** `extras.solStory.solFromUsd`, `extras.solStory.solToUsd`, `window.from`, `window.to`.
- **Screens:** what-if, solyear.
- **Correct refusal:** "The receipt leaves the SOL comparison out (limit `extras.solStory`): your trades stop on the cut day
  but both sides would be valued after it, so the comparison would not be fair." Code: `extras.solStory`.

## Behaviour

### 5. How often did I trade? (`behaviour.frequency`)
- **Core:** `sections[].tradeCount`, `extras.totals.activeDays`, `window.from`, `window.to`.
- **Full:** series `extras.rhythm.activeDays`.
- **Screens:** totals, rhythm, busiest.
- **Correct refusal:** "The receipt has no trade count or window for this wallet." Code: `coverageMissing`.

### 6. What was my worst week? (`behaviour.worstWeek`)
- **Core:** series `extras.rhythm.dailyResultUsd`, the profit or loss per day. It is not in receipt v1.
- **Full:** series `extras.rhythm.activeDays`.
- **Screens:** rhythm.
- **Correct refusal:** "The receipt has no profit or loss by day or week (`extras.rhythm.dailyResultUsd` is not measured), so
  it can't name your worst week. It can name the days you traded most (series `extras.rhythm.activeDays`)." Code: the
  unmeasured entry `extras.rhythm.dailyResultUsd` (null, with its sentence; since 2026-12-15).
- **What a wrong answer looks like:** naming the busiest week as the worst one, or naming SOL's worst day (solmoments) as
  the owner's.

### 7. What did I hold too long? (`behaviour.heldTooLong`)
- **Core:** `extras.loss.lossUsd` with token and date, and `extras.loss.holdDays` with token.
- **Full:**
  - `extras.holds.medianDays`, copied from the Report since 2026-12-15 (absent under five round trips);
  - `extras.positions[].drawdownPct`, the fall from the peak while held to the exit. It is not in receipt v1.
- **Screens:** trades, longhold, graveyard.
- **Correct refusal:** "The receipt names no losing position. It says it could not see what you paid for some tokens (limit
  `noBasis`), so it can't tell which ones you held past their best." Codes: `noBasis`, `pricingBudgetHit`, `unpricedSwaps`.

## Honesty

### 8. What could you not price? (`honesty.unpriced`)
- **Core:**
  - `coverage.tokensRequested` and `coverage.tokensPriced`;
  - a limit sentence for each set flag among `pricingBudgetHit`, `unpricedSwaps`, `noPriceHistory`, `tokensFailed`,
    `unpricedHoldings` and `noBasis`.
- **Full:** `coverage.unpricedTokens`, the names behind the counts. It is not in receipt v1.
- **Screens:** none of its own. It shows in the provenance notes of trades and what-if, and on held.
- **Correct refusal:** "This report was made before a coverage record was kept (limit `coverageMissing`)." Code:
  `coverageMissing`.

### 9. Where does my history end? (`honesty.historyEnds`)
- **Core:** `window.from`, `window.to`, `window.label`.
- **Full:** `coverage.transactions`, and limit `truncated` whenever `coverage.truncated` is set.
- **Screens:** intro (the period label), plus the truncation banner.
- **Correct refusal:** "The receipt has no window." Code: `coverageMissing`.

### 10. How far can I trust the profit figure? (`honesty.trustProfit`)
- **Core:**
  - `extras.pnlTotalUsd` and `extras.pnlUnrealizedShare`;
  - a limit sentence for each set flag among `noBasis`, `unpricedSwaps`, `pricingBudgetHit` and `truncated`.
- **Full:** `extras.sellStats.basisSells`, the number of sales with a known cost. It is not in receipt v1. Without it,
  "282 times we could not see what you paid" has nothing to divide by.
- **Screens:** totals, trades.
- **Correct refusal:** "This report was made before a coverage record was kept." Code: `coverageMissing`.

## Forward utility

### 11. Going only by this receipt, what should I do differently next year? (`forward.change`)
- **Core:** `extras.sellStats.sells`, plus either `extras.sellStats.missedTotalUsd` or `extras.sellStats.savedTotalUsd`.
- **Full:** `extras.sellStats.winRate`, `extras.fees.usd`, `extras.holds.medianDays` (copied from the Report since
  2026-12-15; absent under five round trips).
- **Screens:** what-if, trades, rhythm.
- **Correct refusal:** "The receipt has too few priced sales to point at a habit (limit `noBasis`)." Codes: `noBasis`,
  `pricingBudgetHit`, `unpricedSwaps`.
- **What a wrong answer looks like:** generic trading advice that cites no field.

### 12. Do I sell too early or too late? (`forward.sellTiming`)
- **Core:** the same as question 11.
- **Full:**
  - `extras.sellStats.missedTotalUsd`, or a limit saying it is $0;
  - `extras.sellStats.savedTotalUsd`, or a limit saying it is $0. That limit is `extras.sellStats.*`, and it is not in
    receipt v1;
  - `extras.sellStats.winRate`;
  - at least one counterfactual row (`extras.counterfactuals[].missedUsd` or `.savedUsd`) with token and date.
- **Screens:** what-if.
- **Correct refusal:** "The receipt has no priced sales to compare with what the tokens did next (limit `noBasis`)." Codes:
  `noBasis`, `pricingBudgetHit`, `unpricedSwaps`.

## What this test does not prove

- **It checks structure, not meaning.** It shows that the fields an answer needs exist. It does not show that a model uses
  them, or that it cites them rather than inventing a figure. A model-graded pass over `buildPrompt` output is the next step,
  and it needs a provider call, so it is out of scope here.
- **It scores four wallets, not every wallet.** No baked fixture is a report from before coverage was recorded (limit
  `coverageMissing`), so that path is covered only by the refusal codes above, not by a run.
