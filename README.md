# Solana Wrapped

A year-in-review for any Solana wallet, covering calendar 2026 in UTC. Paste an address and get a short
deck of slides: your trades, your best and toughest trade, a graveyard of tokens that stopped trading with the
day each one did, a comparison with holding SOL, and a share card. When your year has one, it also shows a
moment where you sold and the price then climbed ("missed") or fell ("dodged"). Each slide carries a line you
can screenshot. A percentile against a sampled set of wallets is built but still runs on a placeholder sample,
so it is hidden in production (see "Honesty and provenance").

Built for the **Long Tail: a CoinGecko API Hackathon on Solana**, Consumer Apps track. Prices and token facts
come from the CoinGecko API. The wallet's transaction list comes from Helius.

Live app: https://solana-wrapped-rosy.vercel.app

## The 7 screens

A wallet with full data gets seven slides. A slide with no data is skipped, so a thin wallet gets five or six.
Spec: `docs/design/screens.md`.

1. **Your year.** The hook: trades, tokens, and how many of them stopped trading.
2. **In numbers.** Trades, tokens, active days and fees for the year.
3. **Best and toughest trade.** The best and the worst trade, each dated.
4. **The graveyard.** Tokens that stopped trading, with the last day each had real volume.
5. **What if.** Either a sale followed by a later climb or fall (missed or dodged), or your result against holding SOL.
6. **How you compare.** Your rank against a sample of wallets, with the sample size and method. Hidden until the real sample exists.
7. **Your card.** The closing line and the share image.

Screenshots: `docs/media/screens/` holds two layout sheets only (`parts-375.png`, `parts-1280.png`). Per-slide
screenshots are planned, Dec 11, after the visual re-skin.

## Run it

Prerequisites: Node.js 24 (built and tested on 24.21.0; the repo sets no `engines` field) and pnpm 11
(`package.json` pins `pnpm@11.24.0`).

```bash
pnpm install
cp .env.example .env     # fill in the keys; names are listed below
pnpm dev                 # http://localhost:3000
```

`.env.example` lists these names (never commit `.env`; it is gitignored):

| Variable | Needed? | What it does |
|---|---|---|
| `COINGECKO_API_KEY` | Required for a new wallet | CoinGecko Pro key, sent as `x-cg-pro-api-key`. Analyst plan. |
| `HELIUS_API_KEY` | Required for a new wallet | The wallet's transaction list and parsed swaps. |
| `NEXT_PUBLIC_SOLANA_CLUSTER` | Optional | Cluster name (`mainnet-beta`). No code reads it today; reserved for the planned cNFT. |
| `NEXT_PUBLIC_SITE_URL` | Optional locally | Public base URL for share links. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional locally | Either pair turns on the Upstash Redis cache. Locally the file cache is the default. |
| `START_LIMIT_PER_HOUR`, `STEP_LIMIT_PER_HOUR` | Optional | Per-IP limits (defaults 10 and 120). |
| `DAILY_COINGECKO_CALL_BUDGET`, `JUDGING_WEEK_RESERVE` | Optional | CoinGecko daily breaker (defaults 5000 and 1000). |
| `DAILY_HELIUS_CALL_BUDGET` | Optional | Helius daily breaker (default 2000). |
| `DEMO_WALLETS` | Optional | Comma-separated addresses served from baked reports. `.env.example` sets the two below. |
| `SMOKE_ADDRESS`, `SMOKE_LIVE` | Only for `pnpm smoke` | See "Tests". |

**Try it with no key.** Two real wallets are baked into `fixtures/report/` and open without any provider call.
Keep the `DEMO_WALLETS` line from `.env.example`, run `pnpm dev`, and open:

- `http://localhost:3000/w/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`
- `http://localhost:3000/w/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`

The same two paths work on the live app. Both were produced by the real pipeline (live CoinGecko and Helius) on
2026-12-02 and re-baked after; both wallets traded only in October, so they show the graveyard and the numbers
and not every slide.

**Any other address** needs both keys. If one is missing, the job fails with a "missing key" message that names
the variable. A wallet with no 2026 activity gets a plain "nothing to show" page.

A `?demo=1` URL still exists and shows a synthetic deck (invented tokens, labelled "Demo data, not a real
wallet"). It is a development fixture, not a real report. Removing it from production is planned, Dec 3.

**Helius key for judges running their own copy.** Helius lists a Free plan at $0 per month with 1M credits per
month, 10 RPC requests per second, 2 per second for DAS and 2 per second for Enhanced APIs, and "Parsed Events"
included at 10 credits per request. Source: https://www.helius.dev/docs/billing/plans-and-rate-limits, read
2026-12-01. Whether `getTransactionsForAddress` and `POST /v1/parsed-events/transactions` run on the Free plan:
**not confirmed.** The docs page for `getTransactionsForAddress` (https://www.helius.dev/docs/rpc/gettransactionsforaddress)
states its credit cost (10 credits per 100 full transactions) but names no plans. If a Free key is refused on that
method, use the two baked wallets above. We have not yet run a full report on a Free key.

## How CoinGecko API is used

CoinGecko is the source of every price and token fact. Plan: **Analyst**. Base URL
`https://pro-api.coingecko.com/api/v3`. All calls are in `lib/clients/coingecko.ts`, behind a server-only
fetch wrapper that counts calls (`lib/clients/fetch-with-budget.ts`).

| Endpoint | What it is for |
|---|---|
| `onchain/networks/solana/tokens/{mint}/ohlcv/day` | The price of each token on the day you traded it, the later highs and lows behind missed and dodged, and the last day a token had real volume (its death date). USD candles, about 183 per call, paged with `before_timestamp`. Dead tokens need `include_inactive_source=true` or the endpoint returns 404. |
| `onchain/networks/solana/tokens/{mint}/info` | Name, symbol, image and `launchpad_details` (pump.fun graduation). Capped at 12 lookups per report. |
| `onchain/simple/networks/solana/token_price/{mints}` | Current price of what you still hold, 100 mints per call. A dead token returns `null` and is shown as dead. |
| `coins/solana/market_chart/range` | SOL price in USD for each day of 2026, one call. Values SOL legs, fees and the "vs holding SOL" card. |
| `coins/{id}/market_chart/range` | Same shape, for tokens CoinGecko lists as a coin. |
| `onchain/networks/solana/wallets/{address}/trades` | Only the percentile sampler script (`scripts/sample-wallets.ts`) uses it, offline. The report does not call it (see "How Solana is used"). |

The mint-to-coin-id lookup is `meta.base.coingecko_coin_id` on the OHLCV response.

**Budget.** The app counts its own CoinGecko calls (the API sends no credit headers). The default daily breaker
is 5,000 calls (`DAILY_COINGECKO_CALL_BUDGET`), and 1,000 per day are held back for judging week, which starts
2026-12-15 00:00 UTC (`JUDGING_WEEK_RESERVE`, `JUDGING_WEEK_START_MS` in `lib/report/constants.ts`). When the
breaker trips, new wallets get a "budget exhausted" message. Baked wallets are not affected. A report cost 17
and 31 calls on the two live runs (`fixtures/report/*.meta.json`).

**Missed and dodged.** Both are about a sale, and both look at the 30 days after it (`CF_WINDOW_DAYS`), using
daily closes (`lib/report/pricing/counterfactual.ts`).
- *Missed*: after you sold, the highest close in the next 30 days was at least 1.2 times your sale price and the
  gap was worth at least $50 on what you sold.
- *Dodged*: after you sold, the price never closed above your sale price, and then either the token stopped
  trading (no day with $100 of volume in the window) or the last close was half your sale price or lower. The
  amount shown is what you would have lost by holding.
- Sales under $25, sales less than 7 days old, and tokens with no price history are skipped. On onchain candles,
  days under the volume floor cannot set the peak.
- Neither shows on the two baked wallets. A showcase wallet that has one is planned, Dec 11.

**Cost basis.** Moving average, not FIFO. Each swap is priced from the day's candle of the token you got or gave;
SOL legs use the SOL price of that day.

## How Solana is used

- **Wallet connect.** `components/wallet/` uses Wallet Standard (`@wallet-standard/app`, `base`, `features`) on
  `@solana/kit`. It reads the public address and nothing else: no signing, no transactions. A check with
  Phantom on desktop and a phone is planned, Dec 5. Where no wallet extension exists, paste the address.
- **Paste an address, read-only.** Any valid Solana address works (`lib/solana/address.ts`). A token account or a
  program address is rejected with a plain message, and an account that never existed counts as an empty wallet.
- **Helius for the transaction list.** `getTransactionsForAddress` returns the wallet's 2026 history, and
  `POST /v1/parsed-events/transactions` adds the swap protocol label (Jupiter, pump.fun, pump.fun AMM) and hop
  counts. Amounts come from the transaction's balance changes, not from the parsed events. The cap is 5,000
  transactions per wallet, oldest first (`HISTORY_TX_CAP`); a wallet with more is marked `truncated` and the report
  says so. Why both providers, with the probe numbers and what we would ask CoinGecko to build:
  [docs/research/why-both.md](docs/research/why-both.md).
- **cNFT mint.** Next, not shipped. The spike recommends a user-signed Metaplex Core mint on devnet only,
  built only if every must-have is green on Dec 10 (`docs/research/cnft-spike.md`). Nothing in the app mints today.

## Honesty and provenance

- Every number carries its endpoint, cost-basis method and window (2026-01-01 to the report date, UTC) in the
  provenance drawer on each slide. A visible source line on the slide itself is not on every surface yet; the
  rest are planned, Dec 11.
- **Percentile.** `data/percentile-sample.json` is a placeholder: 20 invented values, `method: "placeholder"`. In
  production (`NODE_ENV=production`) a percentile against a placeholder, or against fewer than 100 wallets
  (`MIN_SAMPLE_SIZE`), is hidden, for baked and fresh reports alike (`lib/report/demo.ts`, `hideUnrealPercentile`).
  The real sample of about 300 active wallets is planned, Dec 8. Once it exists the slide will read "more than X%
  of N sampled wallets" and the method panel will list how the wallets were found. The file keeps sorted metric
  arrays and a hash, not addresses.
- **What is stored, and for how long.** A finished report is kept 7 days (`REPORT_TTL_SECONDS`) and a job record 24
  hours (`JOB_TTL_SECONDS`). A share payload (sanitized) is kept 90 days (`SHARE_TTL_SECONDS`).
  Per-token price pages are cached per token and day. Rate-limit and breaker counters expire after an hour
  and 48 hours.- **Where it is approximate.** Graduated pump.fun tokens have no price before graduation, so those trades show
  "No price history for this token". Prices are daily candles, not the exact swap price. Multi-hop swaps are merged
  into one event. A token CoinGecko cannot price is left out of money totals and labelled. When a cap applies the
  report says "truncated".
- Baked reports are produced by the real pipeline on real wallets. The `?demo=1` deck is the exception and is
  labelled as synthetic (see "Run it").
- **Built during the hackathon.** The first commit is dated 2026-12-01. Nothing is reused from older projects
  beyond generic config.

## Security posture

Provider keys are read only on the server (`server-only` clients); the browser never receives one, and there is
no signing path. Every outbound provider call goes through the budget-counting wrapper. Starts and steps are
rate limited per IP per hour (10 and 120 by default) and share creation is limited to 30 per hour; a daily
CoinGecko breaker (5,000) and a Helius breaker (2,000) stop spend from a public URL, with a judging-week reserve.
A report is a resumable job with a 65-second lease so two polls cannot spend the same calls twice. The app
sends `Content-Security-Policy` (frame-ancestors none, no objects, same-origin forms), `X-Frame-Options: DENY`,
`X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. The review and what was fixed are in
`docs/research/security-review.md`. A secret scan of the final commit is planned, Dec 14.

## Tests

Run from the repo root. Typecheck and tests are separate gates, and tests do not typecheck.

```bash
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest run
pnpm lint
pnpm build
```

Counts: on 2026-12-02, commit `2a7533b`, run on an export of that commit: typecheck exit 0 (0 errors); tests exit 0 with
110 files and 1103 tests (1100 passed, 3 expected failures, 0 skipped, 0 todo; 2 expected failures in
`tests/lib/design/contrast.test.ts` record colour pairs the design must never use, 1 in
`tests/lib/report/demo-fixtures.test.ts` pins a known SOL rounding mismatch until it is fixed); lint exit 0; build passed on Vercel.
These are not final numbers. Details in `docs/research/gates-log.md`.

Live smoke test (calls the real providers, spends credits): `SMOKE_LIVE=1 SMOKE_ADDRESS=<address> pnpm smoke`.
It needs both keys and skips without `SMOKE_LIVE=1`.

## Attribution

Wherever CoinGecko data is shown, the app prints "Powered by CoinGecko API" next to the CoinGecko API logo, linked
to https://www.coingecko.com/en/api/. That covers every slide that shows data, the share card and the share
page. The text and URL live in one constant, `lib/content/attribution.ts` (decision D-015). The logo is the
unmodified lockup from the official brand kit (`public/brand/coingecko-api-lockup.svg`; rules in
`docs/research/coingecko-brand-kit.md`). Transactions: Helius.

## Demo video

Planned, Dec 12 to 13, under 3 minutes. Plan: `docs/plans/demo-video.md`.

## More docs

- [docs/research/why-both.md](docs/research/why-both.md): why CoinGecko plus Helius, with probe numbers.
- [docs/DECISIONS.md](docs/DECISIONS.md): every design decision, dated.
- [docs/plans/](docs/plans/): the MVP plan and the finish map.
- [docs/specs/](docs/specs/): pricing, PnL, graveyard and percentile specs.

## Licence

MIT, see [LICENSE](LICENSE).
