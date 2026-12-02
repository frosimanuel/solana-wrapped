# Slide copy, landing, loading and errors

Status: draft v1, 2026-12-01. Companion to `punchlines.md` (placeholders and number formats are defined there).
Every slide, the landing page and the share card carry a small footer line: **Powered by CoinGecko API** (D-015; on slides and cards the prefix "Powered by" plus the logo lockup in one link, as text only where no logo fits). Leave room for it
(one line, small type, bottom of the slide, above the safe area on mobile). Period label `{period}` is "2026" once the
year is over and "2026 so far" until Dec 31. The drawer is the "How we computed this" panel one tap away; each drawer is
two sentences and names its sources in words. Prices always come from CoinGecko's daily history; the transaction list comes from
the Solana chain (read through Helius when a key is set, through CoinGecko wallet trades in fallback mode, see the
fallback banner below).

Number formats: money `$842`, `$1.2K`, `$3.4M`; counts `37 tokens`, `1,284 trades`; durations `1 day`, `4 days`;
multiples `3.4x`; dates `March 14`; percent `62%`; addresses `Ab3d...x9Qz` (first 4, last 4).

## Slides, in order

### 1. intro
- Headline: Your Solana year, wrapped
- Sub-line: We read your public transactions and priced every token. Tap to see how it went.
- Fields: short address (`Ab3d...x9Qz`), period label (`{period}`), a one-line teaser of trades and tokens (`1,284 trades, 37 tokens`)
- Drawer: Your transactions come from the Solana chain, which is public for everyone. Prices come from CoinGecko's daily history, so every dollar figure is an estimate.
- Empty state: No trades found for this wallet in {period}. Try another address, or come back after your first trade.

### 2. totals
- Headline: Your year in numbers
- Sub-line: Trades, tokens and dollars moved. The big picture before the stories.
- Fields: trades `1,284 trades`; tokens `37 tokens`; volume `$1.2K traded`; most-traded token `{topToken}`; fees line is on slide 9, not here. Punchline from the `totals` pool.
- Drawer: A trade is one swap of one token for another, counted once even if it went through several steps. Dollar amounts use CoinGecko's daily prices for each token on the day you traded.
- Empty state: No trades in {period}. (Zero-activity deck, D-014: intro, this empty state and the closing card, 3 slides.)

### 3. busiest-day
- Headline: Your busiest day
- Sub-line: One date stood out. Here is what happened.
- Fields: date `March 14`; trades that day `63 trades`; volume that day `$4.1K`; busiest hour `14:00 to 15:00 UTC` with the words "UTC, the world clock"; top token that day `{topToken}`. Punchline from `totals-busiest-day` or `streaks`.
- Drawer: We group your trades by calendar day in UTC, the world clock, so a day may start at a different hour where you live. The busiest day is the one with the most trades, using your transactions from the Solana chain.
- Empty state: No single day stood out yet. Your trades were spread evenly.

### 4. biggest-win
- Headline: Your best trade
- Sub-line: The one you can brag about, with the receipts.
- Fields: token `{token}`; bought `March 2`; sold `March 14`; held `12 days`; profit `$1.4K`; multiple `3.4x`. Punchline from the `biggest-win` pool.
- Drawer: Profit is what you got when you sold, minus the average price you paid for that token, with both in dollars on the days you traded. Prices come from CoinGecko's daily history, and your trades from the Solana chain.
- Empty state: No winning trades found yet. Your big one is still out there.

### 5. biggest-loss
- Headline: Your toughest trade
- Sub-line: Every trader has one. This is yours, with no judgment.
- Fields: token `{token}`; bought `May 9`; sold `May 20`; held `11 days`; loss `$620`. Punchline from the `biggest-loss` pool.
- Drawer: Loss is what you paid on average for that token, minus what you got when you sold, in dollars on the days you traded. Prices come from CoinGecko's daily history, and your trades from the Solana chain.
- Empty state: No losing trades found. Suspiciously good.

### 6. counterfactual
- Headline: What if you had waited?
- Sub-line: Tokens you sold, and what they did next. A little painful, mostly funny.
- Fields: token `{token}`; sold on `March 14`; peak on `March 18`; days between `4 days`; rise after the sale `3.4x`; left on the table `$2.1K`; a second card, "your trades vs holding SOL": `+$300 ahead` or `$400 behind`. Tokens CoinGecko cannot price show the label "No price history for this one" and are skipped from the numbers.
- Drawer: For each token you sold, we look for its highest daily closing price in the next 30 days. The gap is that price minus your sale price, times the amount you sold, from CoinGecko's daily price history.
- Empty state: No sell-then-climb moments we could price. Clean timing, or tokens without price history.

### 7. graveyard
- Headline: The token graveyard
- Sub-line: Tokens you held that have stopped trading, with their last day.
- Fields: count `6 tokens`; per tombstone: token `{token}`, first traded `Jan 12`, last active `Aug 3`, lived `203 days`; up to 5 tombstones, "and N more" for the rest. Punchline from the `graveyard` pool.
- Drawer: A token counts as dead when its trading volume stays under $100 a day from some day on, and its death date is the last day above that line. Volume comes from CoinGecko's daily history, and we only list tokens your wallet held.
- Empty state: No dead tokens. Everything you touched is still trading.

### 8. percentile
- Headline: How you compare
- Sub-line: Your rank among active wallets we sampled, with the method shown.
- Fields: headline rank `Top 12%` with `{metricLabel}`; four bars: number of trades, trading volume, profit, tokens tried; sample `1,000 wallets`; collected `Dec 8, 2026`. Profit bar carries the note "trades visible to CoinGecko". Punchline from the `percentile` pool.
- Drawer: We sampled active wallets from popular Solana trading pools on the date shown and measured each one the same way as yours. The full list and method are in the open-source repo, and profit only counts trades CoinGecko can see.
- Empty state: We could not rank this wallet yet: too few trades to compare fairly.

### 9. airdrops-and-fees
- Headline: Freebies and fees
- Sub-line: Free tokens, plus the small per-transaction charge Solana calls a network fee.
- Fields: free tokens `14 tokens`; their value `$320 on arrival`; best freebie `{token}, $120`; network fees `$84 (0.42 SOL)`; failed transactions that still paid `12`; tips to go first `$30` (optional: shown only when tip detection returns a positive value, which it does not today per D-018, so the tile and the `fee-tips` punchline stay hidden). Punchlines from `airdrops` and `sol-fees`.
- Drawer: Free tokens are valued at the price on the day they arrived, from CoinGecko's daily history, and tiny dust amounts are left out. Fees come straight from your transactions on the Solana chain, converted to dollars at that day's SOL price.
- Empty state: No free tokens found and almost no fees. A light footprint.

### 10. sol-story
- Headline: SOL's year versus yours
- Sub-line: What plain SOL did, and what your trades did with the same money.
- Fields: SOL price then and now `$124 to $188`; SOL change `+52%`; your result `+$1.4K`; if you had put the same buys into SOL `+$1.1K`; difference `$300 ahead` or `behind`; the provenance line "SOL/USD daily prices from CoinGecko" under the tiles (D-018). Punchline from `pnl-beat-sol` and `pnl-lost-to-sol`, or a `pnl` fallback.
- Drawer: For each of your buys, we asked what would have happened if the same dollars had gone into SOL that day, and held until now. SOL prices come from CoinGecko's daily history.
- Empty state: Not enough priced trades to compare against SOL.

### 11. closing-card
- Headline: That was your year
- Sub-line: Thanks for riding along. Here is the short version.
- Fields: closing punchline from the `closing` pool; three numbers (trades, tokens, profit or loss); buttons `Share my card`, `Pick a different moment`, `Mint it (optional)` (devnet only, labelled as a test mint); a "Try another address" link.
- Drawer: Everything here is a summary of the slides before it, with the same sources: your transactions from the Solana chain and prices from CoinGecko's daily history. These are estimates for fun, not financial or tax advice.
- Empty state: A quiet year is a clean slate. See you in the next one.

### 12. share-card
- Headline: Your share card
- Sub-line: One moment, ready to post. Only a short address shows on the image.
- Fields: one punchline (best moment by default, see `punchlines.md` Rules 2 and 3); up to three stats; short address `Ab3d...x9Qz`; period `{period}`; "Powered by" + CoinGecko API logo; a moment picker (list of punchlines from the slides); light and dark variants if built.
- Drawer: The card is a picture made from the numbers on your slides, using your transactions from the Solana chain and CoinGecko's daily prices. We keep only the card image and its share page so the link can preview, and nothing else about you.
- Empty state: We could not build a card for this wallet yet. Try another moment or refresh.

### Slide labels (generated from `lib/slides/copy.ts` and `lib/slides/view-model.ts`)

The `label` is the short name used for the progress dots (`aria-label="Slide 4 of 12: Biggest win"`) and the slide title
in the live region. The code is the source for this table; `tests/lib/slides/copy-doc.test.ts` fails when a label or id here
drifts from `SLIDE_COPY`. Attribution ("Powered by CoinGecko API" with the logo, D-015) comes from the `StoryShell` footer,
so it is present on every slide, and the zero-activity deck of 3 slides carries it too.

| # | Slide id | Label | Data shown | Attribution |
|---|----------|-------|------------|-------------|
| 1 | `intro` | Intro | short address, period, teaser (trades and tokens) | yes |
| 2 | `totals` | Totals | trades, tokens, volume, top token | yes |
| 3 | `busiest-day` | Busiest day | date, trades, volume, busiest hour (UTC), top token | yes |
| 4 | `biggest-win` | Biggest win | token, bought, sold, held, amount, multiple, realized or not | yes |
| 5 | `biggest-loss` | Toughest trade | token, bought, sold, held, amount, realized or not | yes |
| 6 | `counterfactual` | What if | per token: sold on, peak on, days between, rise, left on the table; "vs SOL" line | yes |
| 7 | `graveyard` | Graveyard | dead token count, up to 5 tombstones (first traded, last active, lived), "and N more" | yes |
| 8 | `percentile` | How you compare | headline rank, metric label, four bars, sample size, collected date | yes |
| 9 | `airdrops-and-fees` | Freebies and fees | free tokens (count, value, best), fees (USD, SOL, failed), tips only when positive (D-018) | yes |
| 10 | `sol-story` | You vs SOL | SOL range and change, your result, holding SOL, difference, provenance line "SOL/USD daily prices from CoinGecko" | yes |
| 11 | `closing-card` | The short version | trades, tokens, result | yes |
| 12 | `share-card` | Share card | best moment, stats, short address, period | yes (inside the image) |

Slide 9 is dropped when both airdrops and fees are absent; the zero-activity deck is slides 1, 2 and 11.

## Landing page

- Title: Solana Wrapped
- One-line promise: See your year on Solana: the wins, the "what ifs" and a graveyard of tokens.
- Paste field placeholder: Paste any Solana wallet address
- Primary button: Show my year
- Example link: Try an example wallet
- Connect wallet, in one sentence: Connect a wallet and we fill in your address for you; we only read the address and never ask you to sign or pay.
- Just paste an address, in one sentence: Or paste any address to see a public wallet, no wallet app needed.
- Privacy line: Public on-chain data only. We store nothing except your share card.
- Footer: Powered by CoinGecko API. For fun, not financial advice.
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
- Truncated history: "This report covers Jan 1 to {date} only, because the wallet has a very long history."
- Sharing off (no share link): "Sharing is off right now, so there is no link to copy. You can still download your card as an image."

## Error copy

Each error has a title, a body and one action.

| case | title | body | action |
|---|---|---|---|
| invalid address | That does not look like a wallet | Solana wallet addresses are 32 to 44 letters and numbers. Check for a missing character. | Try again |
| program or token address | That is a token or app, not a wallet | You pasted the address of a token or a program. Paste the address of a person's wallet instead. | Try again |
| no activity in the period | Nothing to show yet | We found no trades for this wallet in {period}. It may be new, or it may only hold tokens. | Try an example wallet |
| rate limit hit | We are a little busy | Our data provider asked us to slow down. Give it a minute and we will pick up where we left off. | Retry in 60 seconds |
| missing API key (judge running locally) | Add your CoinGecko key to run this | The app needs a CoinGecko API key in the `.env` file, copied from `.env.example`. A Helius key is optional and makes the report more complete. | Open the setup steps |
| report expired (`job-expired`) | That report has expired | Reports are only kept for a short while. Start it again and it will be ready in about a minute. | Start again |
| report not finished (`not-ready`) | Almost there | That report is not finished yet. Give it a moment and check again. | Check again |
| daily data budget used (`budget-exhausted`) | We hit today's data limit | New wallets are paused until tomorrow so we stay inside our data plan. Saved reports and the demo wallets still work. | Try the demo |
| service busy (`busy`) | The service is busy right now | Too many people are using it at once. Your address is fine. Try again in a minute. | Try again |
| new reports off (`jobs-off`) | New reports are off here | This copy of the app has new reports switched off. Saved reports and the demo wallets still work. | Try the demo |
| slow job (`slow`) | This is taking longer than usual | This wallet has a lot of history. We are still working on it. You can keep waiting, nothing is lost. | Keep waiting |
| network or unknown (`unknown`) | Something went wrong on our side | We could not finish your report. Your address is fine, and nothing was stored. | Try again |
