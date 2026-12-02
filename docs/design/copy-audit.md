# Copy audit

Date: 2026-12-01. Scope: every string a user can read (slides, notices, errors, landing, card, share page, wallet connect, README). Read-only audit, no code changed. Authority order: VISION, DECISIONS (D-013 to D-018), `docs/content/slides-copy.md`, `docs/design/slides.md`.

Counts (strings audited are approximate where templates carry placeholders):

| Measure | Count |
|---|---|
| Strings audited | about 340 (60 slide fields, 9 notices and loading lines, 39 error strings, 16 API and address messages, 59 templates plus 66 fallbacks, about 90 labels and component strings) |
| Banned-word hits (user-visible) | 9 (2 "credits", 4 jargon in UI, 3 "first" or slang edge cases; see section 2) |
| Jargon hits with no plain alternative in place | 14 |
| Slides or surfaces with a number and no on-slide provenance | 11 |
| Literal attributions in code | 0 |
| Literal attributions in docs or README | 4 (README lines 11, 130, 235; `public/brand/README.md:8`) |
| Templates over 90 characters | 16 |
| Error codes with wrong or missing copy | 7 of 13 |

## 1. Findings table

Severity: H = wrong or untrue, M = confusing or inconsistent, L = polish. Line numbers are from the tree at audit time.

| # | file:line | Current | Problem | Proposed |
|---|---|---|---|---|
| 1 | `lib/slides/copy.ts:121` | Busy wallets can take up to a minute. Nothing is stored while we wait. | H. Reports are cached 7 days and share payloads 90 days (D-014). | Busy wallets can take up to a minute. We keep a finished report for 7 days so a refresh is instant. |
| 2 | `lib/slides/copy.ts:166` (rate-limit) | Our data provider asked us to slow down. | H. `RATE_LIMITED` is our per-IP limiter, not the provider. | Too many requests from your connection. Wait a few seconds and try again. |
| 3 | `lib/slides/copy.ts:171` (missing-key) | text with backticks around .env | M. Developer text, unreachable by consumers, backticks render literally. | Move out of consumer copy. Keep as a dev-only log line. |
| 4 | `lib/slides/copy.ts` (unknown) | ...nothing was stored | H. See #1. | Something went wrong on our side. Try again in a minute. |
| 5 | `lib/slides/copy.ts` (jobs-off) | This copy of the app has new reports switched off | M. A shrug for a judge, no next step. | New reports are off on this demo. Try the example wallet, it is ready to view. |
| 6 | `lib/slides/copy.ts` (not-a-wallet) | mentions "token account" | M. Jargon. | That address belongs to a token, not a wallet. Paste the wallet that holds it. |
| 7 | `lib/slides/copy.ts:19` (intro empty) | come back after your first trade | L. "first" in the ordinary sense, acceptable. | Keep. |
| 8 | `lib/slides/copy.ts` drawers | "swap", "Solana chain", "average price you paid" | M. Trade vs swap; "chain" is jargon. | "trade", "Solana", "average price you paid" (keep, it is plain). |
| 9 | `lib/slides/view-model.ts:160` | `Ab3d...x9Qz` (three dots) | M. Card and design use `Ab3d…x9Qz`. | Use the single ellipsis character everywhere. |
| 10 | `lib/slides/view-model.ts:166` | 2026 or 2026 so far | L. Design says "Year still open". | Keep "2026 so far"; update design. |
| 11 | `lib/slides/view-model.ts:182-185` | number of trades, trading volume, profit, tokens tried | M. "profit" hides that it is realized. | number of trades, money traded, profit taken (sold), tokens tried |
| 12 | `lib/slides/view-model.ts:204-205` | `getTransactionsForAddress`, `/onchain/networks/solana/tokens/{mint}/ohlcv/day`, "Your swaps, one per transaction" | M. Raw endpoint names and "swaps" shown to users. | Source: Helius, your trade history. Method: one trade per transaction. Prices: CoinGecko daily token prices. Endpoint names go in a "Technical details" fold. |
| 13 | `lib/slides/view-model.ts:383` | Trades visible to CoinGecko | M. Only on the profit bar, unclear. | Counts trades we could price. |
| 14 | `lib/slides/view-model.ts:461` | HH:00 to HH:00 UTC, the world clock | L. Good, keep. Make sure every slide using UTC says it once. | Keep. |
| 15 | `lib/slides/view-model.ts:523` | `$X ahead` or `$X behind` | M. Ahead of what is missing. | `$X ahead of holding SOL` |
| 16 | `lib/slides/view-model.ts:556` | Top N% | M. Without the sample, it overclaims. | Top N% of wallets we sampled |
| 17 | `lib/slides/view-model.ts:560` | N wallets | M. Missing "sampled". | N wallets we sampled |
| 18 | `lib/slides/view-model.ts:576` | on arrival | L. Unclear. | priced the day they arrived |
| 19 | `components/slides/CounterfactualSlide.tsx:18` | `▼ $1.2K, then it rose 10x within 4 days` | H. The dollar figure has no label; the label shows only when the value is null (defect). | `$1.2K left on the table. It rose 10x within 4 days.` |
| 20 | `components/slides/CounterfactualSlide.tsx:23` | No price history for this token, so we cannot say what happened next. | M. Shrug. | We could not find prices for this token after you sold it. Skipping it. |
| 21 | `components/slides/CounterfactualSlide.tsx:30` | `$1.2K ahead than just holding SOL` | H. Ungrammatical. | `$1.2K ahead of just holding SOL` |
| 22 | `components/slides/CounterfactualSlide.tsx:15` | Sold {date} | M. No sale price, no 30-day window. | Sold March 14. We looked at the next 30 days. |
| 23 | `components/slides/GraveyardSlide.tsx:17` | First traded X, last active Y, lived Z | M. Design says "died <date>"; no rule line. | Last traded March 14. Dead means no real trading since. |
| 24 | `components/slides/GraveyardSlide.tsx:23` | and N more | L. | and N more that stopped trading |
| 25 | `components/slides/PercentileSlide.tsx:12` | for {metric}, among {N} wallets | M. See #16, #17. | for {metric}, among {N} wallets we sampled |
| 26 | `components/slides/PercentileSlide.tsx:27` | Sample collected {date} | L. Add method. | Sampled {date}. Ranked by {metric}. |
| 27 | `components/slides/TradeSlide.tsx:22` | Realized / Unrealized, still held | M. Jargon. | Locked in (sold) / On paper (still held) |
| 28 | `components/slides/TradeSlide.tsx` | Multiple | M. Jargon. | Times your money |
| 29 | `components/slides/ClosingSlide.tsx` | hero number, no visible label | H. Number with no meaning on screen. | Your 2026 result, sold plus still held |
| 30 | `components/slides/AirdropsAndFeesSlide.tsx` | Airdrops, Worth, Best one, Failed trades, In SOL | M. Headline says "Freebies", tile says "Airdrops"; "Failed trades" are failed transactions. | Free tokens, Worth, Best one, Failed attempts, Paid in SOL |
| 31 | `components/slides/SolStorySlide.tsx` | SOL went / You / Holding SOL | L. Terse. | SOL moved / You / If you only held SOL |
| 32 | `components/share/ShareActions.tsx:87,90` | Making your link... / Share / Download | L. | Keep. Add "Save image" for Download. |
| 33 | `components/share/ShareActions.tsx:109` | We could not make a link just now. Try again in a moment. | L. Good. | Keep. |
| 34 | `components/slides/TokenChip.tsx:51` | Dead | L. | Stopped trading |
| 35 | `components/landing/LandingForm.tsx:37,44` | label "Solana wallet address", placeholder "Paste any address" | M. Wallet vs address. | label "Solana wallet", placeholder "Paste a wallet address" |
| 36 | `components/landing/LandingForm.tsx:62-64` | No wallet at hand? Try the demo | M. Doc says "Try an example wallet". | No wallet at hand? Try an example wallet |
| 37 | `components/wallet/ConnectButton.tsx` | No wallet found / Get Phantom | M. Shrug. | No wallet app found. Install Phantom, or paste an address above. |
| 38 | `components/wallet/WalletProvider.tsx:88` | The wallet did not share an account. | M. No next step. | Your wallet did not share an account. Unlock it and try again. |
| 39 | `app/page.tsx:8-16` | the sells you regret, the tokens that died, how you rank | M. "sells you regret" is a mild insult. | Paste a wallet and see its 2026: sales you might want back, tokens that stopped trading, and how it ranks among wallets we sampled. |
| 40 | `app/page.tsx` footer | For fun, not financial advice. Public on-chain data only. | M. Privacy line missing. | For fun, not financial advice. We read only public wallet data and keep reports for 7 days. |
| 41 | `app/w/[address]/page.tsx:30` | Demo data, not a real wallet | H. Demo reports come from real wallets. | Example report from a real public wallet |
| 42 | `app/s/[shareId]/page.tsx` 404 | Nothing was stored about you. | H. Share payloads are kept 90 days. | The link may be old or mistyped. Shared cards are kept for 90 days. |
| 43 | `lib/card/model.ts:121-122` | A Solana year in review / see what the long tail did | M. "long tail" is hackathon jargon. | Your Solana year in review / Paste a wallet and see what it did in 2026. |
| 44 | `lib/card/model.ts:189-190` | Top N% of 1,000 sampled wallets, by realized profit | L. Good. Add date. | Keep, append "(sampled {date})". |
| 45 | `lib/card/model.ts:194-204` | swap, swaps | M. Slides say trade. | trade, trades |
| 46 | `lib/card/model.ts:202` | dead tokens in your wallet's year | L. | tokens that stopped trading this year |
| 47 | `lib/card/model.ts:204` | No swaps yet | L. | No trades yet in 2026 |
| 48 | `lib/api/errors.ts` INVALID_INPUT | maps to invalid-address copy | H. Wrong message. | That request was not valid. Reload and try again. |
| 49 | `lib/report/job.ts:159` | This step failed. Please try again. | M. Unmapped, falls to "unknown". | Add a mapped case (section 6). |
| 50 | `README.md:100` | does not spend credits again | H. Banned (D-018). | does not spend API calls again |
| 51 | `README.md:216` | Live calls spend the key's credits | H. Banned. | Live calls count against the key's API calls |
| 52 | `README.md:123-127` | more than X% of N sampled wallets | M. Code shows "Top N%". | Match the slide text. |
| 53 | `docs/content/slides-copy.md` | We store nothing except your share card | H. See #1. | Reports are kept 7 days, share cards 90 days. |
| 54 | `docs/design/slides.md` | dates "Tue 14 Apr", money `$182k` | M. Code gives "March 14" and `$1.2K`. | Update design to the code format (voice rule 4 and 5). |

## 2. Banned-word hits

Search covered app, components, lib, README, docs. Only user-visible text counts.

| Word | Hits |
|---|---|
| Spotify | 0 user-visible (only in the avoid list of design docs) |
| first (first-ever sense) | 0 problems. `copy.ts:19` "first trade" is ordinary use. |
| credits | 2: `README.md:100`, `README.md:216`. Internal use in `lib/clients/helius.ts` is not user-visible. |
| degen, WAGMI-style slang | 0 |
| leverage, utilize | 0 |
| mint | 1 in README (64, 93) for technical readers; UI mint is optional and unlabelled plainly |
| cNFT | README 64. Not in the UI. |
| OHLCV | README 93, 112; `view-model.ts:205` endpoint path in drawer |
| cost basis | README 106; design docs |
| PnL | README 106, 152 |
| percentile without "of wallets we sampled" | `view-model.ts:556,560`, `PercentileSlide.tsx:12` |
| jargon in punchlines | "pump.fun", "pumpswap", "graduated", "airdrop" in templates (explained in-sentence, acceptable once) |
| token account | `copy.ts` not-a-wallet |

Total counted as hits: 2 credits + 3 percentile wording + 2 drawer jargon + 1 token account + 1 airdrop headline mismatch = 9 user-visible; 14 including README jargon.

## 3. Missing provenance

Only SolStory has an on-slide source line (`SOL_PROVENANCE_LINE`, D-018). Everything else is in the drawer. Proposed one-line provenance for each slide with a number:

| Surface | Missing | Proposed line |
|---|---|---|
| Totals (trades, volume) | source, window | Your trades from Helius, Jan 1 to {date} UTC. Prices from CoinGecko API. |
| Busiest day | source, time zone | Counted by UTC day from your Helius trade history. |
| Biggest win and biggest loss | method | Sold trades only, average price you paid, prices from CoinGecko. |
| Counterfactual | 30-day window, price source, sale price | We compared your sale with CoinGecko daily prices for the next 30 days. |
| Graveyard | death rule | Stopped trading = no meaningful volume on CoinGecko since this date. |
| Percentile | method | Ranked by {metric} against {N} wallets we sampled on {date}. |
| Airdrops and fees | valuation | Free tokens priced the day they arrived. Fees are the network fees you paid. |
| Closing | label and method | Sold plus still held, average price you paid, as of today. |
| Intro teaser | source | Counted from your Helius trade history. |
| Share slide stats | source | Same figures as the slides, no new data. |
| OG share card | collected date, method | Add "sampled {date}" and "average-cost method" on the card footer. |

That is 11 surfaces.

## 4. Punchlines

Rules recap: specific, under 90 characters once filled, screenshot-worthy, gentle (punchlines.md rule 5). All alternatives below were measured with typical placeholder values (token `BONK`, `$1.2K`, 10x, 4 days) and none exceeds 90 characters. The 16 over-length templates and the weak ones are listed. Each has a primary rewrite (A) and a second alternative (B).

| Template | Current problem | A | B |
|---|---|---|---|
| cf-early | fine, tighten | You sold {token} {daysEarly} before its peak. You could almost see it from there. | Sold {token} on {saleDate}. It topped out {daysEarly} later at {multiple}. |
| cf-big (93) | long | {token} climbed after you sold on {saleDate}: about {missed} left behind. | {missed} left on the table after you sold {token} on {saleDate}. Everyone has one. |
| cf-medium (96) | long | You sold {token} on {saleDate}. {daysEarly} later it hit {multiple}: about {missed} missed. | {token} peaked {daysEarly} after your {saleDate} sale. About {missed} left on the table. |
| cf-dump-mirror (103) | vague, "blinked" | You bought {token} on {buyDate}. Within a month it was down {dropPct}. | {token} fell {dropPct} within a month of your {buyDate} buy. The market blinked. |
| cf-dodged | keep tone, shorten | You sold {token} on {saleDate}, then it fell {dropPct}. You dodged about {avoided}. | Good exit: {token} dropped {dropPct} after your {saleDate} sale. About {avoided} saved. |
| pnl-lost-to-sol (120) | long, "annoying" | Holding SOL and taking a walk would have earned {vsSol} more. Annoying, and useful. | Plain SOL beat your trades by about {vsSol}. The walk was the better strategy. |
| st-night (121) | long | {nightPct} of your trades landed between midnight and 5 am UTC. Night owl energy. | {nightPct} of your trades happened after midnight UTC and before 5 am. Night owl. |
| gy-all-dead | "Brutal" | Every token you held has since gone quiet. Most meme coins fade. That is the game. | All {touched} tokens you held have stopped trading. A perfect, unlucky sweep. |
| gy-many (96) | long | {deadCount} tokens you held have stopped trading. Small tokens are hard on everyone. | {deadCount} of your {touched} tokens have stopped trading. Rest in peace. |
| gy-quick (93) | long | One token lasted {shortLife} from first trade to last. Short, bright, memorable. | A {shortLife} career: your shortest-lived token, first trade to last. |
| gy-longest | fine | Your longest-lived dead token traded for {longLife}. Gone, but not forgotten. | One of yours ran for {longLife} before it stopped trading. A good run. |
| pct-bottom (107) | "vibes" line, long | Lower half for {metricLabel} among {sampleSize} wallets we sampled. Here for the vibes. | Below the middle for {metricLabel} of {sampleSize} sampled wallets. Vibes: excellent. |
| pnl-break-even (101) | long | {swaps} trades and the scoreboard says zero. Finishing dead even takes effort. | {swaps} trades, zero net. You finished almost exactly even. |
| pnl-unrealized (98) | long | Most of this number is still on paper. It keeps moving until you sell. | Most of this result is tokens you have not sold, so it keeps moving. |
| pnl-big-loss (95) | long | The year cost about {loss} on paper. Plenty of wallets can say the same. | Behind by about {loss} on paper. Rough year, and you are still here. |
| loss-none (101) | long | No losing trade found. Either very good or very lucky. We will not ask. | Zero losing trades out of {swaps}. Frame this one. |
| totals-graduated (116) | long, jargon | {graduated} of your tokens grew up on pump.fun, a meme-coin launch site. You like them young. | {graduated} tokens you held left pump.fun, a meme-coin launch site, for the open market. |
| totals-zero-3 (107) | long | A quiet {period}. Come back after your first trade, or try the demo wallet. | Nothing to wrap yet. Paste a busier wallet or try the demo. |
| air-big (91) | "Free money alert" is slang | About {airdropValue} in free tokens landed in your wallet, priced the day they arrived. | Free tokens worth about {airdropValue} showed up unasked, valued on arrival day. |
| pnl-profit | assumes meme coins | You are ahead by about {profit}. Not a bad year to be here. | Up about {profit} for {period}, counting what you still hold. |

Also fix (not over length, but weak): `totals-huge-volume` ("steps/another country" metaphor is odd), `pct-top1` ("main character"). Replacements: "You moved {volume}. That is a lot of trading for one year." and "Top 1% of {sampleSize} wallets we sampled. A very good year."

Keep as is (strong): `cf-multiple` ("After you sold, {token} went up {multiple}. We checked twice."), `cf-early`, `gy-one`, `win-big-usd`.

Verification: a script filled placeholders with typical values and confirmed no A or B above exceeds 90 characters (0 over). The generated fallback pools (66) were not rewritten; they inherit the same tone rules.

## 5. Empty and edge copy

| Slide | Current | Proposed |
|---|---|---|
| No activity at all | Come back after your first trade | Nothing traded in 2026 yet. Try an example wallet to see the full story. |
| No price data for a token | We cannot say what happened next | We could not find prices for this token. We left it out. |
| No losing trade | (template loss-none) | Keep, plus a note "of {swaps} trades". |
| No dead tokens | check empty | No token you held has stopped trading. Lucky, or picky. |
| No airdrops | n/a | No free tokens landed in this wallet. |
| Percentile unavailable | placeholder refused | Ranking is off for this report. The rest still holds. |
| History capped at 5,000 | TRUNCATED_NOTICE | Showing the oldest 5,000 trades only, so some totals are lower than the real ones. |
| Partial data | PARTIAL_NOTICE | Some prices were missing, so a few numbers are left out. |
| Share off | SHARING_OFF_NOTICE | Sharing is off on this copy. You can still save the image. |
| Wallet connect failed | Could not connect | Could not connect. Try again, or paste an address instead. (keep) |

## 6. Error copy (every code the client can show)

Each row: a human sentence and one next step. Codes from `lib/api/errors.ts`; mapping in `lib/slides/report-client.ts:50-65`.

| Code | Current case | Proposed sentence | Next step |
|---|---|---|---|
| INVALID_ADDRESS | invalid-address | That does not look like a Solana wallet. Check for a missing or extra character. | Paste the address again. (Keep the EVM hint from `describeAddressError`: "That looks like an Ethereum address.") |
| INVALID_INPUT | invalid-address (wrong) | That request was not valid. | Reload the page and try again. |
| NOT_A_WALLET_TOKEN_ACCOUNT | not-a-wallet | That is a token's address, not a wallet. | Paste the wallet that holds it. |
| NOT_A_WALLET_PROGRAM | not-a-wallet | That is a program's address, not a wallet. | Paste a personal wallet address. |
| JOB_NOT_FOUND | unmapped | We lost track of that report. | Start it again from the landing page. |
| SHARE_NOT_FOUND | unknown (wrong) | We could not find that card. It may be old or mistyped. | Make your own at the home page. |
| REPORT_NOT_READY | unmapped | Your report is still being built. | Wait a few seconds, it will appear. |
| RATE_LIMITED | rate-limit (blames provider) | Too many requests from your connection. | Retry in N seconds. |
| BUDGET_EXHAUSTED | budget | We have used up today's CoinGecko API calls. | Try the example wallet, or come back tomorrow. |
| WALLET_TOO_LARGE | too-large | This wallet has more activity than we can read in one go. | Try a smaller wallet or the example. |
| CACHE_UNAVAILABLE | custom | Sharing is off on this copy. | You can still save the card image. |
| JOBS_UNAVAILABLE | jobs-off (shrug) | New reports are off on this demo. | Open the example wallet. |
| INTERNAL_ERROR | unknown | Something went wrong on our side. | Try again in a minute. |
| STAGE_FAILED (job) | falls to unknown | One step of the report failed, usually a busy data source. | Try again in a minute. |
| Network failure (no response) | shows unknown | We could not reach the server. | Check your connection and retry. |

Gaps summary: INVALID_INPUT wrong copy, SHARE_NOT_FOUND and STAGE_FAILED fall to "unknown", RATE_LIMITED blames the provider, `missing-key` is unreachable, network failure has no own case, the EVM hint is lost, JOB_NOT_FOUND and REPORT_NOT_READY unmapped: 7 codes needing work.

## 7. Consistency

| Topic | Found | Decision |
|---|---|---|
| trade vs swap | slides say trade; card, metrics, README say swap | Say trade in all user copy. "Swap" only in technical docs. |
| wallet vs address | label "wallet address", placeholder "address" | Say wallet for the thing, address for the string you paste. |
| dead vs graveyard | "Dead" badge, graveyard label, "last active", "died" | Slide stays "Graveyard"; token state is "stopped trading". |
| year | "2026", "2026 so far" | Always calendar 2026 in UTC. Say UTC once per slide. |
| date format | "March 14", design "14 Apr", "Jan 1 to today" | "March 14" (add year only if not 2026). |
| money | `$1.2K` in code, `$182k` in design | `$1.2K`, capital K, cents only under $10. |
| short address | `...` vs `…` | `Ab3d…x9Qz` with the ellipsis character. |
| loss slide name | Toughest trade, Biggest loss, worst trade | "Toughest trade". |
| example link | "Try the demo" vs "Try an example wallet" | "Try an example wallet". |
| freebies vs airdrops | headline vs tiles | "Free tokens" in both. |
| ahead grammar | "ahead than" | "ahead of". |
| capitalization | Mixed title and sentence case in tiles | Sentence case everywhere. |

## 8. Attribution

Source of truth: `lib/content/attribution.ts` (`ATTRIBUTION_TEXT = "Powered by CoinGecko API"`, `ATTRIBUTION_PREFIX`, `ATTRIBUTION_URL`, `ATTRIBUTION_LOGO_SRC`, `ATTRIBUTION_LOGO_ALT`).

Code that imports it: `AttributionLink.tsx`, `Attribution.tsx`, `lib/card/model.ts`, `lib/card/render.tsx`, `app/s/[shareId]/opengraph-image.tsx`, `twitter-image.tsx`, `StoryShell.tsx:165`.

Literals in code: 0.

Literals elsewhere (4): `README.md:11`, `README.md:130`, `README.md:235`, `public/brand/README.md:8` (prose). Acceptable in prose, but they must be edited by hand if the constant changes.

Slides that show data: all of them carry the footer from the constant at `StoryShell.tsx:165`. The OG card renders it from `lib/card/render.tsx:155-161`. No gap found.

## 9. Voice guide (ten rules)

1. Tense: past for what happened ("You sold BONK on March 14"), present for what is true now ("It is still in your wallet"). Never predict.
2. Person: speak to "you" about the wallet owner, even when the wallet is someone else's ("Your year"). Use "we" only for what we checked or could not find.
3. Humor line: tease the market, never the person. A joke may name a decision, never a flaw. No advice, no "should have". If a loss is large, drop the joke and state it plain.
4. Dates: "March 14", full month, no year when it is 2026, year added otherwise. Say UTC once per slide, never "your time".
5. Numbers: `$842`, `$1.2K`, `$3.4M` (capital K and M, cents only under $10), thousands with a comma (`1,284`), multiples as `10x`, percentages as `Top 12%` (always name the sample).
6. Tokens: show the ticker as users know it ("BONK"), never the full mint address in prose. Use the address only in the drawer. Never call a token "garbage" or "trash".
7. Plain words: no jargon without a gloss. Use the glossary below. If a term has no plain word, explain it once in the sentence.
8. Provenance: every number says where it came from and how in one plain line. "Prices from CoinGecko API calls" never "credits".
9. Length: a punchline is under 90 characters after filling. One sentence, one idea, specific enough to screenshot.
10. Errors: say what happened, whose side it was, and one next step. No blame on the user or on partners we cannot confirm.

## 10. Glossary (jargon to plain word)

| Jargon | We say |
|---|---|
| swap | trade |
| mint (verb) | create a collectible (optional step only) |
| mint (address) | token address, shown only in the drawer |
| cNFT | collectible card (optional) |
| OHLCV | daily price history |
| cost basis | average price you paid |
| realized | locked in (you sold) |
| unrealized | on paper (you still hold) |
| PnL | profit or loss |
| percentile | Top N% of wallets we sampled |
| airdrop | free tokens |
| dead token | token that stopped trading |
| graduated (pump.fun) | moved from the pump.fun launch site to the open market |
| pump.fun | a meme-coin launch site |
| credits | API calls |
| on-chain | public blockchain data |
| wSOL | SOL (wrapped) |
| token account | a token's address, not a wallet |
| volume | money traded |
| TX, signature | transaction |
| long tail | (do not use in the product) |
| degen | (only in a direct quote) |
