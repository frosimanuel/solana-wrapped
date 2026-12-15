# Slide copy, landing, loading and errors

Status: draft v2, 2026-12-02, seven slides (D-023). Companion to `punchlines.md` (placeholders and number formats are defined there).
Every slide, the landing page and the share card carry a small footer line: **Powered by CoinGecko API** (D-015; on slides and cards the prefix "Powered by" plus the logo lockup in one link, as text only where no logo fits). Leave room for it
(one line, small type, bottom of the slide, above the safe area on mobile). Period label `{period}` is "2026" once the
year is over and "2026 so far" until Dec 31. The drawer is the "How we computed this" panel one tap away; each drawer is
two sentences and names its sources in words. Prices always come from CoinGecko's daily history; the transaction list comes from
the Solana chain (read through Helius when a key is set, through CoinGecko wallet trades in fallback mode, see the
fallback banner below).

Number formats: money `$842`, `$1.2K`, `$3.4M`; counts `37 tokens`, `1,284 trades`; durations `1 day`, `4 days`;
multiples `3.4x`; dates `March 14`; percent `62%`; addresses `Ab3d...x9Qz` (first 4, last 4).

## Slides, in order

Seven slides (D-023), in the order of `docs/design/screens.md` section 1. Strings below are the ones in
`lib/slides/copy.ts` (`SLIDE_COPY`); that file is what ships and the label table at the end of this section is
checked against it. A slide without data is skipped, never filled with a placeholder.

### 1. intro
- Headline: Your year on Solana (`INTRO_TITLE` in `lib/slides/copy.ts`; the landing page and metadata keep "Your Solana year, wrapped")
- Sub-line: We read your public Solana trades and priced them with CoinGecko. Tap to see how it went.
- Hook (the teaser when a later screen pays it off; `INTRO_HOOKS`, D-058: a ticker, never a number), then its closing line on its own
  line. The closing line promises a later screen, never the next tap (R1-05: the payoff comes after the quiz, so "Tap to see..." read like a bug):
  - Missed sale: "One token this year ran after you sold: {TOKEN}" / "We'll get to what it cost." (`INTRO_CTA`); hero tag "the one you let go too early". Never "toughest" or "stings" (R2-03: "toughest" belongs to the trades screen, and the sold token can be the best trade too)
  - Best trade: "One trade this year went right: {TOKEN}" / "We'll get to how well it paid."
  - Dodged fall: "One sale this year came just in time: {TOKEN}" / "We'll get to what it saved."
- Cut report (transaction cap, R4b): never "year". Label "Your stretch", setup "Part of your 2026" (a cut can land in any month), hooks and teasers say
  "in this stretch" (`INTRO_CUT`); the tag line names the window ("January 1 to January 21").
- Fields: short address (`Ab3d...x9Qz`), period label (`{period}`), one teaser line with the graveyard count ("14 trades, 6 tokens, and 3 of them didn't make it."; "all still trading" when none died; no dead clause when the count is 0 on a small wallet)
- Source line: Trades from Solana, read through Helius. Prices and token history from CoinGecko.
- Drawer: Your trades come from Solana, which is public for everyone. Prices come from CoinGecko's daily history, so every dollar figure is an estimate.
- Empty state: No trades found for this wallet in {period}. Try another wallet, or come back after your first trade.

### 2. totals
- Headline: Your year in numbers
- Sub-line: Trades, tokens and dollars moved. The big picture before the stories.
- Fields: trades `1,284 trades` with "on {activeDays} days" under it (when active days are 10 or fewer the hero is "Your year happened in {activeDays} days"); tokens `37 tokens`; volume `$1.2K traded`; most-traded token `{topToken}`; busiest day line `Busiest day: March 14, 63 trades` (only from 3 trades in a day). Optional lines: free tokens worth $10 or more, and 10 or more failed transactions that still paid a fee. Tips never render (D-018). Punchline from the `totals` pool.
- Source line: Trades from Solana. Dollar amounts use CoinGecko daily prices on the day you traded.
- Drawer: A trade is one swap of one token for another, counted once even if it went through several steps. Dollar amounts use CoinGecko's daily price for each token on the day you traded.
- Empty state: No trades in {period}. (Zero-activity deck, D-014: intro, this empty state and the card, 3 slides.)

### 3. trades
- Headline: Your best and toughest trades
- Sub-line: The high and the low, each priced on its own day.
- Fields: best trade: token `{token}`, bought `March 2`, sold `March 14`, held `12 days` (0 reads "same day"), profit `$1.4K`, multiple `3.4x`; toughest trade: token, dates, loss `$620`, smaller than the win. A half that does not exist does not render. Tokens still held show "still holding", never profit taken. A dead token carries "now in the graveyard". Punchlines from the `biggest-win` and `biggest-loss` pools.
- Source line: Profit on what you sold, at the average price you paid. CoinGecko daily prices.
- Drawer: Profit is what you got when you sold, minus the average price you paid for that token, with both in dollars on the days you traded. Tokens you still hold show as still holding, never as profit taken. Prices come from CoinGecko's daily history.
- Empty state: No sold trades we could price yet. (The slide is skipped instead.)

### 4. graveyard
- Headline: The token graveyard
- Sub-line: Tokens you traded that have stopped trading, with the day each one died.
- Fields: hero `3 of 6` tokens touched (`12 of 25` plus "most traded tokens have stopped trading" for large wallets); per tombstone: token `{token}`, first traded `Jan 12`, last active `Aug 3`; up to 5 tombstones, "and N more" for the rest; same-day deaths read "gone the same day you bought in". One sentence on screen (hero plus its note); the same-day line and the cross-references ("AI cost you $59. It stopped trading that same day.") live in the Method text (`provenance.notes`). Punchline from the `graveyard` pool.
- Source line: Dead means no day with $100 of trading since that date. CoinGecko daily volume.
- Drawer: A token counts as dead when its trading volume stays under $100 a day from some day on, and 30 quiet days follow. Its death date is the last day above that line. Volume comes from CoinGecko's daily history, and we only check tokens your wallet traded, up to your 25 most traded.
- Empty state: No dead tokens. Everything you touched is still trading.

### 5. what-if
- Headline: What if?
- Sub-line: Tokens you sold and what they did next, and how you did against plain SOL.
- Fields: sell-then-climb card: token `{token}`, sold on `March 14`, peak on `March 18`, days between `4 days`, rise after the sale `3.4x`; up to 3 cards. SOL card: `$303 ahead of SOL` or `behind`, with the line "SOL/USD daily prices from CoinGecko" under it (D-018). Tokens CoinGecko cannot price show "No price history for this one" and stay out of the numbers. Punchlines from the `counterfactual` pool and `pnl-beat-sol` / `pnl-lost-to-sol`.
- Source line: Daily closing prices for the 30 days after you sold. CoinGecko daily prices. (Variants follow what the slide shows: highest close for a climb, lowest close for a dodge, then the SOL line.)
- Drawer: For each token you sold, we look at its daily closing prices in the next 30 days. A climb shows what you missed, a fall shows what you dodged. We also compare each buy paid in SOL with holding that SOL until its sale, using SOL's daily price from CoinGecko.
- Empty state: Not enough priced trades for a what-if. (The slide is skipped instead.)

### 6. percentile
- Headline: How you compare
- Sub-line: Your rank among active wallets we sampled, with the method shown.
- Fields: headline rank `Top 12%` with `{metricLabel}` (below Top 25% the hero reads "More than 35 of every 100"); four bars: number of trades, trading volume, profit, tokens tried; sample `1,000 wallets`; collected `Dec 8, 2026`. Profit bar carries the note "trades visible to CoinGecko". Punchline from the `percentile` pool. Skipped when the sample is a placeholder or the wallet has under 5 swaps.
- Source line: {N} wallets sampled on {date} from Solana trading pools, measured like yours.
- Drawer: We sampled active wallets from popular Solana trading pools on the date shown. We counted their trades with CoinGecko's wallet trades, which miss some bonding-curve swaps that yours include. The sorted numbers and the method are in the open-source repo. Profit only counts trades we could price.
- Empty state: We could not rank this wallet yet: too few trades to compare fairly.

### 7. card
- Headline: Your card
- Sub-line: Your year in one line, ready to post.
- Method drawer note: Only a short address shows on the image.
- Fields: closing punchline from the `closing` pool and the best moment (`punchlines.md` Rules 2 and 3); at most three chips; short address `Ab3d...x9Qz`; period `{period}`; "Powered by" + CoinGecko API logo inside the image; a moment picker listing the punchlines of slides 3 to 6; actions Share on X, copy link, download image, "See another wallet". No mint button (D-026).
- Source line: The same numbers as the slides. Powered by CoinGecko API.
- Drawer: A summary of the slides before it, with the same sources: your trades from Solana and prices from CoinGecko's daily history. Your report is kept 7 days and a share link 90 days. No wallet connection is stored. These are estimates for fun, not financial or tax advice.
- Empty state: A quiet year is a clean slate. See you in the next one.

### Slide labels (generated from `lib/slides/copy.ts` and `lib/slides/view-model.ts`)

The `label` is the short name used for the progress dots (`aria-label="Slide 4 of 7: Graveyard"`) and the slide title
in the live region. The code is the source for this table; `tests/lib/slides/copy-doc.test.ts` fails when a label or id here
drifts from `SLIDE_COPY`. Attribution ("Powered by CoinGecko API" with the logo, D-015) comes from the `StoryShell` footer,
so it is present on every slide, and the zero-activity deck of 3 slides carries it too.

| # | Slide id | Label | Data shown | Attribution |
|---|----------|-------|------------|-------------|
| 1 | `intro` | Your year | short address, period, teaser (trades, tokens, dead count) | yes |
| 2 | `quiz` | Quick guess | one question about the wallet, three or four choices from its own tokens, the answer | yes |
| 3 | `totals` | In numbers | trades, active days, tokens, volume, top token, busiest day, optional free-token and failed-transaction lines | yes |
| 4 | `day1` | Day one | date and token of the first swap in the window | yes |
| 5 | `busiest` | Busiest day | date and peak hour on one line ("NOV 1 · PEAK AROUND 5 AM UTC"), swaps that day as the hero, one sentence with only the dollars ("About $10,629 moved that day."; none when unpriced). R2-14 | yes |
| 6 | `rhythm` | Your rhythm | active days, longest streak, longest break, swaps by month | yes |
| 7 | `top5` | Top five | up to five tokens by swaps, volume where priced. When No. 1 holds more than 80% of all trades: setup "One token, almost every trade.", tag "Most traded", No. 1 only and one line "775 of your 791 trades were GRAND." (R2-08) | yes |
| 8 | `held` | Still holding | top holdings now, total, count, snapshot note | yes |
| 9 | `ticker` | Quick facts | two or more short facts from trades and token data | yes |
| 10 | `fees` | Fees | fees paid, failed transactions | yes |
| 11 | `narr` | Your story | Phase 5: a few lines written from the other slides, each cited | yes |
| 12 | `solyear` | SOL's year | SOL first and last price, high, low, line chart, optional comparison with your result | yes |
| 13 | `when` | When you trade | Phase 5: hours and weekdays of swaps in UTC | yes |
| 14 | `solmoments` | SOL moments | SOL high, low and worst day | yes |
| 15 | `trades` | Best and toughest | best trade (token, dates, hold, profit, multiple), toughest trade (token, dates, loss), realized or still holding | yes |
| 16 | `longhold` | Longest hold | token, days held, dates, median hold | yes |
| 17 | `graveyard` | Graveyard | dead count of tokens touched, up to 5 tombstones (first traded, last active), "and N more" | yes |
| 18 | `doa` | Dead on arrival | tokens that stopped trading within a day of the first buy. Dropped when its token is already a graveyard stone and the deck keeps 10 screens; its sentence then joins the graveyard's Method notes (R2-07) | yes |
| 19 | `survivors` | Survivors | tokens traded that are all still trading | yes |
| 20 | `what-if` | What if | sell-then-climb cards (sold on, peak on, days between, rise), SOL comparison with provenance line "SOL/USD daily prices from CoinGecko" | yes |
| 21 | `percentile` | How you compare | headline rank, metric label, four bars, sample size, collected date | yes |
| 22 | `persona` | Your type | archetype title and the rule that matched. Reasons never restate a sentence a screen just said (R2-07): "Why: MIHAO, the one you let go too early.", "Why: ANSEM, the sale that came just in time.", "Why: Q1, XXX, K8O5 and 21 more of your tokens stopped trading." (names the graveyard's stones; the count line only when fewer than three are named), "Why: 791 trades over 21 days of trading, about 38 a day on average." (R2-01: an average, never "at least") | yes |
| 23 | `card` | Your card | best moment, up to three chips, short address, period | yes (inside the image) |
| 24 | `nfts` | NFTs | count of NFTs held now (Helius `getAssetsByOwner`, not burned), the verified collection with the most of them, one punchline, the as-of date. Sits right after `held` in the deck (the row number is just the table order). Never says when an NFT arrived or left, a value or a price. Skipped under 3 NFTs or when the count is missing | yes |
| 25 | `utility` | What's next | four links (ask any AI, challenge a friend, your receipt, your books), each with one line already shown elsewhere in this report: a question from the receipt's AI prompt, "You: {persona title}", the receipt's coverage line, the most-traded token and its Top five trade count. Always last, after `card`; not counted toward the 10-screen floor and not a receipt section (it states no fact) | yes |

Skipped when empty: trades, graveyard, what-if, percentile. Always shown: intro, totals, card. The zero-activity deck is intro, totals and card.

Jupiter Perps line (`perpsLine` in `lib/slides/copy.ts`), only when the wallet made at least one successful Perps
transaction: "You also traded perps on Jupiter: N transactions. We count swaps, so perps aren't in these numbers." ("1 transaction" for one; R2-08: the second sentence says the numbers leave perps out. Perps is the only non-swap activity the report counts, so no lending or staking line exists). Shown once: a ticker fact
on decks with swaps, a second sentence on the totals hero of a deck with no swaps. Counted in transactions the wallet
signed, never positions.

## Landing page

Layout and look: `docs/design/landing.md`.

- Title: Solana Wrapped
- Headline: Your Solana year.
- One-line promise: Paste any wallet and see its 2026, including the tokens that died on it.
- Input label: Solana wallet
- Paste field placeholder: Paste a wallet address
- Primary button: Show my year
- Example link: See an example wallet (a real baked wallet, never the synthetic deck; screens.md section 7 item 1)
- Connect wallet: a secondary text action; we only read the address and never ask you to sign or pay.
- Privacy and footer line: Public on-chain data. Not financial advice. Powered by CoinGecko API (D-015).
- Fallback banner (only when no Helius key): Some meme-coin trades from launch sites may be missing, so this report can be a little incomplete.

## Loading screen (honest progress lines)

One line per pipeline stage, shown in order, the active one animated. `N` comes from the real work counter; never invent a number.

1. Reading your transactions from the Solana chain... (found {N} so far)
2. Pricing {N} tokens with CoinGecko's daily history...
3. Checking which tokens survived...
4. Comparing you with {N} wallets...
5. Writing your punchlines...

Under the list: "Busy wallets can take up to a minute. Nothing is stored while we wait." Partial results (call budget reached) use the notice "We priced the top {N} tokens. Smaller ones are left out of the dollar numbers."

Other notices, exact strings from `lib/slides/copy.ts`:
- Slow job (shown above the loading lines once a job runs past the usual time): "Taking longer than usual. Big wallets can need a few more minutes, and we are still working."
- Truncated history: "This report covers January 1 to {date} only, because the wallet has a very long history."
- Sharing off (no share link): "Sharing is off right now, so there is no link to copy. Take a screenshot of this slide to keep it."

## Error copy

Each error has a title, a body and one action. Exact strings from `ERROR_COPY` in `lib/slides/copy.ts`. In the rate-limit case the action becomes a disabled "Try again in N seconds" countdown when the server sends Retry-After.

| case | title | body | action |
|---|---|---|---|
| `invalid-address` | That does not look like a wallet | Solana wallet addresses are 32 to 44 letters and numbers. Check for a missing character. | Try again |
| `not-a-wallet` | That is a token or app, not a wallet | That address belongs to a token or an app, not a wallet. Paste the wallet that holds it. | Paste a wallet address (back to the landing, address field focused) |
| `no-activity` | Nothing to show yet | We found no trades for this wallet in {period}. It may be new, or it may only hold tokens. | Try an example wallet |
| `rate-limit` | Too many reports from your connection | We limit how many reports one connection can start each hour, to stay inside our data plan. Wait and try again. Reports you already opened still work. | Try again |
| `missing-key` | A key is missing, so we cannot run this | This copy of the app needs both a CoinGecko key and a Helius key. The Helius key is required: it reads the trades. The README has the setup steps. | Open the setup steps |
| `job-expired` | That report has expired | Reports are only kept for a short while. Start it again and it will be ready in about a minute. | Start again |
| `not-ready` | Almost there | That report is not finished yet. Give it a moment and check again. | Check again |
| `budget-exhausted` | We hit today's data limit | New wallets are paused until tomorrow so we stay inside our data plan. Saved reports and the example wallet still work. | Try an example wallet |
| `wallet-too-large` | This wallet is too busy for us | This wallet has more activity than we can process right now. Your address is fine. Try the example wallet to see how a report looks. | Try an example wallet |
| `busy` | The service is busy right now | Too many people are using it at once. Your address is fine. Try again in a minute. | Try again |
| `jobs-off` | New reports are off on this demo | New reports are switched off here. The example wallet is ready to view. | Try an example wallet |
| `slow` | This is taking longer than usual | This wallet has a lot of history. We are still working on it. You can keep waiting, nothing is lost. | Keep waiting |
| `unknown` | Something went wrong on our side | We could not finish your report. Your address is fine. Try again in a minute. | Try again |

## Deck copy fixes (lane deck-copy-fix, 2026-12-02)

Each change and why. The task named `docs/design/slides-copy.md`; the copy doc lives here.

- **What if, SOL block.** Before: rows "SOL went $118 to $72 (-39%)", "You", "Holding SOL +$0.28", hero "SOL fell 39%, and holding it would have beaten you by $238." The SOL row runs from the wallet's first transaction of any kind; the holding row prices each buy on its own day. A reader saw "SOL fell yet holding made money". After: row labels "SOL since you started", "Your result", "Held SOL, each buy until its sale" (a note under the table was tried and clipped the provenance line at 375x812, so the explanation lives in the labels; "since you started" means the first transaction of any kind, the held-SOL row prices each buy on its own day). Hero: "You came out $X ahead of just holding SOL." or "Holding SOL instead would have beaten you by $X." It no longer quotes a SOL move from a window the comparison does not use. Still missing: the first-transaction date (see the lane report).
- **Percentile rows.** Before: "Top 95%" on a low rank. After: `rankText()` in `lib/slides/copy.ts`; "Top X%" only up to `TOP_PHRASE_MAX` (25), otherwise "More than N of every 100". Same function for the hero.
- **Totals rows.** The view model now holds bare figures ("3", "6", "$915"); the unit is the row label. The component no longer trims strings.
- **Trades.** The lead sentence ("Your best trade made $313. Your toughest cost $102.") repeated the two hero figures and the punchline. The field is removed from the view model and the hidden paragraph from the component; each hero figure keeps its own full accessible label.

- **Freeze review (lane 23).** Slide 1 and the card lead with the what-if slide's missed sale when it rose 2x or more (D-037): "You sold WIF 5 days before a 12x." (its closing line is now "We'll get to what it cost.", R1-05) A split sale reads "The part of mihao you sold on November 10 was 5 days before a 12x." A report cut short by the history cap says "January 1 to November 13" on slide 1 and in the what-if window line ("Sales from January 1 to November 13. Prices up to 30 days after each sale."), and "Jan 1 to Nov 13" on the card Wallet row; the card result label becomes "Result to Nov 13, sold plus still held" (one line at 375px). Fold fix (375x812): on the card the missed sale drops its date and reads "You sold part of mihao 5 days before a 12x. That left $9,672 behind." (whole sale: "You sold WIF 5 days before a 12x. ..."); the date stays on slides 1 and 5 and on the share image. Slide 2 loses the "Active days" row (the hero says it) and the "Busiest day" line when the slide's punchline already states the busiest day. Slides 1, 2 and 7 list the CoinGecko OHLCV entry in the method drawer. One dead token that died the same day reads "1 of them was gone the same day you bought in."

- **Critic round 2 (seventh lead).**
  - R2-02, What if SOL block: a line under the rows says what "Your result" counts, its two parts adding up to the row: "Your result: -$221 on what you sold, -$898 on what you still hold, at today's prices against what you paid." (`solResultNote`; "Your result is what you made or lost on what you sold." when nothing is held). 4DaB read -$1,119 next to an $18 toughest trade: the result is the ledger's realized -$221 plus -$898 unrealized on GRAND still held ($662 now).
  - R2-03, What if when its sale is the best trade's token (5FZf MIHAO): "Even your best trade: you sold $864 of MIHAO on November 10, 5 days before it went 12x."
  - R2-07, small print: "N trades in one day" also drops when the rhythm screen is in the deck (its sentence names the busiest day when the busiest screen is out).
  - R2-08, Best and toughest: no screen when there is no win and the loss is under $50 (`TRADES_LONE_LOSS_MIN_USD`), as long as the deck keeps 10 screens.
  - R2-14, rhythm: "Your busiest was January 2: 1,332 trades, about $109.7K moved, at its peak around 2 am UTC." Hours read "5 am UTC", "noon UTC", "midnight UTC" (`friendlyUtcHour`).

## Money format (lane V6, v2 build)

One precision for every dollar figure on a slide, a punchline and the share image (`formatMoney` in `lib/content/format.ts`):
cents under $10 (`$4.20`), whole dollars with separators under $100K (`$842`, `$5,245`, `$65,010`), then one decimal in K or M
from $100K (`$123.5K`, `$3.4M`). Two figures compared on one screen never get different precisions. The "you vs holding SOL"
rows keep their own cents rule (`roundSolFigures`) when any of the three is under $10.

## Window strings and loading lines (lane V6)

- "Window: January 1 to {date}." and the Method window "Jan 1 to {date}, UTC" carry the report's real last day: the history cut-off when the wallet was capped, else the day the report ran, never later than December 31. No string says "today".
- Loading lines, each a step the runner performs: reading transactions (`classify`, `fetch-events`), pricing and the survival check (`normalize`, `price`), looking up token names and the rank (`metrics`), writing punchlines (`render`). "Comparing you with {N} wallets..." shows only when a real sample of 100 or more wallets exists (D-036), so it never shows while the percentile slide is hidden.
