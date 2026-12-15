# Solwrap

**Not another 2026 Wrapped.**

### Your Solana trades, priced. All of it yours.

Helius shows what you did. CoinGecko shows what it was worth, before and after. We join them, and you take the data
anywhere.

Everyone is building a 2026 Wrapped. Solwrap is the data layer under a Solana wallet's trading year: paste any wallet
(or a `name.sns`), or connect one, and get its year joined, priced and ready to take out.

- **Helius: what the wallet did.** Every swap: the token, the amount, the time.
- **CoinGecko: what it was worth.** Each token's price every day before and after the trade, long-tail pump.fun coins
  included (CoinGecko onchain token and pool OHLCV), and the day each token died.
- **Joined, they answer what neither API can alone:** what your sales cost you, how you did against just holding SOL,
  and when your tokens died ([why both APIs](#why-both-apis)).

- **Live app:** https://solwrap.chaosorder.dev (the same deployment also answers at https://solana-wrapped-rosy.vercel.app).
  What it is and why it is not another Wrapped, on one page: [https://solwrap.chaosorder.dev/why](https://solwrap.chaosorder.dev/why)
- **Demo:** <link> (silent with English captions; music is synthesized with ffmpeg for this video. Script:
  [docs/plans/demo-video-v5.md](docs/plans/demo-video-v5.md))
- Built for **Long Tail: a CoinGecko API Hackathon on Solana**, Consumer Apps track.

## Take it all out

The product is the data. Every wallet's year comes out as files you keep and an API any AI can query, with no
sign-up. [mihao's export page](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/export) (`/w/<address>/export`) lists each one with what it holds, and
"Download everything" bundles them in one zip with a README.txt naming each file's source. The links below are mihao's
year (`5FZf…ftiJ`).

| Take out | What it holds | mihao's |
|---|---|---|
| **Receipt** (Markdown or JSON) | Every number the deck states, next to its source endpoint, method and window, then what the report could not see (here: 60 of 161 tokens priced, history cut at 5,000 transactions) and a Data sources block | [page](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt) · [md](https://solwrap.chaosorder.dev/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) · [json](https://solwrap.chaosorder.dev/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ?format=json) |
| **Books** (JSON ledger, CSV) | Per token: swaps, volume, first and last activity, death date, status. Per day: swaps and SOL's price. The year's result against just holding SOL. Provenance for trades, prices and death dates | [page](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/books) · [ledger.json](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/books/ledger.json) · CSV on the export page |
| **Schema** | The receipt format, field by field | [receipt.v1.json](https://solwrap.chaosorder.dev/schema/receipt.v1.json) |
| **llms.txt** | How an AI should read all of the above | [llms.txt](https://solwrap.chaosorder.dev/llms.txt) |
| **MCP server** | Read-only tools `get_receipt`, `list_demo_wallets`, `explain_field`, `get_autopsy` over finished reports; it never builds a report or spends credits | `https://solwrap.chaosorder.dev/api/mcp` |

On the eight baked wallets the saved report kept swap counts and volume per token, not per-swap amounts, so the books
and the CSV leave what was paid and profit per token empty, and the books page says so.

**Ask any AI about it.** One command connects Claude to the MCP server:

```bash
claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp
```

Then ask "Why does 5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ's 2026 stop on November 13?". The `get_receipt` tool hands Claude the receipt, which
answers with its field: "Covers January 1 to November 13: we stop reading a wallet at 5,000 transactions.
(`truncated`)". Ask "how much did selling MIHAO early cost?" and the answer is `extras.counterfactuals[41].missedUsd`,
$9,671.54, a 12.20x peak 5 days after the November 10 sale. Any app that adds an MCP server by URL can use the same
URL. No MCP? [Download the receipt](https://solwrap.chaosorder.dev/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) and paste it into any assistant with
[the one-line prompt](#the-receipt-behind-every-number) first. Real, unedited Claude sessions about mihao's year:
[https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/ask](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/ask).

## The proof: one wallet's year, as a deck

The deck is one view of that data. It still opens on what this wallet's year was really about:

1. **The sale that cost it the most, with its chart.** mihao sold $864 of MIHAO on November 10, 5 days before it went
   12x, and left **$9,672** behind. The line is MIHAO's daily closes from the CoinGecko onchain API, from the sale to
   the peak. The same figure is `extras.counterfactuals[41].missedUsd` in the receipt.
2. **The tokens that died, with their dates.** 3 of its 25 most traded tokens stopped trading: PLTR (September 10,
   after 190 days), CHIMP (October 1, after 149) and MANDO (November 4, after 2). The books carry the same dates.
3. **Head to head.** [mihao against FKey](https://solwrap.chaosorder.dev/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND)
   ends 5 rounds to 1: 640 swaps against 24, $68,315 moved against $1,199, and $9,672 left on the table against $0.
   Pick a sample opponent or paste any address or `name.sns`, then "Send the duel" or post it on X.

Every dollar is a CoinGecko price. The wallet's activity comes from Helius.

| | | |
|---|---|---|
| ![mihao's What if screen: $9,672 left behind by selling too early. "You sold $864 of MIHAO on November 10, 5 days before it rose another 12x." A chart of daily closes from the sale on November 10 to the 12x peak on November 15, labelled "Daily closes from the CoinGecko onchain API"](docs/media/final/what-if-375.jpg) | ![mihao's graveyard screen: 3 of 25 stopped trading, of your 25 most traded. Three headstones: PLTR dead after 190 days, September 10; CHIMP dead after 149 days, October 1; MANDO dead after 2 days, November 4](docs/media/final/graveyard-375.jpg) | ![Head to head on a phone: mihao (5FZf…ftiJ, The One That Got Away, winner) against FKey (FKey…C4ND, The Token Tourist), 5:1. Rounds: 640 swaps vs 24, 62 active days vs 4, $68,315 vs $1,199 moved, +$4,552 vs −$355 made. Buttons: Send the duel, Post on X, Try another opponent, See your own year](docs/media/final/vs-mihao-fkey-390.jpg) |
| ![mihao's receipt on a phone: "Your year, line by line", wallet 5FZf…ftiJ, January 1 to November 13 2026, prices from CoinGecko daily closes, trades from Helius, 60 of 161 tokens priced, history ends November 13 at the 5,000-transaction cap](docs/media/final/receipt-mihao-390.jpg) | ![mihao's books on a phone: Download the ledger (JSON); a note that the saved wrap kept swap counts, volume and death dates but not what was paid or got back; most traded MIHAO 50 swaps $12,565, ANAKIN 48 swaps $7,035](docs/media/final/books-mihao-390.jpg) | |

The What if and graveyard screens were captured at 375 px from a local build of `dev` (63fad61); the duel, receipt and
books at 390 px on production (`main` a678c18), all on 2026-12-15.

## Try it with no keys

Eight real wallets, baked by the real pipeline (four on 2026-12-04, four heavy traders on 2026-12-15), open instantly
on the live app or a fresh clone:

| Wallet | What its deck shows |
|---|---|
| [mihao `5FZf…ftiJ`](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) | Start here. It sold part of MIHAO on November 10, 5 days before a 12x, and left $9,672 behind. 3 of its 25 most traded tokens are dead (PLTR, CHIMP, MANDO). Also 94 trades on its busiest day and a 14x best trade. Its history stops on November 13 at the 5,000-transaction cap, and the deck says so. |
| [FKey `FKey…c4ND`](https://solwrap.chaosorder.dev/w/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND) | A small year ($1,199 moved): $77.53 saved by selling ÜBERCAT before a fall, 3 of 10 tokens dead, a $59 worst trade. |
| [28K7 `28K7…RV8K`](https://solwrap.chaosorder.dev/w/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K) | The most dead tokens of the eight: 5 of 12. $339 saved by selling before a fall, a 3.6x best trade. |
| [HfzG `HfzG…YgMS`](https://solwrap.chaosorder.dev/w/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS) | A thin wallet: 11 trades, one token. A 10-screen deck with what it still holds ($116) and SOL's worst day. |
| [6rq8 `6rq8…cMhe`](https://solwrap.chaosorder.dev/w/6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe) | The heaviest: 2,677 trades over the whole of 2026. It sold $832 of ZCAT on August 31, 6 days before it went 1067x, and left $887,043 behind. Best trade: PUNCH, 167x, +$184.3K. Still about $190K ahead of just holding SOL. |
| [3YNc `3YNc…BB3N`](https://solwrap.chaosorder.dev/w/3YNcxtK6X1yfRRtrvXNeUgit2dNLg3qziWn6ikSrBB3N) | It sold TESTICLE 7 days before it went 40x ($123,407 left behind). $2.4M moved, and holding SOL would have left it about $87K better off. |
| [HEHu `HEHu…pmpb`](https://solwrap.chaosorder.dev/w/HEHuAEtncBvNrojE3UBUpnWN8R6UWfqBTbra8vjXpmpb) | 1,304 trades and a full graveyard: 4 of its 25 most traded tokens are dead (PMPR, LOLA, ADHD, CRASHOUT). One early sale left $5,266 behind. |
| [5anm `5anm…CG6J`](https://solwrap.chaosorder.dev/w/5anmkDHciDB9uVfMVNy1pckYyow3pe7wyhV5bWzwCG6J) | It sold MOGZ on October 28, before it fell 98%, and saved $2,139. About $3,945 ahead of just holding SOL. |

A deploy with one API key, or none, serves these eight (deck, receipt, books, head to head) with zero provider calls.
Try the heavyweights head to head:
[6rq8 vs 3YNc](https://solwrap.chaosorder.dev/vs/6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe/3YNcxtK6X1yfRRtrvXNeUgit2dNLg3qziWn6ikSrBB3N),
the same type of trader with opposite years.

## Run it

Node.js 24 and pnpm 11. No keys are needed for the eight wallets above.

```bash
pnpm install
cp .env.example .env     # add both API keys only to read new wallets
pnpm dev                 # http://localhost:3000
```

Any other address needs `COINGECKO_API_KEY` and `HELIUS_API_KEY` (see [Configuration](#configuration)).

## Where to look

Swap `<address>` for any wallet with a finished report (the eight above always have one).

| Surface | What it is |
|---|---|
| `/w/<address>` | The deck. Tap, swipe or use the arrow keys; one press moves on. `?still=1` shows every screen settled, for screenshots. |
| [`/vs/<a>/<b>`](https://solwrap.chaosorder.dev/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND) | Head to head: two wallets, up to 8 rounds, the same prices. The link is mihao against FKey. `/vs` alone lets you pick a sample opponent or paste any address or `name.sns`. |
| [`/autopsy`](https://solwrap.chaosorder.dev/autopsy) | 12 Solana tokens that stopped trading, found through our demo wallets, under one stated rule: real peaks first, and what was left out below the table. The data as JSON, with its schema. |
| [`/w/<address>/receipt`](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt) | The proof: the year as one page, each number next to its source, method and window. See [The receipt behind every number](#the-receipt-behind-every-number) for the download, the schema, `llms.txt` and the MCP server. |
| [`/w/<address>/books`](https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/books) | Per-token books, exported as `/w/<address>/books/ledger.json`. On the baked wallets the saved report keeps no per-swap amount or price, so the page says in one sentence that it cannot show bought, sold, PnL or held, then lists what the report did keep: the most traded tokens (swaps, volume), the graveyard (first traded, died) and any other token it names. A full ledger (`LEDGER_V1=1` runs) adds the sortable table with those columns. |

---

Below: [How CoinGecko API is used](#how-coingecko-api-is-used) · [How Solana is used](#how-solana-is-used) ·
[Why both APIs](#why-both-apis) · [The deck](#the-deck) · [Head to head](#head-to-head) ·
[The receipt behind every number](#the-receipt-behind-every-number) · [Configuration](#configuration) ·
[What's new since Dec 1](#whats-new-since-dec-1) · [Honesty and provenance](#honesty-and-provenance) ·
[Percentile method](#percentile-method) · [Security posture](#security-posture) · [How to test](#how-to-test) ·
[Limits](#limits) · [Attribution](#attribution)

## How CoinGecko API is used

**The long tail is the point.** A Solana trader's year is full of long-tail tokens: pump.fun launches, meme coins
that lived for a few weeks. Such a token often has no CoinGecko coin page (`coingecko_coin_id: null`), and
nothing under `coins/*`. The app does not need one. Every token is priced and dated by its mint from CoinGecko's
onchain OHLCV (`onchain/networks/solana/tokens/{mint}/ohlcv/day`, USD daily candles). That covers every trade's
value, every sale looked at again, and every graveyard death date. Before a pump.fun token graduates there are no
token candles, so for those earlier trade days the app reads the token's launch pool
(`onchain/networks/solana/tokens/{mint}/pools`, then `onchain/networks/solana/pools/{pool}/ohlcv/day`). Those days
are labelled "CoinGecko onchain · pool OHLCV daily close" and never replace a token-candle day.

**The What if chart is those daily closes.** The What if screen plots the token's daily closes from
`onchain/networks/solana/tokens/{mint}/ohlcv/day` (USD, `include_inactive_source=true`, one page ending the day after
the window). The window runs from 10 days before the sale to the end of the look-ahead (the sale plus 30 days, or the
day before the report). A guard decides whether a chart is drawn at all: the stored series must reproduce the
figure on the screen. On a missed sale, the highest close (days under $100 of volume excluded) must fall on the
stated peak day, and when the sale price is stored, peak ÷ sale price must equal the multiple within 0.5%. On a
dodged sale, the lowest close must fall on the low day and match the drop. Otherwise no chart is drawn. Tests:
`tests/lib/slides/regret-chart.test.ts` ("seriesMatchesCounterfactual (the honesty guard)"; a tampered series
yields no chart). Five of the eight baked wallets carry the chart: mihao (MIHAO, 34 daily closes), 6rq8 (ZCAT),
3YNc (TESTICLE), HEHu and 5anm (MOGZ, a dodged sale). FKey and 28K7 show the screen without one, and HfzG has no What if.

**Honest limits, stated where they apply:**
- Each wallet prices at most 60 tokens (`MAX_PRICED_MINTS`), its most valuable, to protect the shared call budget.
  mihao traded 161, so its receipt page says "60 of 161 tokens priced" and how many were not looked up.
- A new wallet's history stops at 5,000 transactions (`HISTORY_TX_CAP`). mihao hits it, so its report covers
  January 1 to November 13, and the deck, the receipt and every window say so.
- Prices are daily closes, not the exact swap price.

Plan: **Analyst**. Base URL `https://pro-api.coingecko.com/api/v3`. All calls are in `lib/clients/coingecko.ts`,
behind a server-only fetch wrapper that counts calls (`lib/clients/fetch-with-budget.ts`).

| Endpoint | What it is for |
|---|---|
| `onchain/networks/solana/tokens/{mint}/ohlcv/day` | Each token's daily close: the value of every swap, the later highs and lows behind a sale looked at again, the What if chart, and the last day a token had real volume (its death date). About 183 candles per call, paged with `before_timestamp`. Dead tokens need `include_inactive_source=true` or the endpoint returns 404. |
| `onchain/networks/solana/tokens/{mint}/pools` and `onchain/networks/solana/pools/{pool}/ohlcv/day` | The launch pool's daily candles, for the trade days before a pump.fun token graduated. |
| `onchain/networks/solana/tokens/{mint}/info` | Name, symbol, image and `launchpad_details` (pump.fun graduation). Capped at 12 lookups per report. |
| `onchain/simple/networks/solana/token_price/{mints}` | Today's price of what is still held, 100 mints per call. A dead token returns `null` and is shown as dead. |
| `coins/solana/market_chart/range` | SOL in USD for each day of 2026, one call. Values SOL legs, fees and the "against just holding SOL" comparison. |
| `onchain/networks/solana/tokens/{mint}/top_traders` | The peer comparison on a best trade, only when the wallet has a winning trade. |
| `onchain/wallets/{address}/balances` | Holdings, only for thin or mostly unrealized wallets. |
| `onchain/networks/solana/wallets/{address}/trades` | Used by the percentile sampler script (`scripts/sample-wallets.ts`) and by `pnpm compare:coverage`, both run by hand. The report itself does not call it (see [Why both APIs](#why-both-apis)). |

The full audit, with which code calls each endpoint and real per-wallet call counts, is in
[docs/research/coingecko-endpoint-audit.md](docs/research/coingecko-endpoint-audit.md). The client also has
`coins/{id}/market_chart/range`, but nothing outside its tests calls it: every token is priced from onchain OHLCV.

**Calls per report.** Source: `calls` in `fixtures/report/*.meta.json`.

| Wallet | Baked | CoinGecko calls | Helius calls |
|---|---|---|---|
| mihao `5FZf` (cut at 5,000 transactions) | 2026-12-04 | 136 | 52 |
| 28K7 | 2026-12-04 | 34 | 18 |
| FKey | 2026-12-04 | 25 | 17 |
| HfzG | 2026-12-04 | 6 | 16 |
| 6rq8 (13,985 transactions) | 2026-12-15 | 134 | 145 |
| 3YNc | 2026-12-15 | 156 | 54 |
| HEHu | 2026-12-15 | 165 | 74 |
| 5anm | 2026-12-15 | 123 | 135 |

The four heavy wallets were baked with `BUSY_WALLET_TX_CAP=15000`, so each covers the whole year and none is cut.
Cost grows with the number of distinct tokens, up to the 60-token limit.

**Budget.** The app counts its own CoinGecko calls (the API sends no credit headers). The default daily breaker
is 5,000 calls (`DAILY_COINGECKO_CALL_BUDGET`), and 1,000 per day are held back for judging week, which starts
2026-12-15 00:00 UTC (`JUDGING_WEEK_RESERVE`, `JUDGING_WEEK_START_MS` in `lib/report/constants.ts`). When the
breaker trips, new wallets get a "budget exhausted" message. Baked wallets are not affected.

**A sale looked at again (What if).** It covers missed and dodged sales, and both look at the 30 days after the
sale (`CF_WINDOW_DAYS`), using daily closes (`lib/report/pricing/counterfactual.ts`).
- *Missed*: after you sold, the highest close in the next 30 days was at least 1.2 times your sale price and the
  gap was worth at least $50 on what you sold.
- *Dodged*: after you sold, the price never closed above your sale price, and then either the token stopped
  trading (no day with $100 of volume in the window) or the last close was half your sale price or lower. The
  amount shown is what you would have lost by holding.
- Sales under $25, sales less than 7 days old, and tokens with no price history are skipped. On onchain candles,
  days under the volume floor cannot set the peak.
- mihao, 6rq8, 3YNc and HEHu show a missed sale. FKey, 28K7 and 5anm show a dodged one. HfzG has no sale to look at,
  so its deck has no What if screen.

**Head to head** reads the same finished reports, so every dollar in a round is the CoinGecko price described above.
It makes no extra CoinGecko calls: a pair of baked wallets costs nothing, and a new wallet costs what its own report
costs.

**For AI assistants.** The MCP server (`/api/mcp`) hands the same CoinGecko-sourced receipt and token-death data to AI
assistants, with each number's endpoint and window, and never calls the API itself.

**Cost basis.** Moving average, not FIFO. Each swap is priced from the day's candle of the token you got or gave;
SOL legs use the SOL price of that day. "Held SOL" compares each buy with holding SOL from that day until you sold.

## How Solana is used

- **Wallet connect.** "Connect wallet" opens a picker that lists every Solana wallet your browser has registered
  through Wallet Standard (name and icon from the wallet itself), plus Phantom, Solflare, Backpack, Glow and Nightly
  with install links. On a phone, Phantom and Solflare open this page in their in-app browser
  (`lib/solana/wallet/deeplinks.ts`). It is built on `@wallet-standard/app` and `@solana/kit` (`components/wallet/`,
  `lib/solana/wallet/catalog.ts`). Connecting only shares your public address; a signature is asked for only when
  you press the devnet mint button.
- **Paste an address, read-only.** Any valid Solana address works (`lib/solana/address.ts`), so a judge with no
  wallet can try any public address. A token account or a program address is rejected with a plain message, and an
  account that never existed counts as an empty wallet.
- **Wallet names (SNS).** Type `name.sns` instead of an address. The app resolves it to the owner's wallet on the
  server (Solana Name Service accounts read over plain RPC, no SDK: `lib/solana/sns.ts`) and opens that wallet's
  year. SNS moved existing `.sol` names to `.sns` in 2026, so a typed `.sol` is looked up as its `.sns` twin and the
  page says so. Name reads use `HELIUS_API_KEY` when it is set and the public mainnet RPC otherwise, so names work
  on a fresh clone without keys.
- **Primary name.** When a wallet has set an SNS primary name, the first screen and the share card show it next to
  the short address (on the card, in its place). Display only: it never changes a number and the deck never waits
  for it.
- **Helius for the transaction list.** `getTransactionsForAddress` returns the wallet's 2026 history, and
  `POST /v1/parsed-events/transactions` adds the swap protocol label (Jupiter, pump.fun, pump.fun AMM) and hop
  counts. Amounts come from the transaction's balance changes, not from the parsed events. The cap is 5,000
  transactions per wallet, oldest first (`HISTORY_TX_CAP`). `BUSY_WALLET_TX_CAP` can raise it to at most 15,000
  (`MAX_HISTORY_TX_CAP`, decision D-091). A wallet with more is marked `truncated`, the report ends where the cap
  does, and the slides say so. mihao is such a wallet.
- **Devnet mint of your card.** A user-signed Metaplex Core `CreateV1` on **devnet only**
  (`docs/research/cnft-spike.md`). The instruction is encoded by hand in `lib/solana/mint/core.ts` (no Metaplex SDK
  in the bundle; the byte layout is pinned by `tests/lib/solana/mint/core.test.ts`). A fresh asset key is generated
  in the browser and signs once; the connected wallet pays and owns the asset. The asset's URI is
  `/api/mint/{shareId}/metadata`, JSON built from the same card model as the share image. The flow
  (`lib/solana/mint/flow.ts`) checks the devnet balance first (0.004 SOL), asks the wallet through the
  `solana:signTransaction` feature for `solana:devnet`, sends, confirms, and links the asset and the transaction on
  Solana Explorer. Nothing touches mainnet.
- **Recorded end to end on devnet** on 2026-12-15 from the live site, through the app's own flow (picker → connect →
  mihao's last screen → More → "Mint it on devnet" → the wallet signs → devnet confirms):
  [asset `HAgi…Fzek`](https://explorer.solana.com/address/HAgixuVgw4A7V55Aa3mVbVg4P361Ce2ULX2UNsydFzek?cluster=devnet),
  [transaction](https://explorer.solana.com/tx/45CJhtAdanUdPkbuCE4bJihpvWKVxAnZbE1ugUQ44xL84dcKxxgy8sf44MyxcvJyPFetHyvK7gn4VRDSBRJb6udC?cluster=devnet).
  It cost about 0.0023 devnet SOL, fee included. The asset's metadata link points at the live site, so Explorer shows
  its name and image ("Solana Wrapped 2026 · 12x"). The signing wallet in that run was a test Wallet Standard wallet
  in an automated browser, not Phantom.
- **Try the mint.** Switch Phantom to Testnet Mode (Settings, Developer Settings) on Solana devnet, get free devnet
  SOL at https://faucet.solana.com, open your deck, connect, then on the last screen open More and press "Mint it on devnet".

## Why both APIs

CoinGecko's wallet trades endpoint is the obvious source for a trade list, and we measured it. On the two wallets
compared, every swap CoinGecko listed was also in the Helius list, but CoinGecko left out some that Helius found:
1 of FKey's 15 swaps and 22 of 28K7's 55
(`docs/research/evidence/coverage.md`, generated by `pnpm compare:coverage <wallet...>`, which spends credits on a
new wallet). All the swaps on both wallets are pump.fun swaps (the bonding curve or its AMM), so this measures
pump.fun coverage only; other venues are not in the sample. So Helius builds the trade list and CoinGecko prices
everything. The probe numbers, and a ranked list of 11 requests that would let CoinGecko alone do the job, are in
[docs/research/why-both.md](docs/research/why-both.md).

## The deck

The deck opens on the finding. After a one-question guess (often "how much did selling X early cost you?"), the next
screen shows what that sale really cost or saved, then the tokens that died. Only then come the rest of the year, who
you were as a trader, and your card (decision D-093). A screen with no data is skipped, with a floor of 10 when the
data allows it. The eight baked decks, counted from the real view model (`lib/slides/view-model.ts`) and pinned by
`tests/lib/slides/deck-real.test.ts`:

| Wallet | Screens |
|---|---|
| mihao (12) | Your year · Quick guess · What if? · The graveyard · In numbers · Your busiest day · Your rhythm · Your top five · SOL's year · Best and toughest trades · Your type · Your card |
| FKey, 28K7 (12 each) | The same, with "Where it started" (your first swap) in place of "Your busiest day" |
| HfzG (10) | Your year · Quick guess · In numbers · Where it started · Your rhythm · What you still hold · SOL's year · SOL's worst day · Your type · Your card |
| 6rq8 (14) | mihao's order, plus its NFTs and a ticker of small facts before SOL's year |
| HEHu (13) | mihao's order, plus its NFTs |
| 3YNc, 5anm (12 each) | mihao's order with no graveyard, plus their NFTs |

"What if?" shows a sale followed by a climb (missed) or a fall (dodged), then the result against just holding SOL.
Other screens (your longest hold, fees, dead on arrival, tokens still alive) fill in only for a wallet whose data has
them. In development, `/dev/screens?at=<key>` shows them with labelled sample data.

- **One press moves on.** A tap, swipe, Space, Enter or the arrow keys move through the story; nothing waits on an
  animation, and hero numbers never count up: they appear at their final value. The quick guess waits for your answer.
  Reduced-motion settings are respected, and `?still=1` shows every screen settled, for screenshots and captures
  (decision D-094).
- **Share a year.** The last screen's Share button sends the card image (or its link) through your phone's share
  sheet. Post on X drafts a post with the card's own numbers. Challenge a friend opens a head to head. On a missed
  sale the card leads with the dollars: "$9,672 / left behind / Sold part of MIHAO 5 days before it went 12x."
  (decision D-095).
- **Links unfurl.** A pasted `/w/<address>` or `/s/<id>` link shows that wallet's card as its preview. No wallet
  connection is needed to view or share it, and opening a link never starts a new analysis.
- **Keep it on-chain.** Under the share card, a connected wallet can mint its card as a Metaplex Core asset on
  **devnet**. You sign; the app never holds a key. See [How Solana is used](#how-solana-is-used).

One more screen, "How you compare", would rank a wallet against a sample of other wallets. It is **hidden**, so no rank
appears anywhere in the app. See [Percentile method](#percentile-method).

## Head to head

`/vs/<a>/<b>` puts two wallets side by side for up to 8 rounds: swaps, active days, volume, the year's result, against
holding SOL, best trade, the graveyard, and money left on the table. A round the data cannot answer is left out.
Pick a sample opponent or paste any address or `name.sns`. Each round hands out an award to the winner and, where it
is true of them, a roast to the other side ("Exit Liquidity" only for a year in the red, "Biggest Fumble"). "Send
the duel" shares the score and both labels.

Every figure comes from each wallet's own reconciled deck figures (`versusReport`), so the duel never shows a number
the deck does not. Activity comes from Helius; every dollar is priced with CoinGecko (onchain OHLCV, SOL
`market_chart`).

## The receipt behind every number

The deck is the product; the receipt is the proof. Every finished report has a receipt page,
`/w/<address>/receipt` (`?lang=es` for Spanish). It shows the year screen by screen, each number next to its source,
method and window. It ends with a **Data sources** block that names each CoinGecko and Helius endpoint used for that
wallet and the counts it produced, with the report field each count comes from.

| Surface | What it is |
|---|---|
| [`/api/receipt/<address>?format=md\|json`](https://solwrap.chaosorder.dev/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) | The same receipt as a download: Markdown (default, for people and chat assistants) or JSON (for programs). |
| [`public/schema/receipt.v1.json`](public/schema/receipt.v1.json) | JSON Schema for the JSON receipt, served at `/schema/receipt.v1.json`. Its first field is always `"receipt": 1`. |
| [`public/llms.txt`](public/llms.txt) | What the site is and how an AI agent should read a receipt, served at `/llms.txt`. |
| MCP server, `/api/mcp` | Ask Claude about any finished report: `claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp`. Read-only tools `get_receipt`, `list_demo_wallets`, `explain_field`, `get_autopsy`. It never builds a report or spends credits. |

```bash
curl -OJ http://localhost:3000/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ               # receipt-5FZf-ftiJ.md
curl -OJ "http://localhost:3000/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ?format=json"  # receipt-5FZf-ftiJ.json
```

Paste the file into any AI assistant with this line first:

> Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing.

The wording and six starter questions live in `lib/receipt/prompt.ts`. The receipt reads finished reports only and
never fetches data: one of the eight baked wallets, or a report built in the last 7 days. Past that it answers `404`
with `RECEIPT_EXPIRED` ("This report expired; reopen your year."), and opening the wallet again rebuilds it. The same
report always gives the same bytes. The full format: [docs/specs/receipt-v1.md](docs/specs/receipt-v1.md).

## Configuration

Prerequisites: Node.js 24 (built and tested on 24.21.0; the repo sets no `engines` field) and pnpm 11
(`package.json` pins `pnpm@11.24.0`; `corepack enable` or `npm i -g pnpm@11.24.0` installs it). For a production
build use `pnpm build && pnpm start`; `PORT=3100 pnpm dev` picks another port. `.env.example` lists these names
(never commit `.env`; it is gitignored):

| Variable | Needed? | What it does |
|---|---|---|
| `COINGECKO_API_KEY` | Required for a new wallet | CoinGecko Pro key, sent as `x-cg-pro-api-key`. Analyst plan. |
| `HELIUS_API_KEY` | Required for a new wallet | The wallet's transaction list and parsed swaps. Also used for SNS name reads when set. |
| `NEXT_PUBLIC_SITE_URL` | Optional locally | Public base URL for share links. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional locally | Either pair turns on the Upstash Redis cache. Locally the file cache is the default. |
| `START_LIMIT_PER_HOUR`, `STEP_LIMIT_PER_HOUR` | Optional | Per-IP limits (defaults 10 and 120). |
| `DAILY_COINGECKO_CALL_BUDGET`, `JUDGING_WEEK_RESERVE` | Optional | CoinGecko daily breaker (defaults 5000 and 1000). |
| `DAILY_HELIUS_CALL_BUDGET` | Optional | Helius daily breaker (default 2000). |
| `BUSY_WALLET_TX_CAP` | Optional | Raises the per-wallet transaction cap for new reports, 5,000 to 15,000. Unset keeps 5,000. |
| `DEMO_WALLETS` | Optional | Comma-separated addresses to serve from baked reports **in addition to** the demo pool in `lib/report/demo-pool.ts` (the eight wallets above, always served). Unset or empty adds none. |
| `SMOKE_ADDRESS`, `SMOKE_LIVE` | Only for `pnpm smoke` | See "How to test". |

**The eight baked wallets** are the demo pool in `lib/report/demo-pool.ts`, committed in `fixtures/report/` and
served with or without `DEMO_WALLETS`. A request for one is answered from its committed report before any key is
checked (`app/api/report/start/route.ts`), so a deploy with one key or none still serves them, receipts and books
included, with no provider calls. The landing's "Surprise me" opens one at random. All eight were produced by the
real pipeline (live CoinGecko and Helius): four re-baked on 2026-12-04 and four heavy traders baked on 2026-12-15
(`bakedAt` in each meta file). Each wallet's `fixtures/report/<address>.meta.json` records its calls. To add a wallet
to the pool, bake it (`pnpm demo:bake --out <dir> --promote <address>`, needs both keys) and add an entry with its
persona and a one-line label to `DEMO_POOL`; `tests/lib/report/demo-pool.test.ts` checks the label against the deck.

**Any other address** needs both keys. A missing key is answered with its own message before any job starts. A
wallet with no 2026 activity gets a plain "nothing to show" page.

`?demo=1` works only under `pnpm dev`. It shows a synthetic deck labelled "Demo data, not a real wallet". Production
never serves it.

**Helius key for judges running their own copy.** Helius lists a Free plan at $0 per month with 1M credits per
month, 10 RPC requests per second, 2 per second for DAS and 2 per second for Enhanced APIs, and "Parsed Events"
included at 10 credits per request. Source: https://www.helius.dev/docs/billing/plans-and-rate-limits, read
2026-12-01. Whether `getTransactionsForAddress` and `POST /v1/parsed-events/transactions` run on the Free plan:
**not confirmed.** The docs page for `getTransactionsForAddress` (https://www.helius.dev/docs/rpc/gettransactionsforaddress)
states its credit cost (10 credits per 100 full transactions) but names no plans. If a Free key is refused on that
method, use the eight baked wallets above. We have not yet run a full report on a Free key.

## What's new since Dec 1

The hackathon accepts only work done during the build window, which opened on December 1, 2026. An existing
project could enter only with a clearly separate new feature, described in its README.

Solwrap (repository `solana-wrapped`) is not an existing project with a new feature added. All of it was built in the window: the first
commit is dated December 1, 2026, and the git history shows every change since. Nothing was carried over from
earlier projects. The one thing taken from another project on the same machine is the list of library versions
(decision D-007), chosen because that set was known to install cleanly. No code came with it.

That covers everything in this README: the deck, the What if chart, the graveyard, head to head, wallet names, the
devnet mint, the receipt (page, download, schema, `llms.txt` and the MCP server), the books page and the Autopsy.

## Honesty and provenance

- Every number carries its endpoint, cost-basis method and window in the Method drawer on each slide. Windows start
  on 2026-01-01 UTC and end on the report date, or earlier when the transaction cap applies.
- **What is stored, and for how long.** A finished report is kept 7 days (`REPORT_TTL_SECONDS`) and a job record 24
  hours (`JOB_TTL_SECONDS`). A share payload (sanitized) is kept 90 days (`SHARE_TTL_SECONDS`).
  Per-token price pages are cached per token and day. Rate-limit and breaker counters expire after an hour
  and 48 hours.
- **Where it is approximate.** A graduated pump.fun token's trade days before graduation are priced from its launch
  pool when CoinGecko has that pool's candles; otherwise they are shown with a label and left out of the numbers. Prices are
  daily candles, not the exact swap price. Multi-hop swaps are merged into one event. A token CoinGecko cannot
  price is left out of money totals and labelled. When a cap applies the report says "truncated".
- **A chart is drawn only when it matches the number.** The What if chart must reproduce the stated peak (or low)
  and multiple from its own stored closes, or no chart is shown (see
  [How CoinGecko API is used](#how-coingecko-api-is-used)).
- **A token you traded after its death date is not dead for you.** If the wallet traded a token after its last $100
  day in CoinGecko's candles, the deck leaves it out of the graveyard instead of claiming it stopped trading
  (`lib/report/consistency.ts`). The Autopsy applies the same rule ("traded by a demo wallet after its death date").
  Example: mihao sold DOOD on May 5, two days after its last $100 day, so neither mihao's graveyard nor the Autopsy
  lists DOOD; mihao's graveyard shows 3 of 25.
- Baked reports are produced by the real pipeline on real wallets. Nothing in them is typed by hand.
- **Built during the hackathon.** The first commit is dated 2026-12-01. Nothing is reused from older projects
  beyond generic config.

## Percentile method

The "How you compare" slide would rank a wallet against a sample of other wallets. It is hidden, and no rank is
claimed anywhere in the app, README or card. Why:

- The sample is built from CoinGecko wallet trades on active pools (`scripts/sample-wallets.ts`). It started with
  527 probed wallets. Rules B1 to B3 dropped 218 as bots and 9 more were inactive. A freeze review then found that
  about three quarters of what remained were bot-like clusters, and D-036 added rule B4: drop a wallet whose average
  trade is under $1. That left **59 wallets**.
- The slide needs at least 100 wallets (`MIN_SAMPLE_SIZE`), so with 59 it hides itself, and so do its punchline and
  every "how you rank" sentence. It returns on its own if a larger sample passes the same rules.
- `data/percentile-sample.json` keeps sorted metric arrays and a hash of the sampled set, not addresses.

Full method, counts, constants and caveats: [docs/research/percentile-method.md](docs/research/percentile-method.md).

## Security posture

Provider keys are read only on the server (`server-only` clients); the browser never receives one. The only
signing path is the opt-in devnet mint: the user's own wallet signs in the browser, the server never sees a key,
and the RPC is devnet only (`connect-src` already allows `*.solana.com`). Every outbound provider call goes through
the budget-counting wrapper. Starts and steps are rate limited per IP per hour (10 and 120 by default), share
creation is limited to 30 per hour, and SNS lookups to 240 per IP per hour; a daily CoinGecko breaker (5,000) and a
Helius breaker (2,000) stop spend from a public URL, with a judging-week reserve. A report is a resumable job with a
65-second lease so two polls cannot spend the same calls twice. The app sends `Content-Security-Policy`
(frame-ancestors none, no objects, same-origin forms), `X-Frame-Options: DENY`, `X-Content-Type-Options`,
`Referrer-Policy` and `Permissions-Policy`. The review and what was fixed are in `docs/research/security-review.md`.
A scan of the tree, the full git history and production for leaked keys is in `docs/research/secret-scan-final.md`
(`bash scripts/secret-scan.sh`); it is rerun on the submitted commit.

## How to test

Run from the repo root. Typecheck and tests are separate gates, and tests do not typecheck.

```bash
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest run
pnpm lint
pnpm build
```

The dated results of each gate, with the commit they ran on, are in `docs/research/gates-log.md`. The suite has two
expected failures in `tests/lib/design/contrast.test.ts` (`it.fails`): they record colour pairs the design must
never use.

Checks against production, which start no live job and spend no credits:
- `pnpm smoke:prod` smoke-tests the deployed app.
- `pnpm check:prod-honesty` (`scripts/check-prod-honesty.sh`) checks three of the baked wallets (mihao, FKey and
  28K7) on production: no synthetic demo, no placeholder percentile, retention copy present.

Commands that call the real providers and spend credits (both keys needed):
- `SMOKE_LIVE=1 SMOKE_ADDRESS=<address> pnpm smoke`: a live smoke test. It skips without `SMOKE_LIVE=1`.
- `pnpm compare:coverage <wallet...>` regenerates the CoinGecko-versus-Helius table. Re-runs read a local cache.
- `pnpm demo:bake` re-bakes the baked wallets through the real pipeline.
- `pnpm name:fixtures` fills in the real token names for every mint in the baked reports through Helius `getAssetBatch`.

No credits: `pnpm demo:rerender` re-renders the baked punchline text offline with zero provider calls. Use it after a
copy or rounding change instead of a re-bake.

## Limits

- History stops at 5,000 transactions per wallet unless `BUSY_WALLET_TX_CAP` raises it (at most 15,000), so very busy
  wallets end early (mihao ends on November 13).
- Each wallet prices at most 60 tokens; the receipt page says how many were not looked up (mihao: 60 of 161).
- Prices are daily candles. Trades in tokens CoinGecko has no price history for are not valued.
- No rank is shown: the sample is 59 wallets and the floor is 100.
- New wallets need both API keys, and a free Helius key is untested.
- Wallet connect is verified in a real browser (Chromium): the picker lists Phantom, Solflare, Backpack, Glow and
  Nightly with install links, plus any wallet registered through Wallet Standard, and with a Wallet Standard test wallet
  both a refused and an accepted connection behave, and the connection carries into a deck. A devnet mint ran from production through the
  app's own flow: [asset `HAgixuVgw4A7V55Aa3mVbVg4P361Ce2ULX2UNsydFzek`](https://explorer.solana.com/address/HAgixuVgw4A7V55Aa3mVbVg4P361Ce2ULX2UNsydFzek?cluster=devnet).
  Not checked: the real Phantom, Solflare, Backpack, Glow or Nightly extensions, and any physical phone (including
  the in-app browser hand-off).
- The mint runs on devnet only and needs devnet SOL from a faucet.
- On the baked wallets the books page cannot show bought, sold, PnL or held: their saved reports keep no per-swap
  amount or price. The page says so at the top and shows only what the reports kept.
- Head to head only compares finished reports; a new wallet runs its own report first, and both need the API keys.
- The daily call breaker can stop new wallets; baked wallets always open.

## Optional: offline motion assets

Some screens can show a short looping clip of an iridescent object (`components/motion/MotionObject.tsx`). The clips
are made ahead of time by an offline script, never at runtime: `pnpm motion:pilot` runs a dry run that lists every
call and the estimate and spends nothing, and adding `--run` makes real calls. A real run needs `GEMINI_API_KEY` from
a Google project with billing on (named in `.env.example`, set it in your shell or `.env`, never commit it). The app
runs fully without it: a screen with no generated clip shows only its background art. Prices, models, the green-colour
check and the manifest are in `scripts/motion/README.md`.

## Attribution

Wherever CoinGecko data is shown, the app prints "Powered by CoinGecko API" next to the CoinGecko API logo, linked
to https://www.coingecko.com/en/api/. That covers every slide that shows data, the share card and the share
page. The text and URL live in one constant, `lib/content/attribution.ts` (decision D-015). The logo is the
unmodified lockup from the official brand kit (`public/brand/coingecko-api-lockup.svg`; rules in
`docs/research/coingecko-brand-kit.md`). Transactions: Helius.

## More docs

- [docs/research/why-both.md](docs/research/why-both.md): why CoinGecko plus Helius, with probe numbers.
- [docs/research/coingecko-endpoint-audit.md](docs/research/coingecko-endpoint-audit.md): every CoinGecko endpoint, its caller and real call counts.
- [docs/research/evidence/coverage.md](docs/research/evidence/coverage.md): the coverage comparison table.
- [docs/research/percentile-method.md](docs/research/percentile-method.md): how the sample was built and why the rank is hidden.
- [docs/research/security-review.md](docs/research/security-review.md) and [docs/research/secret-scan-final.md](docs/research/secret-scan-final.md).
- [docs/research/prod-honesty.md](docs/research/prod-honesty.md) and [docs/research/judge-review.md](docs/research/judge-review.md).
- [docs/research/cost-model.md](docs/research/cost-model.md) and [docs/research/gates-log.md](docs/research/gates-log.md).
- [docs/DECISIONS.md](docs/DECISIONS.md): every design decision, dated.
- [docs/design/](docs/design/): screens, style, card, motion.
- [docs/plans/](docs/plans/): the MVP plan and the finish map.
- [docs/specs/](docs/specs/): pricing, PnL, graveyard and percentile specs, and the receipt format ([receipt-v1.md](docs/specs/receipt-v1.md)).

## Licence

MIT, see [LICENSE](LICENSE).
