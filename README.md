# Solana Wrapped

Your 2026 on Solana, with receipts. Paste any wallet address and get a short deck: your trades, your best and
toughest trade, a graveyard of tokens that stopped trading with the day each one did, a sale looked at again (the
price climbed after you sold, or fell), and a share card. Every dollar is a CoinGecko daily price, and the whole
year downloads as a receipt that names the source of each number.

Built for **Long Tail: a CoinGecko API Hackathon on Solana**, Consumer Apps track. Prices, price history and token
facts come from the CoinGecko API; the wallet's transaction list comes from Helius.

- **Live app:** https://solana-wrapped-rosy.vercel.app
- **Demo:** <link> (script: [docs/plans/demo-video-v5.md](docs/plans/demo-video-v5.md))

## Try it with no keys

Four real wallets, baked by the real pipeline on 2026-12-04, open instantly on the live app or a fresh clone:

| Wallet | What it shows |
|---|---|
| [mihao `5FZf…ftiJ`](https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) | Start here. It sold part of MIHAO on November 10, five days before a 12x, and left $9,672 behind. Also: 94 trades on its busiest day, a 14x best trade, 3 of its 25 most traded tokens dead (PLTR, CHIMP, MANDO). History stops on November 13 at the 5,000-transaction cap, and the deck says so. |
| [FKey `FKey…c4ND`](https://solana-wrapped-rosy.vercel.app/w/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND) | A small year ($1,199 moved): 3 of 10 tokens dead, a $59 worst trade, $77.53 saved by selling before a fall. |
| [28K7 `28K7…RV8K`](https://solana-wrapped-rosy.vercel.app/w/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K) | The fullest graveyard: 5 of 12 tokens dead. A 3.6x best trade, $339 saved by selling before a fall. |
| [HfzG `HfzG…YgMS`](https://solana-wrapped-rosy.vercel.app/w/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS) | A thin wallet: 11 trades, one token. A 10-screen deck with what it still holds ($116) and SOL's worst day. |

A deploy with one API key, or none, serves these four (deck, receipt, books, head to head) with zero provider calls.

## Run it

Node.js 24 and pnpm 11. No keys are needed for the four wallets above.

```bash
pnpm install
cp .env.example .env     # add both API keys only to read new wallets
pnpm dev                 # http://localhost:3000
```

Any other address needs `COINGECKO_API_KEY` and `HELIUS_API_KEY` (see [Configuration](#configuration)).

## Where to look

Swap `<address>` for any wallet with a finished report (the four above always have one).

| Surface | What it is |
|---|---|
| `/w/<address>` | The deck. |
| [`/w/<address>/receipt`](https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt) | The year as one page, screen by screen, each number next to its source, method and window. `?lang=es` for Spanish. |
| [`/w/<address>/books`](https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/books) | Per-token books, exported as `/w/<address>/books/ledger.json`. On the four baked wallets the saved report keeps no per-swap amount or price, so the page says in one sentence that it cannot show bought, sold, PnL or held, then lists what the report did keep: the most-traded tokens (swaps, volume), the graveyard (first traded, died) and any other token it names. A full ledger (`LEDGER_V1=1` runs) adds the sortable table with those columns. |
| [`/api/receipt/<address>?format=md\|json`](https://solana-wrapped-rosy.vercel.app/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ) | The receipt as a download: Markdown (default) or JSON. Reads finished reports only, never calls a provider. |
| [`public/schema/receipt.v1.json`](public/schema/receipt.v1.json) | JSON Schema for the JSON receipt, served at `/schema/receipt.v1.json`. |
| [`public/llms.txt`](public/llms.txt) | What the site is and how an AI agent should read a receipt, served at `/llms.txt`. |
| [`/vs/<a>/<b>`](https://solana-wrapped-rosy.vercel.app/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND) | Head to head: two wallets, eight rounds, same prices. The link is mihao against FKey. |
| [`/autopsy`](https://solana-wrapped-rosy.vercel.app/autopsy) | 12 dead Solana tokens under one stated rule, with the data as JSON and its schema. |

---

Below: [How CoinGecko API is used](#how-coingecko-api-is-used) · [How Solana is used](#how-solana-is-used) ·
[Why both APIs](#why-both-apis) · [The deck](#the-deck) · [Take it with you](#take-it-with-you) ·
[Configuration](#configuration) · [What's new since Dec 1](#whats-new-since-dec-1) ·
[Honesty and provenance](#honesty-and-provenance) · [Percentile method](#percentile-method) ·
[Security posture](#security-posture) · [How to test](#how-to-test) · [Limits](#limits) · [Attribution](#attribution)

## How CoinGecko API is used

CoinGecko is the source of every price and every token death date. Plan: **Analyst**. Base URL
`https://pro-api.coingecko.com/api/v3`. All calls are in `lib/clients/coingecko.ts`, behind a server-only
fetch wrapper that counts calls (`lib/clients/fetch-with-budget.ts`).

| Endpoint | What it is for |
|---|---|
| `onchain/networks/solana/tokens/{mint}/ohlcv/day` | The price of each token on the day you traded it, the later highs and lows behind missed and dodged, and the last day a token had real volume (its death date). USD candles, about 183 per call, paged with `before_timestamp`. Dead tokens need `include_inactive_source=true` or the endpoint returns 404. |
| `onchain/networks/solana/tokens/{mint}/info` | Name, symbol, image and `launchpad_details` (pump.fun graduation). Capped at 12 lookups per report. |
| `onchain/simple/networks/solana/token_price/{mints}` | Current price of what you still hold, 100 mints per call. A dead token returns `null` and is shown as dead. |
| `coins/solana/market_chart/range` | SOL price in USD for each day of 2026, one call. Values SOL legs, fees and the "vs holding SOL" comparison. |
| `coins/{id}/market_chart/range` | Same shape, for tokens CoinGecko lists as a coin. |
| `onchain/networks/solana/wallets/{address}/trades` | Used by the percentile sampler script (`scripts/sample-wallets.ts`) and by `pnpm compare:coverage`, both run by hand. The report itself does not call it (see "Why both APIs"). |

The mint-to-coin-id lookup is `meta.base.coingecko_coin_id` on the OHLCV response.

**Calls per report.** The four baked reports cost 136 CoinGecko calls (mihao, 5,000 transactions), 34 (28K7), 25
(FKey) and 6 (HfzG), alongside 52, 18, 17 and 16 Helius calls. Source: `calls` in
`fixtures/report/*.meta.json`. Cost grows with the number of distinct tokens, and the app prices the top 60 by
value; a report that hits that limit says so on its slides.

**Budget.** The app counts its own CoinGecko calls (the API sends no credit headers). The default daily breaker
is 5,000 calls (`DAILY_COINGECKO_CALL_BUDGET`), and 1,000 per day are held back for judging week, which starts
2026-12-15 00:00 UTC (`JUDGING_WEEK_RESERVE`, `JUDGING_WEEK_START_MS` in `lib/report/constants.ts`). When the
breaker trips, new wallets get a "budget exhausted" message. Baked wallets are not affected.

**Missed and dodged.** Both are about a sale, and both look at the 30 days after it (`CF_WINDOW_DAYS`), using
daily closes (`lib/report/pricing/counterfactual.ts`).
- *Missed*: after you sold, the highest close in the next 30 days was at least 1.2 times your sale price and the
  gap was worth at least $50 on what you sold.
- *Dodged*: after you sold, the price never closed above your sale price, and then either the token stopped
  trading (no day with $100 of volume in the window) or the last close was half your sale price or lower. The
  amount shown is what you would have lost by holding.
- Sales under $25, sales less than 7 days old, and tokens with no price history are skipped. On onchain candles,
  days under the volume floor cannot set the peak.
- mihao shows a missed sale ($9,672). FKey and 28K7 show a dodged one ($77.53 and $339 saved). HfzG has no sale to
  look at, so its deck has no "What if?" screen.

**Head to head.** The versus page reads the same finished reports, so every dollar in a round (volume, the
year's result, against holding SOL, money left on the table) is the CoinGecko price described above. It makes no
extra CoinGecko calls: a pair of baked wallets costs nothing, and a new wallet costs what its own report costs.

**Cost basis.** Moving average, not FIFO. Each swap is priced from the day's candle of the token you got or gave;
SOL legs use the SOL price of that day. "Held SOL" compares each buy with holding SOL from that day until you sold.

## How Solana is used

- **Wallet connect.** `components/wallet/` uses Wallet Standard (`@wallet-standard/app`, `base`, `features`) on
  `@solana/kit`. It reads the public address, and asks for a signature only when you press the devnet mint button. On a phone without an
  extension, the landing links to open the page inside Phantom or Solflare (`lib/solana/wallet/deeplinks.ts`). A
  check with Phantom on a real device is not recorded yet. Where no wallet exists, paste the address.
- **Paste an address, read-only.** Any valid Solana address works (`lib/solana/address.ts`), so a judge with no
  wallet can try any public address. A token account or a program address is rejected with a plain message, and an
  account that never existed counts as an empty wallet.
- **Helius for the transaction list.** `getTransactionsForAddress` returns the wallet's 2026 history, and
  `POST /v1/parsed-events/transactions` adds the swap protocol label (Jupiter, pump.fun, pump.fun AMM) and hop
  counts. Amounts come from the transaction's balance changes, not from the parsed events. The cap is 5,000
  transactions per wallet, oldest first (`HISTORY_TX_CAP`); a wallet with more is marked `truncated`, the report
  ends where the cap does, and the slides say so. mihao is such a wallet.
- **Devnet mint of your card.** Shipped as the spike recommended (`docs/research/cnft-spike.md`): a user-signed
  Metaplex Core `CreateV1` on **devnet only**. The instruction is encoded by hand in `lib/solana/mint/core.ts`
  (no Metaplex SDK in the bundle; the byte layout is pinned by `tests/lib/solana/mint/core.test.ts`). A fresh asset
  key is generated in the browser and signs once; the connected wallet pays and owns the asset. The asset's URI is
  `/api/mint/{shareId}/metadata`, JSON built from the same card model as the share image. The flow
  (`lib/solana/mint/flow.ts`) checks the devnet balance first (0.004 SOL), asks the wallet through the
  `solana:signTransaction` feature for `solana:devnet`, sends, confirms, and links the asset and the transaction on
  Solana Explorer. Nothing touches mainnet.
- **Try the mint.** Switch Phantom to Testnet Mode (Settings, Developer Settings) on Solana devnet, get free devnet
  SOL at https://faucet.solana.com, open your deck, connect on the card screen and press "Mint it on devnet".

## Why both APIs

CoinGecko's wallet trades endpoint is the obvious source for a trade list, and we measured it. On the two wallets
compared, every swap CoinGecko listed was also in the Helius list, but CoinGecko left out some that Helius found:
1 of FKey's 15 swaps and 22 of 28K's 55
(`docs/research/evidence/coverage.md`, generated by `pnpm compare:coverage <wallet...>`, which spends credits on a
new wallet). All the swaps on both wallets are pump.fun swaps (the bonding curve or its AMM), so this measures
pump.fun coverage only; other venues are not in the sample. So Helius builds the trade list and CoinGecko prices
everything. The probe numbers, and a ranked list of 11 requests that would let CoinGecko alone do the job, are in
[docs/research/why-both.md](docs/research/why-both.md).

## The deck

The deck picks its screens from what the wallet's data can honestly fill, with a floor of 10 when the data allows
it; a screen with no data is skipped. The four baked decks, pinned by `tests/lib/slides/deck-real.test.ts` and
counted from the real view-model (`lib/slides/view-model.ts`):

| Wallet | Screens |
|---|---|
| mihao (12) | Your year · Quick guess · In numbers · Your busiest day · Your rhythm · Your top five · SOL's year · Best and toughest trades · The graveyard · What if? · Your type · Your card |
| FKey, 28K7 (12 each) | The same, with "Where it started" (your first swap) in place of "Your busiest day" |
| HfzG (10) | Your year · Quick guess · In numbers · Where it started · Your rhythm · What you still hold · SOL's year · SOL's worst day · Your type · Your card |

"What if?" shows a sale followed by a climb (missed: mihao) or a fall (dodged: FKey and 28K7), then the result
against just holding SOL. Other screens (your longest hold, fees, dead on arrival, tokens still alive, a few small
facts) fill in only for a wallet whose data has them; none of the baked decks shows them. In development,
`/dev/screens?at=<key>` shows them with labelled sample data. Spec: `docs/plans/wave-c.md` section 2.3.

One more screen, "How you compare", ranks a wallet against a sample of other wallets. It is **hidden** right now, so
no rank appears anywhere in the app. See [Percentile method](#percentile-method).

Captures at 375 px: the landing (2026-12-14; its tagline has changed since) and mihao's receipt
page in English and Spanish (2026-12-15).

| | |
|---|---|
| ![Landing page on a phone: the headline "Your Solana year", an address field, Show my year, Connect wallet, the Surprise me and Head to head tiles, two example wallets and the CoinGecko API credit](docs/media/landing-pool/after-landing-375x812.png) | ![mihao's receipt page side by side in English and Spanish: window January 1 to November 13, 2026, prices from CoinGecko daily closes, trades from Helius, 60 of 161 tokens priced, history ends November 13 at the 5,000-transaction cap](docs/media/visual-pass/receipt-en-es-375.jpg) |

Older captures from 2026-12-02, taken before the demo wallets were re-baked on 2026-12-04, are in
`docs/media/screens/`; their numbers differ from the live deck.

**Head to head** (`/vs`): two wallets side by side for eight rounds (trades, active days, volume, the year's
result, against holding SOL, best trade, the graveyard, money left on the table). Each round hands out an award to
the winner and, where it is true of them, a roast to the other side ("Exit Liquidity" only for a year in the red,
"Biggest Fumble"). The match has its own share image with the score and the three lines worth passing around. Every
deck's last screen has a "Challenge a friend" link that fills in your wallet, and the landing has a "Head to head"
tile next to "Surprise me". With no friend at hand, "Or play an example wallet" plays your wallet against mihao.

**Keep it on-chain:** under the share card, a connected wallet can mint its card as a Metaplex Core asset on
**devnet**. You sign; the app never holds a key. See [How Solana is used](#how-solana-is-used).

## Take it with you

Every finished report has a receipt page, `/w/<address>/receipt` (`?lang=es` for Spanish), and the same receipt
downloads as one file that holds the same facts as the deck, with the source of each number written next to it.
Hand it to an AI assistant, a spreadsheet or a friend, and they read
your year without opening the app.

```bash
curl -OJ http://localhost:3000/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ               # receipt-5FZf-ftiJ.md
curl -OJ "http://localhost:3000/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ?format=json"  # receipt-5FZf-ftiJ.json
```

- **Two formats, same facts.** `format=md` (the default) is for people and chat assistants: one heading per deck
  screen, the numbers in plain sentences and tables. `format=json` is for programs. It follows a published, versioned
  schema, [`/schema/receipt.v1.json`](public/schema/receipt.v1.json), and its first field is always `"receipt": 1`.
- **How to read it.** The top says which wallet, which days the report covers, and how much of the wallet's
  history it could read. Then comes one block per deck screen, in deck order. Each block ends with its method (the
  cost-basis and pricing method, and the endpoints behind it) and the screen's source line. After the screens comes
  a table of every amount, each named by the report field it came from, then two dated tables (the days you traded,
  and SOL's weekly price). The file ends with what the report could not see, such as the 5,000-transaction cap or
  tokens CoinGecko has no price history for.
- **The prompt.** Paste the file into any AI assistant with this line first:

  > Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing.

  Then ask what you want to know, for example "What was my best decision of the year, and what was my worst?" or
  "Where does this receipt have gaps in coverage, and which answers could they change?". The wording and the six
  starter questions live in `lib/receipt/prompt.ts`. An agent can read [`/llms.txt`](public/llms.txt) for what this
  site is and how the format works.
- **Only finished reports.** The endpoint never fetches data. It reads a report that already exists: one of the
  four baked wallets, or a report built in the last 7 days. Past that, it answers `404` with
  `RECEIPT_EXPIRED` ("This report expired; reopen your year."), and opening the wallet again rebuilds it. The same
  report always gives the same bytes: the file is stamped with when the report was built, not when you downloaded it.

The full format, with what each field means: [docs/specs/receipt-v1.md](docs/specs/receipt-v1.md).

## Configuration

Prerequisites: Node.js 24 (built and tested on 24.21.0; the repo sets no `engines` field) and pnpm 11
(`package.json` pins `pnpm@11.24.0`; `corepack enable` or `npm i -g pnpm@11.24.0` installs it). For a production
build use `pnpm build && pnpm start`; `PORT=3100 pnpm dev` picks another port. `.env.example` lists these names
(never commit `.env`; it is gitignored):

| Variable | Needed? | What it does |
|---|---|---|
| `COINGECKO_API_KEY` | Required for a new wallet | CoinGecko Pro key, sent as `x-cg-pro-api-key`. Analyst plan. |
| `HELIUS_API_KEY` | Required for a new wallet | The wallet's transaction list and parsed swaps. |
| `NEXT_PUBLIC_SITE_URL` | Optional locally | Public base URL for share links. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional locally | Either pair turns on the Upstash Redis cache. Locally the file cache is the default. |
| `START_LIMIT_PER_HOUR`, `STEP_LIMIT_PER_HOUR` | Optional | Per-IP limits (defaults 10 and 120). |
| `DAILY_COINGECKO_CALL_BUDGET`, `JUDGING_WEEK_RESERVE` | Optional | CoinGecko daily breaker (defaults 5000 and 1000). |
| `DAILY_HELIUS_CALL_BUDGET` | Optional | Helius daily breaker (default 2000). |
| `DEMO_WALLETS` | Optional | Comma-separated addresses to serve from baked reports **in addition to** the demo pool in `lib/report/demo-pool.ts` (the four wallets below, always served). Unset or empty adds none. |
| `SMOKE_ADDRESS`, `SMOKE_LIVE` | Only for `pnpm smoke` | See "How to test". |


**The four baked wallets** are the demo pool in `lib/report/demo-pool.ts`, committed in `fixtures/report/` and
served with or without `DEMO_WALLETS`. A request for one is answered from its committed report before any key is
checked (`app/api/report/start/route.ts`), so a deploy with one key or none still serves them, receipts and books
included, with no provider calls. The landing's "Surprise me" opens one at random, and two have their own chips.
All four were produced by the real pipeline (live CoinGecko and Helius) and re-baked on 2026-12-04 (`bakedAt` in
each meta file). Each wallet's `fixtures/report/<address>.meta.json` records its calls. To add a wallet to the pool,
bake it (`pnpm demo:bake --out <dir> --promote <address>`, needs both keys) and add an entry with its persona and a
one-line label to `DEMO_POOL`; `tests/lib/report/demo-pool.test.ts` checks the label against the deck.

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
method, use the four baked wallets above. We have not yet run a full report on a Free key.

## What's new since Dec 1

The hackathon accepts only work done during the build window, which opened on December 1, 2026. An existing
project could enter only with a clearly separate new feature, described in its README.

Solana Wrapped is not an existing project with a new feature added. All of it was built in the window: the first
commit is dated December 1, 2026, and the git history shows every change since. Nothing was carried over from
earlier projects. The one thing taken from another project on the same machine is the list of library versions
(decision D-007), chosen because that set was known to install cleanly. No code came with it.

That covers everything in this README: the deck, the graveyard, the sale-then-climb moments, head to head, the
devnet mint, the receipt (page, download, schema and `llms.txt`), the books page and the Autopsy.

## Honesty and provenance

- Every number carries its endpoint, cost-basis method and window in the Method drawer on each slide. Windows start
  on 2026-01-01 UTC and end on the report date, or earlier when the 5,000-transaction cap applies.
- **What is stored, and for how long.** A finished report is kept 7 days (`REPORT_TTL_SECONDS`) and a job record 24
  hours (`JOB_TTL_SECONDS`). A share payload (sanitized) is kept 90 days (`SHARE_TTL_SECONDS`).
  Per-token price pages are cached per token and day. Rate-limit and breaker counters expire after an hour
  and 48 hours.
- **Where it is approximate.** Graduated pump.fun tokens have no price before graduation, so those trades show
  "No price history for this token". Prices are daily candles, not the exact swap price. Multi-hop swaps are merged
  into one event. A token CoinGecko cannot price is left out of money totals and labelled. When a cap applies the
  report says "truncated".
- **A token you traded after its death date is not dead for you.** If the wallet traded a token after its last $100
  day in CoinGecko's candles, the deck leaves it out of the graveyard instead of claiming it stopped trading
  (`lib/report/consistency.ts`). The Autopsy applies the same rule ("traded by a demo wallet after its death date").
  Example: mihao sold DOOD on May 5, two days after its last $100 day, so neither mihao's graveyard nor the Autopsy
  lists DOOD; mihao's graveyard shows 3 of 25.
- Baked reports are produced by the real pipeline on real wallets. Nothing in them is typed by hand.
- **Built during the hackathon.** The first commit is dated 2026-12-01. Nothing is reused from older projects
  beyond generic config.

## Percentile method

The "How you compare" slide ranks a wallet against a sample of other wallets. It is hidden, and no rank is claimed
anywhere in the app, README or card. Why:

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
and the RPC is devnet only (`connect-src` already allows `*.solana.com`). Every outbound provider call goes through the budget-counting wrapper. Starts and steps are
rate limited per IP per hour (10 and 120 by default) and share creation is limited to 30 per hour; a daily
CoinGecko breaker (5,000) and a Helius breaker (2,000) stop spend from a public URL, with a judging-week reserve.
A report is a resumable job with a 65-second lease so two polls cannot spend the same calls twice. The app
sends `Content-Security-Policy` (frame-ancestors none, no objects, same-origin forms), `X-Frame-Options: DENY`,
`X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. The review and what was fixed are in
`docs/research/security-review.md`. A scan of the tree, the full git history and production for leaked keys is in
`docs/research/secret-scan-final.md` (`bash scripts/secret-scan.sh`); it is rerun on the submitted commit.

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
- `pnpm check:prod-honesty` (`scripts/check-prod-honesty.sh`) checks three of the baked wallets (not HfzG) on production: no
  synthetic demo, no placeholder percentile, retention copy present.

Commands that call the real providers and spend credits (both keys needed):
- `SMOKE_LIVE=1 SMOKE_ADDRESS=<address> pnpm smoke`: a live smoke test. It skips without `SMOKE_LIVE=1`.
- `pnpm compare:coverage <wallet...>` regenerates the CoinGecko-versus-Helius table. Re-runs read a local cache.
- `pnpm demo:bake` re-bakes the four baked wallets through the real pipeline.
- `pnpm name:fixtures` fills in the real token names for every mint in the baked reports through Helius `getAssetBatch`.

No credits: `pnpm demo:rerender` re-renders the baked punchline text offline with zero provider calls. Use it after a
copy or rounding change instead of a re-bake.

## Limits

- History is capped at 5,000 transactions per wallet, so very busy wallets end early (mihao ends on November 13).
- Prices are daily candles. Trades in tokens CoinGecko has no price history for are not valued.
- No rank is shown: the sample is 59 wallets and the floor is 100.
- New wallets need both API keys, and a free Helius key is untested.
- Wallet connect has not been checked on a real phone or with Phantom on a device.
- The mint runs on devnet only, needs devnet SOL from a faucet, and has been tested against encoded bytes and a
  mocked wallet, not yet recorded end to end on devnet.
- On the four baked wallets the books page cannot show bought, sold, PnL or held: their saved reports keep no
  per-swap amount or price. The page says so at the top and shows only what the reports kept.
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
