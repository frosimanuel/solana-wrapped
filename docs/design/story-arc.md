# Story arc: a deck of 10 to 14 screens (lane S2, D-053)

Written 2026-12-04 by lane S2 (design writing, no code). Inputs: `docs/VISION.md` entries of 2026-12-04 (16:35 and 16:40 UTC),
D-046 to D-053, `docs/design/wrapped-direction.md`, the five wrapped research files, `lib/slides/view-model.ts`,
`lib/slides/archetype.ts`, `lib/design/fields.ts` and the three baked fixtures in `fixtures/report/`.

**Status.** Proposal for the orchestrator's `docs/plans/wave-c.md`. Where this file and `docs/VISION.md` disagree, VISION wins.
Lane S1's `docs/research/story-data-audit.md` did not exist when this was written, so every beat that is not a field of the
current view-model is marked **NEEDS S1** with the data in plain words. Nothing marked NEEDS S1 may ship until S1 confirms we can
compute it honestly. Lane S3 owns how each hand-off moves; lane U1 owns the look and the F6 field.

**Fixture shorthand** (real data, baked 2026-12-02, period "2026 so far"):
- **28K** = `28K7hJ…RV8K`: 35 trades, 12 tokens, 6 active days, $2,085 volume. Persona by the code today: The Sniper.
- **5FZf** = `5FZfE9…CftiJ`: 640 trades, 133 tokens, 62 active days, $65,036 volume. The report is cut short: window ends
  2026-11-13, 5,000 transactions read, only 60 of 161 tokens priced. Persona: The One That Got Away.
- **FKey** = `FKeyMd…gc4ND`: 14 trades, 6 tokens, 3 active days, $915 volume. Persona: The Gravedigger.

No fixture is a holder or has fewer than 10 trades. Those two variants use templates with slots and say so.

---

## 1. The shape

Four chapters, then the card. Every chapter ends on a hand-off, so the deck reads as one gesture.

| Chapter | Screens | Feeling it lands |
|---|---|---|
| **Hook** | HOOK, QUIZ, RECEIPT | "Oh, it knows me." A grab, a game, then proof it read the real wallet. |
| **Build** | DAY ONE or BUSIEST, RHYTHM, TOP 5, TICKER, SOL'S YEAR | "That is how I actually behaved." Warm, specific, a little funny. Nobody loses face yet. |
| **Peak** | BEST AND TOUGHEST, GRAVEYARD, WHAT IF | "Ouch / wow." The three screens people screenshot. The pain and the glory live here. |
| **Identity** | YOU VS EVERYONE (when the sample passes), PERSONA | "So that is who I was." One label, explained by one real fact. |
| **Close** | CARD, End row | "I will post this." The poster, then Replay / Try another wallet. |

The Wave B screens stay as anchors and move into the arc unchanged in content: Intro to HOOK, totals receipt to RECEIPT, trades
to BEST AND TOUGHEST, graveyard to GRAVEYARD, what-if to WHAT IF (its SOL half moves to SOL'S YEAR), percentile to YOU VS EVERYONE,
card and End to CARD. Seven anchors, up to seven new screens.

**Fields.** Only night, ultraviolet, sun, coral, pink and the placeholder F6. Pink is free because the percentile is hidden
(D-036) and What if lost mint (D-052). F6 takes What if by default; U1 may rename it. Card and End need a decision (open
question 2). I assume card = sun and End = night until U1 answers.

---

## 2. The master deck (14 slots)

Order, field and hand-off at a glance. IDs are used in the rest of the file. "Cond" means the slot needs its data or it is
skipped (section 5).

| # | ID | Name | Field | Hero | Hands to the next screen |
|---|---|---|---|---|---|
| 1 | HOOK | Your year | ultraviolet | the hook figure ("12x" or the trade count) | the lime comet head |
| 2 | QUIZ | Guess first | pink | the real number after the guess | the revealed number |
| 3 | RECEIPT | The receipt | sun | volume, counted | the receipt's ruled line |
| 4 | DAY1 | Day one | night | the first-trade date | the date chip |
| 5 | RHYTHM | Your rhythm | F6 | active days | the lit calendar dots |
| 6 | TOP5 | Top five countdown | coral | the number-one token | the #1 token logo |
| 7 | TICKER | The small print (montage) | ultraviolet | no single hero; a scrolling ticker | the ticker band |
| 8 | SOLYEAR | SOL's year | sun | SOL's move over the window | "your result" number |
| 9 | BESTWORST | Best and toughest | coral | the best multiple, then the loss | the toughest token chip |
| 10 | GRAVE | The graveyard | night | "N of M" | one tombstone, or the soil line |
| 11 | WHATIF | What if | F6 | the multiple or the drop | the multiple, shrunk |
| 12 | VSALL | You vs everyone (cond, hidden today) | pink | "Top N%" | the percentile marker |
| 13 | PERSONA | Who you were | ultraviolet | the archetype title in Anton | the title, scaled down |
| 14 | CARD | Your card (End row on it) | sun | the archetype title on the card | the card, shrinking into the End |

**Neighbor check on the full list:** uv, pink, sun, night, F6, coral, uv, sun, coral, night, F6, pink, uv, sun. No two neighbors
share a field. Skips and swaps change neighbors, so the stage must run the order rule from direction section 3 after assembly
(section 5, rule 5).

Slots 1 to 14 are the **maximum**. Every wallet gets between 10 and 15 screens (section 4 gives the counts).

---

## 3. Screen by screen

Format per screen: **Job** and feeling; **Hero**; **Setup** (the line on the new field); **One sentence**; **Data**; **Field**;
**Hands**; **Skip**; **Copy** from the fixtures. Setup lines and sentences follow direction section 8; the copy lane owns
final wording in `lib/slides/copy.ts`. Money formats follow D-043 (the copy below writes figures the way the view model does
today; the build renders them with the existing formatters).

### 1. HOOK, "Your year" (ultraviolet) [anchor: Intro]
- **Job.** Promise one specific thing, fast. Feeling: curiosity with a small sting.
- **Amended by D-058 (Dec 4):** the hook shows no number another screen owns. Hero = the lead sale's ticker as a word,
  else the best win's ticker, else the year; the sentence teases without a number. The copy lines below are superseded.
- **Hero.** `hero` from the view model: the multiple or the drop of the lead sale; a trade count when none exists.
- **Setup.** Tag `2026 so far · 5FZfE9…CftiJ`, Anton "YOUR YEAR". Comet sweeps in.
- **One sentence.** The hook, token on a lime tilt slab.
- **Data.** Existing: `IntroSlide.data.teaser`, `Common.hero`, `shortAddress`, `period`.
- **Hands.** The lime comet head keeps flying and parks as the "?" disc beside the quiz options.
- **Skip.** Never skipped. Pool for the hero: lead sale, else best realized win, else trade count.
- **Copy.**
  - 5FZf: hero "12x". "You sold mihao 5 days before it rose 12x." (from `counterfactual.multiple` 12.2, `daysEarly` 5).
  - 28K: hero "35". "35 trades, 12 tokens, and 5 of them didn't make it." (teaser format is in the view model).
  - FKey: hero "14". "14 trades, 6 tokens, and 3 of them didn't make it."

### 2. QUIZ, "Guess first" (pink) [new; the genre's tap-to-guess]
- **Job.** Make the reader do something. A guess commits attention, so the real number lands harder. Feeling: playful.
- **Hero.** After the tap, the real number, counted up in Anton. Before the tap, four answer chips.
- **Setup.** "Before the receipt: take a guess."
- **One sentence.** Right: "Right on." / wrong: "Not quite. It was {real}." Tone stays kind, since the answer is known and no crowd is implied.
- **Data.** Three quiz kinds, picked in this order by profile (section 4):
  - Q1 "How many trades did you make?" uses `tradeCount` (exists).
  - Q2 "Which token did you trade most?" uses `totals.topToken` plus 1 to 3 other tokens from the same wallet as wrong answers
    (exists; decoys are the wallet's own tokens, never invented). Needs at least 2 tokens.
  - Q3 "Which month was busiest?" uses a per-month trade count. **NEEDS S1** (we hold every trade, so it is a count by month).
- **Chips.** Four buckets or four tokens. The real answer's position is chosen by a hash of the address, so it is stable per wallet
  and not always last. Buckets are round numbers around the real value (for 640: "Under 100", "100 to 300", "300 to 600",
  "More than 600").
- **Honesty.** No "most people guess…" lines, no fake global stats. The quiz stores nothing. Skipping the tap (tap anywhere
  outside the chips advances) reveals the answer and moves on.
- **Field.** Pink.
- **Hands.** The real number slides up and becomes the "Trades" row on the receipt (Q1) or the top-token row (Q2).
- **Skip.** If the wallet has fewer than 2 trades there is nothing to guess: replace with FEES (section 5 pool).
- **Copy.**
  - 5FZf Q1: "How many trades did you make this year?" Answer: "640."
  - 28K Q2: "Which token did you trade the most?" Chips: TARD, PlagueNut, XMART, SATOSHI. Answer: "TARD." Note: 28K holds two
    different tokens both named TARD (two mints); the chip shows the logo or the short mint to tell them apart.
  - FKey Q1: "How many trades?" Answer: "14."

### 3. RECEIPT, "The receipt" (sun) [anchor: totals]
- **Job.** Proof. It read the real wallet. Feeling: "ok, it is accurate".
- **Hero.** Volume, counted, when volume is $1,000 or more; else the trade count (direction section 8).
- **Setup.** "First, the receipt."
- **One sentence.** `TotalsSlide.data.hero`.
- **Data.** Existing: `tradeCount`, `tokens`, `activeDays`, `volume`, `topToken`, `feesText`, `failedText`, `busiestLine`.
- **Hands.** The receipt's ruled bottom line stretches left to right and becomes the timeline in DAY1.
- **Skip.** Never skipped. Rows without data are dropped, not zeroed.
- **Copy.**
  - 5FZf: hero "$65,036". Rows: 640 trades, 133 tokens, 62 active days, fees $4.16, 13 failed. Total line: mihao.
    The period line must read "January 1 to November 13" (the report is cut short).
  - 28K: hero "$2,085". 35 trades, 12 tokens, 6 active days, fees $0.35, 11 failed.
  - FKey: hero "$915". 14 trades, 6 tokens, 3 active days, fees $0.11, 5 failed.

### 4. DAY1, "Day one" (night) [new]
- **Job.** A story beat every wallet has: where it started. Feeling: nostalgia, a smile.
- **Hero.** The date of the first trade in Anton ("OCT 6").
- **Setup.** "It started on…"
- **One sentence.** "Your first trade of the year was {token}. {N} days later you were still going." or, for a one-day wallet,
  the same-day line.
- **Data.** First trade date and its token. **NEEDS S1** (we hold every trade; the earliest in the window is one lookup).
  Not the same as the graveyard's `firstTradedAt`, which is per dead token. Caveat for S1: dust-filtered trades and a
  window that starts after Jan 1 change "first".
- **Hands.** The date chip drops onto the timeline and becomes the first lit dot in RHYTHM.
- **Skip.** If the window is truncated so the first trade is not the first of the year, or S1 cannot prove it, skip and use BUSIEST.
- **Copy (slots; S1 confirms the token).**
  - FKey: "Day one: October 2. The first token you touched in the dead list was Art, one day before it stopped trading." (Art `firstTradedAt` 2026-10-02, `livedDays` 1; confirm it was the very first trade.)
  - 28K: "Day one: October 6. You touched three tokens that day." (three graveyard tokens share `firstTradedAt` 2026-10-06; win and loss both on 2026-10-06.)

### 5. RHYTHM, "Your rhythm" (F6) [new]
- **Job.** How they behaved over time: bursts, quiet weeks. Feeling: recognition ("that was the week I couldn't stop").
- **Hero.** Active days, in Anton, with a calendar strip of dots (lit = traded). Dots are real days, never decoration.
- **Setup.** "Here is when you showed up."
- **One sentence.** "{N} active days, {busiest} trades on your busiest."
- **Data.**
  - Existing: `activeDays`, `busiest.date`, `busiest.swaps`, `busiest.busiestHourUtc`, `busiest.volumeUsd`.
  - **NEEDS S1:** the per-day trade count list (which days were active) for the dot strip; longest quiet stretch in days.
  - The busiest hour is UTC only (D-049 note). Show it as "05:00 UTC", never as the wallet's local night.
- **Hands.** The dots rearrange into five empty numbered slots for TOP5.
- **Skip.** If `activeDays` is 1: replace with BUSIEST (one day, told in full).
- **Copy.**
  - 5FZf: "62 active days. Your busiest was November 1: 94 trades, about $10.6K moved, at its peak around 05:00 UTC."
  - 28K: "6 active days. Your busiest was December 1: 11 trades."
  - FKey: "3 active days. Your busiest was October 3: 7 trades, $440 moved."

### 6. TOP5, "Top five countdown" (coral) [new; slow countdown]
- **Job.** The genre's slow countdown. The wait is the feeling. Feeling: suspense, then "of course it was that one".
- **Hero.** The number-one token, huge, with its logo. Ranks 5 to 2 step up as ruled rows, one every ~900 ms, #1 last.
- **Setup.** "Your five most-traded tokens, from the bottom."
- **One sentence.** "Number one: {token}, {N} trades." (use trades or volume, whichever S1 says is honest; state it in Method.)
- **Data.** `totals.topToken` exists. Ranks 2 to 5 **NEED S1**: a per-token trade count or volume list (we hold every trade). Caveat:
  5FZf priced only 60 of 161 tokens, so a volume rank is partial there; rank by trade count, or say "of the tokens we priced".
- **Hands.** The #1 token's logo lifts out and rides the left edge of the TICKER.
- **Skip.** Fewer than 5 tokens: count down 3 (needs at least 3). Fewer than 3: skip and use FEES.
- **Copy.** 5FZf: "Number one: mihao." 28K: "Number one: TARD." FKey (3 of 6 shown): "Number one: Art."

### 7. TICKER, "The small print" (ultraviolet) [new; montage]
- **Job.** A fast, light, funny interlude between two heavy screens. Feeling: a breath.
- **Hero.** None single. A horizontal ticker of 3 to 5 plain facts scrolls past (stepped, one fact per ~1.2 s), then parks.
- **Setup.** "And the small print."
- **One sentence.** None. The ticker is the content; the last fact stays.
- **Data (existing, each dropped when absent or zero):** `fees.usd`, `fees.failedCount`, `extras.airdrops.count` and `valueUsd`,
  `busiest.swaps`. Free tokens count only. A $0 value may mean unpriced: say "free tokens" and show a dollar value only when
  `valueUsd` is above zero (S1 to confirm what 0 means).
- **Hands.** The ticker band thins into a horizontal line, which becomes SOL's price line.
- **Skip.** Fewer than 2 facts: skip, use HELD.
- **Copy.**
  - 5FZf: "$4.16 in network fees." "13 failed attempts." "216 free tokens landed in your wallet." "94 trades in one day."
  - 28K: "$0.35 in network fees." "11 failed attempts." "11 trades in one day."
  - FKey: "$0.11 in network fees." "5 failed attempts." "7 trades in one day."

### 8. SOLYEAR, "SOL's year" (sun) [new, absorbs What if's SOL half]
- **Job.** A beat every wallet has, and the context for the peak: the market around the wallet. Feeling: perspective.
- **Hero.** SOL's move over the wallet's window, from a CoinGecko line drawn for real. Not the candle flood (that stays decoration).
- **Setup.** "Meanwhile, SOL."
- **One sentence.** "SOL went from ${from} to ${to} while you were trading. If you had just held it: {holdSol}. You: {yours}."
- **Data.** Existing: `SolCard` and `extras.solStory` (`solFromUsd`, `solToUsd`, `yourResultUsd`, `holdSolResultUsd`).
  We already fetch SOL/USD for the year in one call (`coins/solana/market_chart/range`); the report keeps only the two end
  points. **NEEDS S1:** keep the year's daily line (start, high, low, now) so the screen can show SOL's own year even when the
  wallet comparison is not complete. The comparison half shows only when `solStory` is complete (view-model rule today).
  Copy must come from the existing `SolCard` strings so the method wording stays honest.
- **Hands.** "Your result" (the number) lifts off and becomes the profit figure that opens BESTWORST.
- **Skip.** Market-only half never skipped (every wallet). Comparison half dropped when `solStory` is incomplete.
- **Copy.**
  - 28K: "SOL went from $83 to $72 over your window. Plain SOL: −$111. You: +$157."
  - 5FZf: "SOL went from $127 to $72. Plain SOL: −$3,714. You: +$5,245." (confirm the "plain SOL" method from `SolCard.ifSol` before shipping.)
  - FKey: "SOL went from $118 to $72. Plain SOL: about flat (+$0.28). You: −$237."
  - Note: $72.41 is "SOL now" in all three fixtures, so this is today's price at bake time, not the year's end.

### 9. BESTWORST, "Best and toughest" (coral) [anchor: trades]
- **Job.** The first peak: the high, then the low. Feeling: pride, then a wince.
- **Hero.** The best multiple, then the toughest loss slides through (exit before enter).
- **Setup.** "One trade went right." / "Two trades stood out." / "One trade hurt." depending on which exist.
- **One sentence.** From `TradeHalf` (profit, hold days, "on paper" when unrealized).
- **Data.** Existing: `TradesSlide.data.win`, `.loss`.
- **Hands.** The toughest trade's token chip falls into the soil of GRAVE.
- **Skip.** Neither a win nor a loss exists: use LONGHOLD or ROUNDTRIP (section 5). Loss only: one reveal, no slide-through.
- **Copy.**
  - 5FZf: "mihao: 14x, +$5,666, held 9 days." then "Hypurr: −$1,752, same day."
  - 28K: "TARD: 3.6x, +$313, same day." then "PlagueNut: −$102, same day."
  - FKey (loss only): "AI: −$59, same day."

### 10. GRAVE, "The graveyard" (night) [anchor: graveyard]
- **Job.** The second peak, the one nobody else has. Feeling: dark humor, a little grief.
- **Hero.** "N of M" in Anton, tombstones rise from the dot-grid soil.
- **Setup.** "THE GRAVEYARD."
- **One sentence.** `sameDayLine` or `heroNote`.
- **Data.** Existing: `GraveyardSlide.data` (`hero`, `tombstones`, `moreCount`, `sameDayLine`, `crossRefs`, `allAlive`).
- **Hands.** One tombstone, when its token reappears in WHATIF (28K: TARD is both dead and a dodged sale). Otherwise the soil line.
- **Skip.** Never skipped when the check ran: `allAlive` turns it into "All N still trading", the survivors variant (holders use it).
  Skipped only when no graveyard section exists; use ROUNDTRIP.
- **Copy.**
  - 28K: "5 of 12. All five were gone the day you first traded them."
  - 5FZf: "2 of 25. PLTR lived 190 days; Scooby, 0."
  - FKey: "3 of 6. Art lived 1 day. ÜBERCAT and AI, 0."

### 11. WHATIF, "What if" (F6) [anchor: what-if]
- **Job.** The then-vs-now pair for one sale: what you did, and what the token did next. Feeling: the gut punch (missed) or the relief (dodged).
- **Hero.** The multiple or the drop; the two halves open.
- **Setup.** "One sale, looked at again."
- **One sentence.** "You sold {token} {N} days before a {x} rise." / "…before it fell {pct}%."
- **Data.** Existing: `WhatIfSlide.data.items`, `.kind`, `.hero`. Its `sol` card moves to SOLYEAR.
- **Hands.** The multiple shrinks into the "why" line under PERSONA's title.
- **Skip.** No priced counterfactual: use THENNOW (section 5). Never filled with the SOL card.
- **Copy.**
  - 5FZf: "You sold mihao 5 days before a 12x. That left about $9,672 on the table."
  - 28K: "You sold TARD before it fell 78%. That kept about $339 in your pocket."
  - FKey: "You sold Art before it fell 42%. ÜBERCAT: about $78 kept." (ÜBERCAT carries no drop percent; show only the dollar line for it.)

### 12. VSALL, "You vs everyone" (pink) [anchor: percentile; conditional]
- **Job.** The genre's rank beat. Feeling: pride or a shrug, with a real method.
- **Hero.** "Top N%" or "Ahead of N%".
- **Setup.** "Against 300 other wallets."
- **One sentence.** `sampleLine`.
- **Data.** Existing: `PercentileSlide.data`. Hidden in production until 100 real wallets remain (D-036); the three fixtures carry no bars.
- **Hands.** The percentile marker (a dot on a rule) becomes the persona's emblem dot.
- **Skip.** Hidden, below the minimum trades, or placeholder: skipped; never counted toward the 10.

### 13. PERSONA, "Who you were" (ultraviolet) [new screen; archetype moves here from the card]
- **Job.** Identity. The genre's emotional peak. Feeling: "that is me" and the urge to share.
- **Hero.** The archetype title in Anton, with the comet crossing the corner.
- **Setup.** "So, who were you this year?" (held for the cut: tap to turn the title in).
- **One sentence.** The `why` line from `pickArchetype`, built from real numbers.
- **Data.** Existing: `CardSlide.data.archetype`. Persona content moves earlier so the card can be the quiet closing poster.
- **Hands.** The Anton title scales down into the card title.
- **Skip.** Never skipped. The Quiet One is the honest fallback.
- **Copy.**
  - 5FZf: "THE ONE THAT GOT AWAY. Why: you sold mihao 5 days before a 12x."
  - 28K: "THE SNIPER. Why: you made 3.6x on TARD and sold it the same day you bought it."
  - FKey: "THE GRAVEDIGGER. Why: 3 of the 6 tokens we checked have stopped trading."

### 14. CARD, "Your card" (sun) [anchor: card and End]
- **Job.** The poster and the exit. Feeling: "I want this".
- **Hero.** The title on the trading card; the card turns in.
- **Setup.** "Here is your card."
- **One sentence.** The moment line (D-037).
- **Data.** Existing: `CardSlide.data` (chips, result, archetype). No change.
- **Hands.** To the End row: the card shrinks and the comet crosses.
- **Skip.** Never skipped. End row keeps Replay, Try another wallet, Method.

---

## 4. Per-archetype decks

**Two layers, so we do not fork the archetype code.**
1. **Persona** (the archetype title) still comes from `pickArchetype` in D-049 order, unchanged: got-away, sniper, escape-artist,
   gravedigger, grinder, token-tourist, quiet-one.
2. **Deck shape** (which screens appear) is a second, cheap selector over the same report fields. It never changes the persona.

**Deck-shape selector** (first match wins). All inputs exist today except where marked.

| Shape | Rule | Consistent with D-049 how |
|---|---|---|
| thin | `tradeCount < 10` | Matches the spec's thin wallet; no archetype rule needs it. |
| graveyard-heavy | the Gravedigger rule: dead ≥ 3 and dead ÷ checked ≥ 0.4 | The same thresholds as `GRAVEDIGGER_MIN_DEAD` and `GRAVEDIGGER_MIN_SHARE`, imported, not copied. |
| holder | few trades and most value still held: `pnlUnrealizedShare` ≥ 0.5 and no realized win. **NEEDS S1** (also a holdings list). | New. No fixture matches. |
| heavy trader | `tradeCount ≥ 200`, or the Grinder rule (≥ 20 trades per active day) | The Grinder rule exactly, plus a volume cut of our own. |
| memecoin degen | the default for the rest with spread: Token Tourist rule (≥ 10 tokens and ≥ 0.3 tokens per trade) or a median hold of 1 day or less (**NEEDS S1**) | The Tourist thresholds, imported. |

Fixture assignment: 5FZf is heavy (640 trades). 28K is degen (12 tokens in 35 trades, same-day flips) and also meets the
graveyard rule (5 of 12), but the Gravedigger rule is evaluated first for the shape, so 28K would be graveyard-heavy.
**Open question 3** asks whether graveyard-heavy should win over degen. Below, 28K is shown as degen to cover both without
pretending to be the graveyard variant; FKey (3 of 6) is the graveyard variant. FKey's 14 trades also keep it out of thin.

Extra screens used in the variants (all defined in the pool, section 5): BUSIEST, DOA, HELD, STILLSTANDING, THENNOW, LONGHOLD, FEES, ROUNDTRIP.

### Heavy trader (5FZf), 13 screens (14 when VSALL passes)
HOOK, QUIZ (Q1), RECEIPT, **BUSIEST** (replaces DAY1), RHYTHM, TOP5, TICKER, SOLYEAR, BESTWORST, GRAVE (compact: "2 of 25"), WHATIF, PERSONA, CARD.
- **Swaps:** DAY1 becomes BUSIEST. A heavy wallet's first trade is a footnote; its biggest day is a scene.
- **Shine:** WHATIF has 51 priced sales; the lead is the biggest miss. TICKER has 216 free tokens.
- **BUSIEST copy:** "November 1. 94 trades in one day, about $10.6K moved, mostly mihao."
- **Persona:** The One That Got Away.
- **Watch:** the report is cut short (window ends November 13) and only 60 of 161 tokens are priced. Every screen that ranks or sums
  must name the window and "of the tokens we priced".

### Memecoin degen (28K), 13 screens (14 with VSALL)
HOOK, QUIZ (Q2, top token), RECEIPT, DAY1, RHYTHM, TOP5, TICKER (failed attempts lead), SOLYEAR, BESTWORST, GRAVE, WHATIF, PERSONA, CARD.
- **Swaps:** QUIZ uses the top-token question, because the wallet's story is "which coin". TICKER leads with failed attempts (11).
- **Shine:** BESTWORST (3.6x and −$102, both same day) and GRAVE ("5 of 12, all gone the day you met them") are fast and loud.
- **Persona:** The Sniper.

### Holder (few trades) (no fixture), 13 screens
HOOK, QUIZ (Q1), RECEIPT, DAY1, RHYTHM, **HELD** (replaces TOP5), TICKER, SOLYEAR (the comparison half leads), BESTWORST (on paper), **STILLSTANDING** (GRAVE, survivors variant), **THENNOW** (replaces WHATIF), PERSONA, CARD.
- **Swaps:** TOP5 becomes "what you still hold, top five"; WHATIF (needs a sale) becomes THENNOW (price at entry vs now for what you kept).
- **Shine:** SOLYEAR is the holder's best screen, since "you vs plain SOL" is their whole story.
- **Persona:** The Quiet One today; open question 4 proposes "The Holder".
- **Template copy (slots, real numbers come from the wallet):** HELD "You are still holding {N} tokens. Number one: {token}."
  STILLSTANDING "All {M} still trading." THENNOW "You paid {entry}. It is {now} today." Nearest real figure in the fixtures: FKey's
  unrealized share is 9.6% (`pnlUnrealizedShare` 0.0956), too small to be a holder; shown only to prove the field exists.

### Graveyard-heavy (FKey), 14 screens (15 with VSALL)
HOOK, QUIZ (Q2), RECEIPT, DAY1, RHYTHM, TOP5 (top 3), TICKER, SOLYEAR, BESTWORST (loss only), GRAVE, **DOA**, WHATIF, PERSONA, CARD.
- **Swaps:** GRAVE earns a second screen, DOA ("Dead on arrival"). WHATIF appears because FKey has two dodged sales. TOP5 counts down 3 (6 tokens).
- **DOA copy:** "Your tokens lasted 1 day at most. The shortest lasted 0." Data: `graveyard.shortestLifeDays` 0, `longestLifeDays` 1 (exist).
- **Persona:** The Gravedigger.

### Thin or new (fewer than 10 trades) (no fixture), 10 to 13 screens
Floor of 10: HOOK, QUIZ (Q1 or tokens), RECEIPT, DAY1, RHYTHM, TOP3 (what exists), SOLYEAR (market half), HELD, PERSONA, CARD.
When data exists, up to three more are added: TICKER (fees and failed), BESTWORST (whichever half exists, else LONGHOLD), THENNOW.
- **Why 10 holds.** None of those ten needs a win, a loss, a sale or a dead token. They need only: a trade count, a first trade, the
  active days, the tokens touched, SOL's own year, and what the wallet holds. Every wallet with at least one trade has all of that.
  The first three rows of the floor exist today; DAY1, RHYTHM (day list), TOP3 (per-token counts), HELD and SOLYEAR's year line are
  NEEDS S1. **If S1 cannot confirm any of them, the floor drops below 10 and this claim is void** (open question 5).
- **Template copy, built from FKey's real figures as a stand-in for "small":** RECEIPT "$915 moved across 14 trades, 6 tokens, 3 days."
  SOLYEAR "SOL went from $118 to $72 while you traded." A true <10-trade wallet has no baked fixture; ask cube whether to bake one.
- **Persona:** The Quiet One, with an honest why line.
- **Zero trades:** not a deck. The existing empty state stays.

### Count summary

| Shape | Fixture | Screens now (VSALL hidden) | With VSALL | Floor if data is thin |
|---|---|---|---|---|
| Heavy trader | 5FZf | 13 | 14 | 10 |
| Memecoin degen | 28K | 13 | 14 | 10 |
| Holder | none | 13 | 14 | 10 |
| Graveyard-heavy | FKey | 14 | 15 | 10 |
| Thin or new | none | 10 to 13 | 11 to 14 | 10 |

---

## 5. Skip rules and the replacement pool

**Rules (a screen is never padded, never shows a made-up number).**
1. A screen runs only when every field it needs is present and complete. Missing rows are dropped, not zeroed.
2. When a slot's data is missing, the first screen in that slot's pool with its data present takes its place, in the pool's fixed order.
3. When no pool entry fits, the slot is skipped.
4. After assembly, if fewer than 10 screens remain, add screens from the **reserve** (below), in order, until there are 10. The reserve
   uses only beats every wallet with one trade has. If still short, the deck is shorter and says nothing about it.
5. After assembly, run the neighbor rule: if two neighbors share a field, the later one takes the next unused field in the palette
   order. Pool screens carry a preferred field (below) but never fight the rule.
6. Anything stored or shown that came from S1 carries its provenance in Method (endpoint, window, method).

**Pool per slot.**

| Slot | Replacement order | Data each needs |
|---|---|---|
| QUIZ | Q2, Q3, then FEES | Q2: 2+ tokens. Q3: monthly counts (NEEDS S1). |
| DAY1 | BUSIEST, then LONGHOLD | BUSIEST: `busiest.*`. LONGHOLD: longest hold in days (NEEDS S1). |
| RHYTHM | BUSIEST (if not already used), FEES | `busiest.*`. |
| TOP5 | TOP3, HELD, FEES | Per-token counts (NEEDS S1); holdings (NEEDS S1). |
| TICKER | FEES, HELD | `fees.*`, airdrops. |
| SOLYEAR | none (market half is universal; if S1 cannot keep the line, fall back to the existing `SolCard`) | SOL's year (NEEDS S1) or `solStory`. |
| BESTWORST | LONGHOLD, ROUNDTRIP | `win`/`loss`; hold days; a bought-and-sold token. |
| GRAVE | STILLSTANDING (survivors), ROUNDTRIP | `graveyard` section with `allAlive`. |
| WHATIF | THENNOW, DOA | a priced counterfactual; entry price vs now (NEEDS S1). |
| VSALL | none | Gate D-036. Not counted. |

**Pool screens** (all use existing data unless marked):
- **BUSIEST** (night): the busiest day in full: date, trades, dollars, top token. Hero "94 trades". Existing.
- **FEES** (ultraviolet): fees and failed attempts as one screen: "{N} failed attempts, ${fees} in fees." Existing.
- **HELD** (coral): what the wallet holds now, top 5 as a countdown. NEEDS S1 (note: the balance snapshot is truncated, 50 of 79, so say "top five we could see").
- **LONGHOLD** (F6): the longest hold. NEEDS S1.
- **ROUNDTRIP** (sun): one token bought and sold, in and out, with both dates. NEEDS S1 (per-token entry and exit).
- **THENNOW** (F6): price paid vs price today, one token. NEEDS S1; the "now" price comes from CoinGecko current price, dead tokens read $0 with the death date.
- **DOA** (night): shortest and longest life of the dead tokens. Existing (`graveyard.shortestLifeDays`, `longestLifeDays`).
- **STILLSTANDING** (night): "All N still trading", the survivors variant of GRAVE. Existing (`allAlive`).

**Reserve order** for the floor of 10: DAY1, RHYTHM, SOLYEAR, HELD, FEES, BUSIEST, LONGHOLD.

---

## 6. Pacing

Staging is the fixed 3.4 s of the three beats (direction section 6); the rest is the reader's reading time. Nothing advances on
its own (D-040); estimates assume a normal reader.

| Screen | Seconds | Note |
|---|---|---|
| HOOK | 8 | Hook must land inside 4 s; the comet is the loud beat. |
| QUIZ | 12 | **Breaks the rhythm on purpose:** the only screen where a tap selects rather than advances. |
| RECEIPT | 12 | Rows print at 120 ms; the longest read in the hook. |
| DAY1 | 8 | Short and soft. |
| RHYTHM | 10 | |
| TOP5 | 14 | **Breaks the rhythm on purpose:** auto-stepped countdown inside one screen (5 steps at ~900 ms). A tap jumps to the settled #1. |
| TICKER | 9 | The one fast screen; it is a breath before the SOL context. |
| SOLYEAR | 11 | |
| BESTWORST | 16 | Two reveals in one screen; the longest, by design: it is the first peak. |
| GRAVE | 12 | Tombstones at 250 ms apart. |
| WHATIF | 12 | |
| VSALL | 9 | When shown. |
| PERSONA | 10 | **Breaks the rhythm on purpose:** one beat of silence before the title turns in. |
| CARD | 10 | Then End, at the reader's pace. |

- **Heavy, degen, holder (13):** about 2:25 (145 s). With VSALL, about 2:35.
- **Graveyard-heavy (14):** about 2:40 (160 s; DOA adds 10 s and the shorter TOP3 saves 3 s).
- **Thin floor (10):** about 1:35. This is under the genre's 2 to 3 minutes. We accept that: a thin wallet has less to say, and padding
  is banned. The short deck is honest, and the staging stays at full strength.
- **Rhythm design.** Pairs of "quiet" and "loud" screens alternate: RECEIPT (quiet) then DAY1 (quiet) then RHYTHM; the quiz and the
  countdown are the two interactive moments, spaced 4 screens apart; TICKER sits between the countdown and the market screen as a
  breath; the peak (9, 10, 11) is three loud screens in a row, with no interaction, so the reader can ride them.
- **Holding.** Hold-to-pause works on every screen, and during the TOP5 countdown it pauses the stepping.
- **Reduced motion.** Every screen mounts settled. QUIZ stays interactive (it is input, not motion). TOP5 shows all five rows at once.

---

## 7. NEW data, in plain words (for S1 to confirm or cut)

| # | What | Why | Cheap? |
|---|---|---|---|
| N1 | First trade: date and token | DAY1 | We hold every trade; one lookup. |
| N2 | List of active days and trades per day; longest quiet stretch | RHYTHM dots | Already in the trade list. |
| N3 | Trades per month | Q3 quiz | Already in the trade list. |
| N4 | Per-token trade count (and volume where priced), ranked | TOP5, Q2 decoys | Already in the trade list; volume only for priced tokens. |
| N5 | SOL's daily price line for the year (start, high, low, now) | SOLYEAR | Already fetched (one `market_chart/range` call); the report drops all but two points. |
| N6 | Holdings now: top tokens and current value | HELD, holder shape | Truncated snapshot (50 of 79); say so. |
| N7 | Longest hold in days, entry and exit per token | LONGHOLD, ROUNDTRIP | Derived from the trade list. |
| N8 | Entry price vs current price for one token | THENNOW | One current-price call per token (cost model entry needed). |
| N9 | Median hold in days | degen shape | Derived. |
| N10 | What airdrop `valueUsd` 0 means: priced at zero, or unpriced | TICKER | A flag on the existing field. |

---

## 8. Honesty checks

- Quiz chips: the answer is real; the wrong options are round-number buckets or the wallet's own tokens. No crowd statistics.
- Every number in a copy line above is a fixture field, named in the line's screen. Slots in braces are filled at runtime from the same fields.
- The candle flood stays decoration. SOLYEAR draws a real CoinGecko line and labels it as SOL's price, not the wallet's chart.
- The percentile stays hidden (D-036); no screen mentions it when hidden.
- "UTC" is written wherever an hour is shown.
- No "Spotify" anywhere. The deck is described as "the genre".

---

## 9. Open questions for cube

1. **Persona on its own screen.** This arc moves the archetype from the card into a full-screen PERSONA before the card. OK?
2. **Card and End fields.** Lime is gone (D-052). Proposal: card on sun, End on night to bookend the landing. Or ultraviolet for the card?
3. **Graveyard-heavy vs degen.** A wallet like 28K meets both (5 of 12 dead, and same-day flips). Which deck shape wins? Proposal: graveyard-heavy first.
4. **A holder archetype.** Add "The Holder" to D-049 (unrealized share ≥ 0.5, few sells) so holders do not fall to The Quiet One?
5. **Thin floor.** Is a 10-screen, 1:35 deck for a <10-trade wallet acceptable, and should we bake one such wallet as a fixture?
6. **Quiz tone.** "Not quite. It was 640." Kind enough, or should the quiz have an opt-in sharper voice (the genre's "savage" mode)?

---

## 10. Outside my scope, noticed

- `lib/design/fields.ts` still lists mint and lime in `FieldName`, `SLIDE_FIELD` (what-if is mint, card is lime), `END_FIELD` and `GLOWS`; `SLIDE_ORDER` has 7 keys. Wave C must extend `SlideFieldKey` (HOOK, QUIZ, DAY1, …) and add F6.
- `undefined-4000.png` sits untracked in the repo root (stray screenshot output).
- 5FZf is a truncated and partially priced report; any screen that sums or ranks on it needs the window and "of the tokens we priced" in its sentence.
- 28K has two different tokens both named TARD (two mints); any list, chip or quiz must disambiguate.
- 5FZf's counterfactual list repeats one token many times (for example mihao has eight sales); WHATIF should group by token before it picks a lead.
- All three fixtures show the same SOL price ($72.41): the "now" end is the bake time, not the period's last day.
