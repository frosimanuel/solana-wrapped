# Demo video script

Status: draft v1, 2026-12-01. Target 2:30, hard stop 2:55 (rule: under 3:00). Recording day: Dec 12 or 13 2026.
Sources: `docs/content/slides-copy.md`, `docs/content/punchlines.md`, `docs/research/why-both.md`, `CLAUDE.md`.
Rules kept: say "Powered by CoinGecko API" once; never say "first Wrapped"; CoinGecko is the star, Helius a supporting actor.
Demo wallet A is the juicy one, wallet B the quiet one (see `shot-checklist.md`). Slide copy below is the template
text from the copy docs. Final numbers come from the baked report, so the voiceover reads the real values on screen.

Tags: [PENDING: lane] means the claim needs that feature deployed. The orchestrator checks each tag before recording.

| Time | On screen | Voiceover | Caption | Notes |
|---|---|---|---|---|
| 0:00-0:08 | Counterfactual slide of wallet A, punchline large: "After you sold, {token} went up {multiple}. We checked twice." (real values) [PENDING: slides-ui] | "After this person sold, their token went up ten times. We checked twice. This is Solana Wrapped." | After you sold, it went up 10x. | Hook. Use the real `cf-multiple` or `cf-early` line from the report. If the wallet has no 10x, use its real best line, never a made-up one. |
| 0:08-0:14 | Cut to landing page: "Solana Wrapped", promise line, empty paste field | "Everyone gets a year in review for music. Your wallet never got one. Until now." | Your Solana year, wrapped | One-sentence problem. Do not claim "first". |
| 0:14-0:26 | Paste wallet A address, click "Show my year". Loading screen with the five honest progress lines | "Paste any wallet address. No sign-up, no wallet app. We read the public chain and price every token." | Paste any address | Loading lines: "Reading your transactions...", "Pricing N tokens with CoinGecko's daily history...". Speed up the wait 4x in edit if over 8 s. [PENDING: job-pipeline] |
| 0:26-0:36 | Totals slide: "Your year in numbers", trades, tokens, volume, a punchline | "First, the big picture. How many trades, how many tokens, how many dollars moved." | Your year in numbers | Real counts from the report. Footer "Powered by" + CoinGecko API logo visible and readable. [PENDING: slides-ui] |
| 0:36-0:56 | Counterfactual slide: "What if you had waited?" token, sold date, peak date, "left on the table" amount; second card "your trades vs holding SOL" | "Here is the fun part. This token was sold on March 14. Four days later it peaked. That is two thousand dollars left on the table. We find these for every token you sold." | What if you had waited? | Read the on-screen numbers, not the placeholders above. [PENDING: pricing-engine] [PENDING: slides-ui] |
| 0:56-1:10 | Graveyard slide: "The token graveyard", up to five tombstones with first traded, last active, lived N days | "And here is the graveyard. Tokens this wallet held that stopped trading, each with the real last day they were alive." | Token graveyard | Slow push-in on one tombstone. [PENDING: graveyard-metrics] |
| 1:10-1:28 | Percentile slide: "How you compare", "Top 12%" with four bars. Tap the info icon: drawer "How we computed this" opens, sample "1,000 wallets", collected date | "Where do you rank? Against a real sample of active wallets, not a guess. Tap here and we show the method: how many wallets, which day, and how we measured." | Real percentile, method shown | Drawer text: "We sampled active wallets from popular Solana trading pools on the date shown..." [PENDING: percentile-sample (AWS run)] [PENDING: slides-ui] |
| 1:28-1:37 | Closing card, tap "Share my card". Share card appears: one punchline, three stats, short address, "Powered by" + CoinGecko API logo. Optional: phone mock showing the link preview | "Pick your best moment and share it. The card shows only a short address." | Share your best moment | Hold 2 s on the card footer. [PENDING: share-card] |
| 1:37-1:44 | Mobile frame (375 wide). Landing page, tap "Connect wallet", wallet popup, address fills the field | "On a phone, connect a wallet instead. We only read the address. We never ask you to sign or pay." | Connect, read-only | Show the popup for under 2 s, no seed or balances visible. [PENDING: wallet-connect] |
| 1:44-2:08 | Split screen: left, three plain labels with small icons (wallet trades, token price history, SOL price for the year); right, provenance drawer opened on a number | "Here is how we use the CoinGecko API. Wallet trades tell us what a wallet did. Token price history, called OHLCV, gives every price and every death date. A year of SOL prices turns it all into dollars. Our percentile sample runs on CoinGecko pool data too. We also use Helius to list every transaction, because wallet trades miss some pump dot fun swaps. Our write-up on why we needed both is in the repo." | CoinGecko: trades, prices, SOL | Endpoint names in words, never URLs. The "why both" line must match `docs/research/why-both.md` (v2). Say "Powered by CoinGecko API" once here, over the footer. [PENDING: helius-stage] [PENDING: percentile-sample (AWS run)] |
| 2:08-2:18 | Wallet connect popup again, then the paste field, then the repo README "How Solana is used" heading | "On Solana, we read public on-chain data, connect wallets with the Wallet Standard, and every address works read-only." | Built on Solana | If cNFT mint ships, add one sentence and a 4 s clip. [PENDING: cnft-mint] (optional, cut if not shipped) |
| 2:18-2:30 | End card on dark ground: "Solana Wrapped", live URL, repo URL, "Powered by" + CoinGecko API logo | "Try your own wallet at the link on screen. The code and the CoinGecko and Helius write-up are in the repo. Thanks for watching." | URL and repo | Hold 4 s with music tail, no voice. URL and repo are TBD until deploy: [PENDING: deploy] |

## Word budget
About 330 spoken words at 2.4 words per second is about 2:18 of speech. The rest is gaps and the end card.
Record each row as its own take, then trim breaths in the edit.

## Total scripted runtime
2:30 target. Rows sum to 2:30 exactly. Slack to the 2:55 hard stop: 25 seconds, kept for re-timing in the edit.

## Claims that must be true on recording day
- Every dollar figure on screen is a real value from the baked or live report, never typed by hand.
- The percentile slide shows the real sample size and collection date.
- The graveyard dates come from OHLCV volume, as the drawer says.
- "Wallet trades miss some pump.fun swaps" is worded as "some", per D-009 (partial coverage), not "all".

## Delivery notes
- Tone: friendly, a little dry, like telling a friend about a funny result. No hype words.
- Say "O-H-L-C-V" as "price history". The word OHLCV appears only as a short label on screen.
- Say "pump dot fun" and add "a meme-coin launch site" only if there is time. The default line skips it.
- Say "Powered by CoinGecko API" once, in the CoinGecko row, while the footer is visible.
- Never say "first", "only" or "best Wrapped". Say what it does.

## Alternate hook lines (pick the one the baked report really supports)
- `cf-early`: "You sold {token} just {daysEarly} before its peak. So close you could probably see it from there."
- `cf-multiple`: "After you sold, {token} went up {multiple}. We checked twice."
- `pnl-lost-to-sol`: "Putting the same money into SOL and going for a walk would have made about {vsSol} more."
Fill placeholders from the report. If none fits, use the wallet's top-priority real line.

## If the video runs long (cut in this order)
1. Optional wallet B insert (5 s).
2. Shot 11 README scroll (shorten to 5 s).
3. Loading screen (speed up).
4. The SOL-versus-holding card in the counterfactual segment (6 s).
5. Totals slide (shorten to 6 s).
Never cut the attribution, the percentile drawer or the "why both" line.

## [PENDING] dependencies in this script
job-pipeline, slides-ui, pricing-engine, graveyard-metrics, percentile-sample (AWS run), share-card,
wallet-connect, helius-stage, cnft-mint (optional), deploy, fixtures (baked reports for the fallback).
Lane names that are not existing agents (percentile-sample, share-card, cnft-mint, deploy) are guesses for the orchestrator to map.

## Read-through (voiceover only, for the mic)
Read this top to bottom once as a rehearsal. Values in curly braces are filled from the report on the day.

1. After this person sold, their token went up {multiple}. We checked twice. This is Solana Wrapped.
2. Everyone gets a year in review for music. Your wallet never got one. Until now.
3. Paste any wallet address. No sign-up, no wallet app. We read the public chain and price every token.
4. First, the big picture. How many trades, how many tokens, how many dollars moved.
5. Here is the fun part. This token was sold on {saleDate}. {daysEarly} later it peaked. That is {missed} left on the table.
6. We find these for every token you sold.
7. And here is the graveyard. Tokens this wallet held that stopped trading, each with the real last day they were alive.
8. Where do you rank? Against a real sample of active wallets, not a guess.
9. Tap here and we show the method: how many wallets, which day, and how we measured.
10. Pick your best moment and share it. The card shows only a short address.
11. On a phone, connect a wallet instead. We only read the address. We never ask you to sign or pay.
12. Here is how we use the CoinGecko API. Wallet trades tell us what a wallet did.
13. Token price history gives every price and every death date. A year of SOL prices turns it all into dollars.
14. Our percentile sample runs on CoinGecko pool data too. Powered by CoinGecko API.
15. We also use Helius to list every transaction, because wallet trades miss some pump dot fun swaps.
16. Our write-up on why we needed both is in the repo.
17. On Solana, we read public on-chain data, connect wallets with the Wallet Standard, and every address works read-only.
18. Try your own wallet at the link on screen. The code and the write-up are in the repo. Thanks for watching.
