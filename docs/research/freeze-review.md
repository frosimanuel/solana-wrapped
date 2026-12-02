# Freeze review (lane 9, 2026-12-02)

One adversarial pass as both judges of `judge-review.md`. Advice only; no code touched.

**What was reviewed.** Production (`https://solana-wrapped-rosy.vercel.app`), serving `7d2fc15`. `git diff --stat 7d2fc15 HEAD -- app
components lib fixtures data public` is empty at `577cbd5`, so committed code equals production code. Code line
numbers below are at `7d2fc15`. README, `submission.md` and `demo-video.md` line numbers are the working tree on Dec 2.
HEAD moved to `688271e` (lane 21) while this was written; it is not live and was not reviewed, nor was uncommitted work of other lanes. Only the three baked wallets were opened (no live job, no credits).

**Labels.** [fact] = I read the file, ran the command or saw it on production. [opinion] = my reading of a judge.

## Verdict

| Card | Dec 2 before | Now | What holds it down |
|---|---|---|---|
| CoinGecko API team judge | 24/50 | **30/50** | Percentile built on cluster wallets, Method drawer credits only Helius on slides 1, 2 and 7, stale README, no video |
| Consumer-track judge | 22/50 | **27/50** | Phone slides cut off, hook on slide 5 of 7, "Top 18%" that means nothing, no video |

Not ready to record. Must-fix 1 to 3 are honesty or breakage and come before any screenshot.

Honesty script [fact]: `bash scripts/check-prod-honesty.sh`, pwd `/Users/cube/casa/solana-wrapped`, branch `main`, HEAD `577cbd5`:
14 PASS, `failed checks: 0`, **exit 0**. It checks that a percentile is real, not that its sample is any good. Must-fix 1 passes it.

## Scorecards

Scores are [opinion]; the evidence column is [fact].

### CoinGecko API team judge

| Row | Was | Now | Evidence |
|---|---|---|---|
| Usefulness | 5 | 7 | A real missed sale on the lead wallet: sold mihao, then 12.2x, $9,672 left behind. Cross-checked against CoinGecko OHLCV by the scout (`wallet-scout.md:159`). |
| CoinGecko data at work | 7 | 8 | 133 CoinGecko calls on one wallet, 51 Helius. Every price and death date is CoinGecko. But the Method drawer on slide 1 lists only HELIUS (must-fix 8). |
| Execution | 5 | 6 | Baked decks ready in about 0.45 to 1.2 s, console clean, security headers present, reports byte-identical to fixtures. README is stale (must-fix 4); slides cannot scroll on a phone (must-fix 2). |
| Solana integration | 4 | 4 | Paste works; connect is read-only. Phantom still not recorded as tested on a device. |
| Design and 3-minute demo | 3 | 5 | Coherent deck and share image. No video; its plan describes the old app. |

### Consumer-track judge

| Row | Was | Now | Evidence |
|---|---|---|---|
| Usefulness | 5 | 7 | The example opens a real wallet with a real regret. |
| CoinGecko data at work | 5 | 5 | Attribution on landing and every slide. Nothing more is visible without opening Method. |
| Execution | 5 | 6 | Fast, no errors. On 375x812, 28K slide 4 is 1150 px of content in a 691 px box that does not move. |
| Solana integration | 4 | 4 | "No wallet found / Get Phantom" sits above the example link (must-fix 6). |
| Design and 3-minute demo | 3 | 5 | Slides 3 and 5 are worth a screenshot. Card slide hero is a generic line (must-fix 7). |

With must-fix 1 to 8 live, README screenshots and a video, I would expect about 37 and 36 [opinion].

## Must fix, ranked

### 1. The percentile ranks people against bot clusters (DATA)
- **Judge sees.** FKey ($915 traded, 14 trades): "Top 18%", "Comfortably ahead of the crowd", above bars "Ahead of under 1%" and "Ahead of 3%".
- **Facts.** In the local sampler log (`data/cache/sampler/wallets-300.jsonl`, gitignored, 300 kept), about 220 wallets fall in three tight bands:

  | Band | Wallets | Trades | Volume | Dead tokens |
  |---|---|---|---|---|
  | A | about 107 | 89 to 130 | $2 to $9.70 | 0% |
  | B | 71 | 1,248 to 1,359 | $214 to $579 | about 52% |
  | C | 42 | 1,966 to 2,105 | $183 to $807 | about 52% |

  241 of 300 average under $1 per trade (240 under $0.50, 118 under $0.10). The committed file alone shows it: 151 wallets
  made 1,100 trades or more and 226 traded $370 or less in total, so at least 77 did both. Anyone can run this on
  `data/percentile-sample.json`. `sampler-measurements.md:121-122` flagged a possible "one cohort of related wallets, which B1 to B3 do not catch" and
  asked for a dedupe before the real run. I found no record of it being done.
- **Effect** (volume rank, keeping only the 59 wallets averaging $1 or more per trade; their median volume is $13,083):

  | Wallet | On production | 59 wallets |
  |---|---|---|
  | mihao | Top 3% | Top 14% |
  | FKey | Top 18% | Top 92% |
  | 28K | Top 16% | Top 83% |

- **Costs.** This is the one number a hostile judge can disprove from our own repo. "Obvious bots are removed; some remain." (`lib/report/percentile/sampler/artifact.ts:48`) is not true of a sample that is about 73% clusters. "Fabricated results" is the disqualifying rule; this is not fabricated, but it reads badly.
- **Smallest fix.** Add a minimum dollars-per-trade rule and a cluster cap next to the filters in `lib/report/percentile/sampler/run.ts:73` and `:167`, rebuild offline (`scripts/sample-wallets.ts --offline`), re-rank with `lib/report/percentile/refresh-fixture.ts`, `pnpm demo:rerender`. Publish the rule and how many it removed. Below 100 wallets (`MIN_SAMPLE_SIZE`) the slide hides itself: dropping the three bands leaves about 80, so **expect it to hide** until more wallets are sampled (credits and the AWS go). Zero-cost stopgap: hide it now. Choose the rule before looking at the ranks.
- Also copy: the punchline for a volume rank must not contradict bars at 1% and 3% (`lib/content/templates.generated.ts:337,345`, source `docs/content/punchlines.md`).

### 2. On a phone, slides are cut off and cannot scroll (LAYOUT)
- **Judge sees.** At 375x812: 28K slide 4 content 1150 px in 691 px (2 of 5 tombstones and the punchline unreachable); mihao slide 2 884/691, slide 7 812/691, slide 4 768/691; FKey slide 4 839/691. Desktop 1280x800: mihao slide 2 829/679.
- **Facts.** `components/slides/StoryShell.tsx:196` has `pointer-events-none` on the `overflow-y-auto` body. Touch, wheel, PageDown and ArrowDown all left `scrollTop` at 0. Control: forcing `pointer-events: auto` made touch scroll 301 px and wheel 459 px.
- **Costs.** The unreachable text on mihao slide 2 is the honesty text: "We priced the top 60 tokens" and "This report covers Jan 1 to November 13 only". A disclosure nobody can reach does not count as one.
- **Smallest fix.** The style lane has one uncommitted in this file (removes `pointer-events-none`, adds `onBodyTap`). I did not review it. Re-test scroll and tap-to-advance after deploy. Move the truncation line above the fold on slide 2.

### 3. Two sentences on screen are false (COPY)
- `lib/slides/copy.ts:65`, Method on slide 6: "measured each one the same way as yours. The full list and method are in the open-source repo." Your numbers come from the Helius list; the sample comes from CoinGecko wallet trades (`percentile-method.md:59` says so, and so does the caveat in the same drawer). The repo holds sorted numbers and a hash, no list. **Say:** "We counted their trades with CoinGecko's wallet trades, which miss some bonding-curve swaps that yours include. The sorted numbers and the method are in the open-source repo."
- `lib/slides/copy.ts:18`, slide 1: "priced every token". The lead wallet priced 60 of 161 (`pricingBudgetHit`). **Say:** "We read your public Solana trades and priced them with CoinGecko. Tap to see how it went."
- **Costs.** Both are checkable against the app's own drawer in one tap.

### 4. Documents a judge reads contradict the product (COPY, docs)
See the claims audit. Worst three:
- `docs/plans/submission.md:93`: "11 ranked requests, each with a payload sketch and the call count it would save". Sketches exist only on requests 1, 2, 3 and 7; a measured saving only on 1 (34 of 49 calls, 69.4%) (`why-both.md:100-123`). The CoinGecko judge will open this file. **Say:** "11 ranked requests; four have payload sketches and the top one has a measured saving (34 of 49 calls)."
- `README.md:7-8,25,136-143`: says the percentile is a hidden 20-value placeholder. Production shows a 300-wallet rank. Rewrite after must-fix 1 settles it.
- `docs/plans/demo-video.md`: scripts the wrong lead wallet, old numbers and a dark app. Rewrite for mihao (D-033) before recording.

### 5. The lead wallet's card claims a period the report does not cover (DATA LABEL, COPY)
- **Judge sees.** Slides 1 to 6 say "January 1 to November 13". The card and share image say "2026 so far" and "Your 2026 result". What-if quotes a Nov 15 peak beside a window that ends Nov 13.
- **Where.** `lib/slides/view-model.ts:635` (period), override only at `:713`, card at `:901-907`; `lib/card/model.ts:88-91,313`; what-if window line `lib/slides/view-model.ts:303-307`.
- **Costs.** The card is the part that leaves the app, and it is the only place where the cut-off is missing.
- **Smallest fix.** Use the truncated period in both card paths. What-if window line: "Sales from January 1 to November 13. Prices up to 30 days after each sale."

### 6. The landing hides its best line and its example (LAYOUT, COPY)
- **Judge sees.** "Your Solana year.", "Paste any wallet and see its 2026, including the tokens that died on it." (`components/landing/Landing.tsx:32`), a form, "No wallet found / Get Phantom" (`components/wallet/ConnectButton.tsx:77-79`), then a small "See an example wallet" (`components/slides/LandingForm.tsx:64`). No number, no preview, no word about sales that climbed later, though `app/layout.tsx:11` already promises "the sells you regret".
- **Costs.** A judge with no wallet at hand meets a dead end before the one link that works for everyone.
- **Smallest fix.** Example link directly under the input as a real button, above connect; line under the h1: "The sale you made too early, the tokens that died, and what it all came to." The `app/layout.tsx:11` description ends with "how you rank": drop that if the percentile hides.

### 7. The deck's climax is not the story it tells (COPY, SELECTION)
- **Judge sees.** Card slide hero: "Your best trade made $5.7K. Go ahead and screenshot it.", already shown on slide 3. The share *image* leads with the missed sale, while the slide says the image has the same numbers as the slides.
- **Where.** `bestMoment` (`lib/content/select.ts:323`) allows only warm win ids; used at `lib/slides/view-model.ts:888`; template `templates.generated.ts:153`. The image's lead order is in `lib/card/model.ts` `pickLead`.
- **Smallest fix.** Card slide hero uses the same lead order as the image.
- **Related.** Slide 3 says mihao was a 14x win sold Nov 11; slide 5 says "You sold mihao 5 days before it went 12x" (sold Nov 10). Both true: it sold in several parts. Unlabelled, a judge reads a contradiction. **Say** (`view-model.ts:407-412`): "The part you sold on November 10 was 5 days before a 12x."

### 8. Method on slides 1, 2 and 7 credits only Helius (DATA LABEL)
- **Judge sees.** Slide 1 drawer lists one source, HELIUS (seen live). By code, 2 and 7 share `baseEntries` (`lib/slides/view-model.ts:701,708,729,899`).
- **Costs.** The CoinGecko judge opens the first drawer and finds a competitor's name alone, on a slide that says tokens were priced.
- **Smallest fix.** Append the CoinGecko OHLCV entry already in `DEFAULT_ENTRIES` (`view-model.ts:288`) to slides that show dollar amounts.

### 9. "Held SOL, from each buy day" is not what is computed (COPY)
- **Facts.** `lib/report/stages/sol-hold.ts` matches each buy to its **sale day**, not to today. FKey shows +$0.28 and "Holding SOL and taking a walk would have earned $237.66 more" (`templates.generated.ts:137`) in a window where SOL fell from $118.38 to $72.41; holding to today would have lost.
- **Costs.** A judge who knows the SOL price calls the number wrong.
- **Smallest fix.** `view-model.ts:360`: "Held SOL, each buy until its sale". Same wording at `copy.ts:56`. Template: "Keeping that SOL until each sale would have left you $237.66 better off."

### 10. Grammar on the lead wallet (COPY)
`lib/slides/view-model.ts:765` renders "1 of them were gone the same day you bought in." **Say:** "1 of them was gone the same day you bought in." Costs points because it is on the example everyone opens.

## Claims audit

### README (lines that are no longer true) [fact]

| Line | Claim | Reality |
|---|---|---|
| 7-8, 25, 138-143 | Percentile is a placeholder, hidden, real sample planned | A 300-wallet rank is live (must-fix 1) |
| 28-29 | `docs/media/screens/` has two layout sheets | Over 60 files (lanes are still adding) |
| 57, 79 | Two baked wallets | Three; mihao, the lead, is not in the URL list (60-61) |
| 64-66 | "both wallets traded only in October" | 28K's busiest day is Dec 1 |
| 70-71 | `?demo=1` still exists, removal planned | Does not show the synthetic deck on production (honesty script passes) |
| 101-102 | 17 and 31 calls | 17, 32 and 133 |
| 113 | Missed/dodged shows on neither baked wallet | mihao shows a missed sale |
| 122 | Phantom test planned Dec 5 | Still open; not checked by me |
| 136-138 | Source lines planned Dec 11 | Past its wording; restate from production |
| 166 | Secret scan planned Dec 14 | `secret-scan-final.md` exists |
| 197 | Video planned | Still true |

Checked and correct: endpoints table (89-94), 12-lookup cap (`pipeline.ts:41`), missed rule of 1.2x and $50
(`lib/report/pricing/counterfactual.ts:185`), Helius Free marked not confirmed (honest). `first-run.md` (lane 20) covers the setup run-through.

### Landing [fact]
h1 and subhead are true. The example opens a real baked wallet. Attribution and logo link are present. `app/layout.tsx:11`
"how you rank against other wallets" is true only in the sense of must-fix 1.

### `submission.md` [fact]

| Line | Claim | Reality |
|---|---|---|
| 41 | Four screenshot file names | Those files do not exist |
| 58, 60, 152, 176 | One-liner C (rank) and the placeholder note | Do not use C until must-fix 1 is resolved |
| 89 | "almost every number in it is a CoinGecko API call" | Trade counts, active days and fees come from Helius. Say "every price and death date" |
| 91, 116 | 17 to 31 calls on two wallets | 17, 32 and 133 on three |
| 93 | 11 requests, each with a sketch and saved calls | False, must-fix 4 (109 only says "11 requests", but "that would remove the second provider" is an opinion and should read as one) |
| 93 | Coverage diff script "planned (by Dec 12)" | `scripts/compare-coverage.ts` exists |
| 125 | Demo button opens 28K | Opens mihao |
| 150-152 | Checks against the placeholder and missing counterfactual | Counterfactual exists now; rewrite the boxes |
| 157 | Phantom tested by Dec 5, else cut | Still open |
| 159 | +$303 | +$268 after D-021 |
| 173 | Permission for 28K as demo wallet | Same question now applies to mihao |

### `demo-video.md` [fact]
Stale at 7 (`docs/demo/` does not exist), 35 to 67 (28K lead, +$303.05, -$145.71, FKey -$12.33), 72 ("No real counterfactual
exists"), 75 and 78 (placeholder percentile), 124-135 (31 calls), 167 (fallback row for a 12-slide deck; the deck has 7), 178 and 216 (dark-first; the app is light
paper with two inverted slides).

## First 30 seconds: does a consumer judge want to try their own wallet?

**Not yet** [opinion]. Facts are what is on screen:

- 0 to 5 s, landing. No number and no example of what you get. The best promise is in the meta description.
- 5 to 12 s, mihao slide 1: "640 trades, 133 tokens, 2 of the top 25 didn't make it." Three counts, two denominators; nothing at stake.
- 12 to 18 s, slide 2: totals, cut off on a phone.
- 18 to 24 s, slide 3: best trade $5.7K. Good, the first slide worth a screenshot.
- 24 to 30 s, slide 4: graveyard, 2 of 25. Thin on this wallet (28K has 5 of 12 and is the better graveyard).
- After 30 s, slide 5: "$9.7K left behind, sold 5 days before it went 12x." **This makes someone paste their wallet, and the judge may already be gone.**

What works: it loads instantly, it is a real wallet, the tone is right, slides 3 and 5 land.
Smallest change: put the missed sale in slide 1's hero when there is one ("You sold mihao 5 days before a 12x. Tap to see what it cost."); it already has priority in the share image.

## Before recording

| Before README screenshots | Before the video |
|---|---|
| Must-fix 1 to 3, 5, 7 to 10 live and re-baked or re-rendered; 6 for the landing shot | All of those, plus `demo-video.md` rewritten for mihao, plus `submission.md` claims that are read aloud |
| README text (must-fix 4) in the same commit as the screenshots | Second wallet shot: 28K graveyard slide |

## Nice to have

- Slide 1 hero for wallets with no missed sale: say 2 of 133 or 2 of 25, not both.
- FKey: slide 3 shows only a loss ("Your worst trade cost just $59. That is a very polite worst.") in a -$237 year; graveyard punchline is empty.
- Intro and card punchlines are empty on all three wallets.
- 28K slide 5: "No 'if only I had waited' moments" directly under "Avoided $339" is confusing.
- Desktop: half the width is empty on landing and deck (style lane).
- A second landing example that opens 28K for the graveyard.
- `prod-honesty.md` and the status block of `judge-review.md:3` are stale. Add a sample-quality check to the honesty script.

## Already good enough (leave alone)

Death dates and their definition; CoinGecko attribution on landing and every slide; a Method drawer on every slide; truncation stated on slides 1 to 6;
baked load time; empty console; security headers; production reports identical to fixtures; the share image's lead order; the counterfactual
on the lead wallet; the Helius Free wording; the honesty script for what it covers.

## Not checked

- Share image and share page on production (creating a share writes state).
- Phantom on a real device, and any real phone: touch was Chrome emulation.
- Helius Free tier. A live (non-baked) wallet, because it spends credits.
- Uncommitted work in the tree, including the scroll fix.
- Bands were read from a gitignored local log. Exact band edges are mine, so counts can move by one. The `percentile-sample.json` check needs only the repo.
- Judge reactions and scores are opinion.
