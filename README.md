# Solana Wrapped

A year-in-review for any Solana wallet, covering calendar 2026 in UTC. Paste an address and get a short
deck of slides: totals, biggest win and loss, a share card, and the parts that make it a long-tail
product. It shows what you missed and what you dodged (for example "you sold WIF 4 days before a 10x"),
a token graveyard with real death dates, and a real percentile against a sampled set of wallets, with the
sample size and method one tap away. Each slide carries a punchline you can screenshot.

Built for the **Long Tail: a CoinGecko API Hackathon on Solana**, Consumer Apps track.

Powered by CoinGecko API (price and market data) and Helius (the wallet's transactions).

## Try it

- Live app: https://solana-wrapped-rosy.vercel.app
- Demo mode, no wallet and no keys needed: `/w/<address>?demo=1` (on a local run,
  `http://localhost:3000/w/<address>?demo=1`). It shows a baked report so you can see every slide.
- Paste any address: open the landing page, paste a Solana wallet address, press the button. This works
  for any valid address, including a wallet with no 2026 activity (you get a plain "nothing to show" page).
- Connect a wallet: the connect button uses Wallet Standard (Phantom and others). It is read-only.
  We take the public address and nothing else. We never ask for a signature and never build a transaction.
  Where no wallet extension exists (most phones), paste the address instead.

## Screenshots

Files live in `docs/media/`. The folder is empty until the deployed app is captured.

![Intro slide of a report on a phone-width screen](docs/media/slide-intro.png)
<!-- TODO(submit): screenshot -->

![Counterfactual slide showing a sold token and its later peak](docs/media/slide-counterfactual.png)
<!-- TODO(submit): screenshot -->

![Token graveyard slide listing dead tokens with their death dates](docs/media/slide-graveyard.png)
<!-- TODO(submit): screenshot -->

![Percentile slide with the method panel open](docs/media/slide-percentile-method.png)
<!-- TODO(submit): screenshot -->

<!-- TODO(verify before submit): the filenames above are chosen here. Neither the finish map nor docs/demo name any screenshot files. -->

## Run it locally

Prerequisites:

- Node.js 22 or newer. Built and tested on Node 24.21.0. The repo sets no `engines` field and no `.nvmrc`.
  <!-- TODO(verify before submit): re-confirm the Node version of the final Vercel build. -->
- pnpm 11 (`package.json` pins `pnpm@11.24.0`).

Steps:

```bash
pnpm install
cp .env.example .env     # then fill in the keys below
pnpm dev                 # http://localhost:3000
```

Keys in `.env` (names only here, see `.env.example` for comments):

| Variable | Needed? | What it does |
|---|---|---|
| `COINGECKO_API_KEY` | Required | CoinGecko Pro key, sent as `x-cg-pro-api-key`. Powers every price. |
| `HELIUS_API_KEY` | Required for full reports | Complete transaction list and parsed swaps. |
| `NEXT_PUBLIC_SOLANA_CLUSTER` | Optional | Solana cluster name (`mainnet-beta`). Reserved for the optional cNFT mint; no code reads it today. |
| `NEXT_PUBLIC_SITE_URL` | Optional locally | Public base URL, used to build share links. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional locally | Upstash Redis. Either pair turns on the Redis cache. Locally the file cache is the default, so you can leave these empty. |
| `START_LIMIT_PER_HOUR`, `STEP_LIMIT_PER_HOUR` | Optional | Per-IP limits (defaults 10 and 120). |
| `DAILY_COINGECKO_CALL_BUDGET`, `JUDGING_WEEK_RESERVE` | Optional | Daily call breaker (defaults 5000 and 1000). |
| `DEMO_WALLETS` | Optional | Comma-separated addresses exempt from the limits (the baked demo wallets). |
| `SMOKE_ADDRESS`, `SMOKE_LIVE` | Only for `pnpm smoke` | See "Tests and checks". |

Without keys, only the baked demo reports work. Open `http://localhost:3000/w/<address>?demo=1` to see
them. A real address needs both `COINGECKO_API_KEY` and `HELIUS_API_KEY`: the job fails with a clear
"missing key" error naming the variable if either is absent. A CoinGecko-only fallback (wallet trades
instead of Helius transactions, with a "less complete" banner) is designed but not wired; the report
carries a `fallbackMode` flag for it that is always `false` today.

Then try:

- Demo: `http://localhost:3000/w/<address>?demo=1`
- A real address: `http://localhost:3000/w/<any Solana wallet address>`

Never commit `.env`. It is gitignored. `.env.example` holds names only.

## How CoinGecko API is used

CoinGecko data is the core of the product. Every price, every candle and every token fact comes from
the CoinGecko API (Analyst plan, base URL `https://pro-api.coingecko.com/api/v3`). The calls live in
`lib/clients/coingecko.ts`, behind a fetch wrapper that counts calls.

| Endpoint | What it powers in the product | Cache key |
|---|---|---|
| `onchain/networks/solana/tokens/{mint}/ohlcv/day` | Price of every token on the day you traded it, your profit and loss, the peaks and troughs behind the counterfactuals, and the last day a token had real volume (graveyard death date). USD candles, about 183 per call, paged with `before_timestamp`. | Per token and page: `cg:ohlcv:day:{mint}:before:{timestamp}:{includeInactive}`. The newest page is `cg:ohlcv:day:{mint}:latest:{day}:{includeInactive}`. |
| `onchain/networks/solana/tokens/{mint}/info` | Token name, symbol, image, and `launchpad_details` (pump.fun graduation date and pool). | `cg:token_info:{mint}` |
| `onchain/simple/networks/solana/token_price/{mints}` | Current price, used for what you still hold. 100 mints per call. A dead token returns `null`, and we show it as dead. | `cg:token_price:{mint}` |
| `coins/solana/market_chart/range` | SOL price in USD for each day of 2026. Used to value SOL legs, fees and the "your trades vs holding SOL" card. One call covers the year. | `cg:market_chart:{coinId}:{from}:{to}:{day or final}` |
| `coins/{id}/market_chart/range` | Same shape, for tokens CoinGecko lists as a coin. | Same key shape. |

Cache keys are per token and day (or per page of days), so a repeated wallet or a wallet that shares tokens
with the sample does not spend credits again. The cache is one interface with a file adapter, an Upstash
adapter and a memory adapter (see Architecture).

The percentile sampler script (`scripts/sample-wallets.ts`) also reads CoinGecko's `wallets/{address}/trades`
endpoint to count each sampled wallet the same way we count yours. It runs offline, not inside a report.

**Pricing and PnL.** The pricing module is in `lib/report/pricing/`. Cost basis is the moving average
(average cost), not FIFO. Each swap is priced from the day's candle of the token you got or gave, with the
SOL price for SOL legs. Every price carries a provenance entry: the endpoint, the cost-basis method and the
window. The drawer in the UI shows those entries.

**Counterfactuals.** "Missed" finds a token you sold and then compares your sale day with the highest close
in the following days, from OHLCV. "Dodged" does the mirror for buys: the lowest close after you bought.
Small trades and small gaps are dropped (minimum sale value, minimum missed amount and minimum ratio are in
`lib/report/pricing/constants.ts`). A recency guard skips a sale that is fewer than 7 days old
(`MIN_PARTIAL_DAYS`), because the "later peak" has not had time to happen. On onchain candles, days under
a volume floor cannot set the peak, so a one-trade spike does not count.

**Graveyard death dates.** A token's death date is the last day-candle with volume at or above $100
(`DEATH_VOLUME_USD`). We do not use `last_trade_timestamp` or pool reserves, because both disagreed with
the candles in our probes. Dead tokens are requested with `include_inactive_source=true`, or the endpoint
returns 404.

**Percentile.** The percentile compares your numbers with a sample of active wallets, collected by the
sampler script and committed as `data/percentile-sample.json`. The slide says "more than X% of N sampled
wallets". The method panel lists the collection date, how addresses were found, the bot filter, the call cap
and the limits. The file keeps sorted metric arrays and a hash, not addresses. If the file is the committed
placeholder (`method: "placeholder"`), the slide is hidden in production. We never show a made-up percentile.
<!-- TODO(verify before submit): the committed data/percentile-sample.json is a placeholder until the real sampler run lands. Replace this note with the real sample size and collection date. -->

**Attribution.** Wherever CoinGecko data is shown, we print the text "Powered by CoinGecko API" next to the
CoinGecko logo, linked to the CoinGecko API page (`https://www.coingecko.com/en/api/`). That covers every
slide that shows data, the share card, the share page and this README. The text and URL live in one file,
`lib/content/attribution.ts`, and tests import it (decision D-015). The logo is the unmodified
"CoinGecko API" lockup from the official Brand Kit (`public/brand/coingecko-api-lockup.svg`, used everywhere data is shown, with the plain `coingecko-lockup.svg` kept there as a fallback; sources and rules in
`docs/research/coingecko-brand-kit.md`), 16 px high in the slide footer and 24 px on the share image.

## How Solana is used

- **Wallet connect.** `components/wallet/` uses the Wallet Standard packages (`@wallet-standard/app`,
  `base`, `features`) on top of `@solana/kit`. It reads the address only. There is no signing path.
- **Paste-address mode.** Any valid Solana address works, so a judge can try any wallet without
  installing anything. The address is checked in `lib/solana/address.ts`.
- **Helius for the transaction list.** Helius `getTransactionsForAddress` returns the wallet's complete 2026
  history, and the Parsed Events API labels swaps for Jupiter, pump.fun and pump.fun AMM (`protocol`), including inner
  hops; other venues (Raydium, Orca, Meteora) are labelled from a program-id map in
  `lib/report/stages/normalize.ts`. The history cap is 5,000 transactions, oldest first (`HISTORY_TX_CAP`). If a wallet
  has more, the report says "Jan 1 to <date>" and marks the history `truncated`.
- **Why both providers.** The full analysis is in [docs/research/why-both.md](docs/research/why-both.md).
  In three lines:
  1. CoinGecko's wallet trades cover pump.fun bonding-curve swaps only partly, and drop some Jupiter hops
     (7 of 210 on one dense wallet).
  2. They split multi-hop swaps into one row per pool with no aggregator label, and report buy amounts without fees.
  3. They have no airdrops, transfers or failed transactions, and wallet PnL is all-time only. So Helius
     builds the trade list and CoinGecko prices it.
- **Transaction classification.** Before any work, `lib/report/stages/classify.ts` checks what the pasted
  address is. A token account or a program address is rejected with a plain message ("That is a token or
  app, not a wallet"). An account that never existed is treated as a valid empty wallet.

## Architecture

1. Next.js 16 App Router on Vercel, React 19, TypeScript strict, Tailwind 4 and shadcn/ui.
2. Provider clients are server-only (`server-only`). The browser never sees a key.
3. Every outbound call goes through a budget-counting fetch wrapper (`lib/clients/fetch-with-budget.ts`).
4. One cache interface with three adapters: file (`data/cache/`, the local default), Upstash Redis on Vercel,
   memory in tests.
5. A report is a resumable job. `POST /api/report/start` creates it, `POST /api/report/{id}/step` runs one
   stage under a 65-second lease, and `GET /api/report/{id}` reads the state and the finished report.
6. Stages: classify, fetch events (Helius), normalize, price (CoinGecko), metrics, render.
7. Baked demo reports live in `fixtures/report/` and load without a job or a provider call.
8. Share: `POST /api/share` stores a sanitized payload (90-day TTL), `GET /api/share/{shareId}` reads it.
   The share page `/s/{shareId}` renders Open Graph and Twitter images at 1200x630.
9. Protection for the hackathon key: per-IP hourly limits on starts and steps, and a daily CoinGecko call
   breaker with a reserve held back for judging week. Demo wallets are exempt.
10. Slides are plain React components in `components/slides/`, fed by one view model (`lib/slides/`).

<!-- TODO(verify before submit): confirm sharing and the OG image work on the deployed app (the stages are wired; job tests run on fixtures in tests/lib/report/e2e). -->

## Data provenance and honesty

- Every number carries its source and method: the endpoint, the cost-basis method (moving average) and the
  window (2026-01-01 to the report date, UTC). Open the provenance drawer on any slide.
- The percentile shows its sample size and method, or it is hidden.
- Nothing is made up. Demo reports are produced by the real pipeline on real wallets, not written by hand.
- What is approximate:
  - Graduated pump.fun tokens have no price history before graduation (the first candle is the graduation hour).
    Trades before that moment have no CoinGecko price, and those tokens show "No price history for this token".
  - Multi-hop swaps are merged into one event from Helius data. Buy amounts can differ slightly from pool-side numbers.
  - Coverage caps: 5,000 transactions per wallet, and a limit on how many token price lookups one report may
    spend. When a cap applies, the report says so ("truncated") instead of hiding it.
  - Prices come from daily candles, so "the price you got" is a daily figure, not the exact swap price.
  - A token CoinGecko cannot price is left out of the money totals and labelled.

## Built during the hackathon

- This is a new project. The first commit is dated 2026-12-01, and all code is in this repo's history from that date.
- Nothing is reused from older projects beyond generic config (linting, tsconfig, shadcn setup).
- It is an original pipeline and product, not a template or starter with a new skin.

## Tests and checks

```bash
pnpm typecheck    # tsc --noEmit
pnpm test         # vitest run
pnpm lint         # eslint
pnpm build        # next build
```

Typecheck and tests are separate gates. Tests do not typecheck.

Live smoke test (calls real providers):

```bash
SMOKE_LIVE=1 SMOKE_ADDRESS=<wallet address> pnpm smoke
```

`pnpm smoke` needs `COINGECKO_API_KEY` and `HELIUS_API_KEY` in `.env`, plus `SMOKE_LIVE=1` and
`SMOKE_ADDRESS`. Without `SMOKE_LIVE=1` it skips. Live calls spend the key's credits.

## Demo video

<!-- TODO(submit): video URL -->

Under 3 minutes. Plans and script are in `docs/demo/`.

## More docs

- [docs/research/why-both.md](docs/research/why-both.md): why CoinGecko plus Helius, with probe numbers.
- [docs/DECISIONS.md](docs/DECISIONS.md): every design decision, dated.
- [docs/plans/](docs/plans/): the MVP plan and the finish map.
- [docs/specs/](docs/specs/): pricing, PnL, graveyard and percentile specs.

## Licence

MIT, see [LICENSE](LICENSE).

Data: Powered by CoinGecko API. Transactions: Helius.
