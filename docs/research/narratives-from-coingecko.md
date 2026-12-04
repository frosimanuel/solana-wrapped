# Narratives from CoinGecko (lane R2, 2026-12-04)

Purpose: how we compute, per wallet, which 2026 narratives it touched and how those narratives did, using CoinGecko data. Research only. No code, no git, no Helius, no `localhost`. R1 maps the narratives from the web; this doc is the data join.

Provenance: repo `/Users/cube/casa/solana-wrapped`, branch `main`, working tree dirty from other lanes (ignored). Cached files read-only. 9 live CoinGecko calls (appendix), bodies in the scratchpad `r2/` folder. Credit cost per call is not visible (no headers). "Inference" marks reasoning, not measurement.

## 1. Findings in six lines

1. The `onchain/.../tokens/{mint}/info` call we already make returns `categories` (display names) and `gt_category_ids` (slugs). `getTokenInfo` drops both (`lib/clients/coingecko.ts:290-312`, `TokenInfo` at `:105`). Reading them costs zero calls, but old cache entries must be re-fetched.
2. The three baked wallets' own `info` bodies are NOT in `data/cache/`. The cache stores the parsed `TokenInfo` (no categories). Evidence for categories comes from 72 raw `info` bodies left in the scout/sampler HTTP cache (`data/cache/scout/http/`), which includes 16 mints surfaced in the baked reports.
3. Pump.fun long-tail tokens get one category almost always: "Pump Fun". That is a launchpad label, not a narrative. Narrative-grade tags exist on about 1 in 4 tokens.
4. CoinGecko has no category history anywhere (docs, and the categories endpoints below). Only current figures.
5. Cheapest honest proxy for "how the narrative did": a per-category basket from `coins/markets?category=...` with `price_change_percentage=…,200d,1y`, one call per category per day, shared by every wallet. It is a survivor basket and must be labelled so.
6. Launch timing is free for most tokens: first OHLCV candle (already cached), `launchpad_details.completed_at` (already received), and the peak candle (already cached).

## 2. Categories per token at zero cost

### 2.1 What the `info` response carries (call 4 of S1, plus 72 cached bodies)

Attributes seen across 72 responses: `categories`, `gt_category_ids`, `coingecko_coin_id`, `launchpad_details`, `holders`, `gt_score`, `gt_verified`, `mint_authority`, `freeze_authority`, `is_honeypot`, `developer_address`, `developer_holding_percentage`, `websites`, `twitter_handle`, `description`, among others. Example: wif (pump) `categories: ["Pump Fun","With Something"]`, `gt_category_ids: ["pump-fun","with-something"]`.

### 2.2 The three baked wallets

`fixtures/report/*.json` store only the tokens surfaced in extras (win, loss, graveyard, counterfactuals), not the full token list or per-token volume. So "share of tokens" is over surfaced tokens only, and "share of volume" cannot be computed from stored data. A re-bake that keeps per-token volume is the only way to get it.

Joined by mint against the 72 raw bodies:

| Wallet | Tokens in report (`totals.tokenCount`) | Surfaced mints with a raw `info` body | Any category | Narrative-grade (not only "Pump Fun") | Which |
|---|---:|---:|---|---|---|
| 5FZfE9… | 133 | 7 (Scooby, Jimothy, GTA6, PLTR, M2M, Hypurr, mihao) | 5 of 7 | 1 of 7 | mihao: Pump Fun + Animal. Scooby and GTA6: none |
| FKeyMd… | 6 | 3 (AI, Art, ÜBERCAT) | 3 of 3 | 0 of 3 | all only "Pump Fun" |
| 28K7hJ… | 12 | 6 (SATOSHI, TARD x2, XMART, PlagueNut, 42) | 4 of 6 | 1 of 6 | 42: Pump Fun + Urban Dictionary. Both TARD mints: none |

Tiny, biased samples (surfaced tokens only). They agree with the pooled figure below.

### 2.3 Pooled evidence: 72 raw `info` bodies (scout cache)

| Slice | Tokens | Any category | Only "Pump Fun" | Narrative-grade tag (excl. "Pump Fun") | No category |
|---|---:|---:|---:|---:|---:|
| All | 72 | 54 (75%) | 37 | 17 (24%) | 18 (25%) |
| Mint ends in `pump` (pump.fun) | 46 | 44 | 31 | 13 | 2 |
| Other mints | 26 | 10 | 6 | 4 | 16 |

Tag counts: Pump Fun 51, Urban Dictionary 5, Animal 4, With Something 2, Meme 2, and one each of Color, Ai Agents, Dog, Justice Themed, Ansem Launchpad, Defi, Bonk Flippers, Cto. Category count per token: 0 for 18, 1 for 38, 2 for 14, 3 for 2. 66 of 72 carry `launchpad_details`; 59 carry `completed_at`. 23 carry a `coingecko_coin_id`.

What long-tail pump.fun tokens get: "Pump Fun" plus, for about 1 in 3, one small meme-theme tag (Animal, Urban Dictionary, With Something, Color, Meme). Large sector narratives (AI agents, DeFi) appear rarely (Root: Ai Agents; PQC: Defi). Non-pump.fun long-tail tokens mostly get nothing (16 of 26 empty).

Caveats: the 72 are tokens that scouted wallets traded, not a random sample. Tags are today's labels, not as-of-2026 labels. Not verified: whether `info` returns categories for fully dead tokens (the code treats a 404 as null).

### 2.4 Honest consequence

Per wallet, expect: about three quarters of tokens tagged "Pump Fun" (launchpad), about one quarter with a theme tag, about one quarter with nothing. For a pump.fun-heavy wallet the zero-cost category layer says "launchpad" and a few memes, and cannot name sectors like AI or DeFi on most of its tokens. Sector-grade beats need a second source (section 3) or the coin-level categories of listed coins.

## 3. Other category sources

| Source | What it returns | Per-wallet cost | Verdict |
|---|---|---|---|
| `onchain/categories` (calls 1, 6, 7) | GeckoTerminal categories, 50 per page, 2 full pages then empty on page 5 (about 100 to 200 total; pages 3 and 4 not fetched). Each has name, description, `volume_change_percentage`, `reserve_in_usd`, `fdv_usd`, `h24_volume_usd`, `h24_tx_count`. Current only. Includes `pump-fun`, `ai`-adjacent ids such as `terminal-of-truths`, `x402-protocol`, many `*-launchpad` | 0 per wallet (global list, cache a day) | Gives the vocabulary and current size of each tag. Same taxonomy as `gt_category_ids`, so a join by slug works |
| `onchain/categories/{id}/pools` (call 9, `ansem-launchpad`) | 20 pools per page, newest-created first in the example, `include=base_token` gives tokens | Not usable per wallet (enumerating a category is paginated and moves). Fine for a one-off "what is in this tag" | Do not use for membership. Use token to category via `info` |
| `coins/{id}` (call 5, bonk) | `categories`: 16 names incl. Meme, Dog-Themed, Solana Meme, Solana Ecosystem, 4chan-Themed | 1 per listed coin per day, cache by coin id | Only for tokens with `coingecko_coin_id` (23 of 72 in the sample, 32%). Richer tags than GT. Never for tokens without a coin id |
| `coins/categories` (call 2) | 783 categories with `market_cap`, `market_cap_change_24h`, `volume_24h`, top 3 coins. Current only | 1 per day, global | Size of a narrative today. Not a year |
| `coins/categories/list` (S1 call 5) | 859 ids and names | 1 per day, global | Vocabulary |

Practical rule: `info.categories` for every token (free), `coins/{id}.categories` only for the 1 or 2 biggest listed tokens a wallet held, if a beat needs coin-grade sector tags. Two taxonomies exist (GeckoTerminal vs CoinGecko coins, the docs say they differ), so a narrative table must map both id sets.

## 4. Narrative performance over the year

### 4.1 Is there category history? No.

- Docs search: category endpoints are `coins/categories`, `coins/categories/list`, `onchain/categories`, `onchain/categories/{id}/pools`. None takes a date or returns a series. `global/market_cap_chart` is whole-market only.
- `coins/categories` returned `updated_at` 2026-12-04 and no history fields (call 2).
- Inference: a true category market-cap-over-time chart cannot be fetched. It can only be built.

### 4.2 Proxies, from cheapest

| Proxy | Calls | What it shows | Weakness |
|---|---|---|---|
| A. `coins/categories` current figures | 1 per day | Narrative size today (e.g. `solana-meme-coins` $1.77B, `pump-fun` $711M, `ai-agents` $2.5B, `depin` $6.8B) and 24h change | No year |
| B. `coins/markets?category=X&price_change_percentage=7d,30d,200d,1y` | 1 per category per day (25 to 250 coins per call) | For each top coin: change over 30d, 200d, 1y as of today (call 3, `solana-meme-coins`, 25 coins). 1y is roughly Dec 2025 to now | Survivor basket: only coins still ranked by market cap today. 1y is null for coins younger than a year (4 of 25 had null 1y). Top-N by current market cap |
| C. Basket index from `coins/{id}/market_chart/range` | 1 per coin (daily points, price and `market_caps`, same shape as our SOL call) | A real Jan to Dec curve for each basket coin, so a monthly narrative index and "peak month" | N calls per category, once, then cached by coin and day. Same survivor bias. Only coins with a coin id |
| D. Our own cached OHLCV for tokens in a category | 0 extra if the token is already priced | Median path of tokens that appear in our own samples | Tiny and biased by who traded. Not a narrative index |

Measured from call 3 (Solana meme basket, top 25 by market cap, 2026-12-04): median 30d change -31% (24 of 25 negative; super-inu-2 +50%), median 200d -48% (23 with a value, 2 positive), median 1y -66% (21 with a value, only neet positive at +62%). Call 8 (`solana-ecosystem`) mixes stablecoins, SOL, LSTs and tokenized funds, so it is not a narrative basket.

Interpretation caution: a 1y percent is a point-to-point change. It does not locate a peak. A narrative "peaked in March" needs proxy C.

### 4.3 What we can and cannot claim

Can claim:
- "This tag is X big today" (proxy A, with date).
- "The 25 largest Solana meme coins by market cap today are down a median 66% over 12 months" (proxy B, exact basket named, date, survivor caveat in the Method panel).
- With proxy C: "The Solana meme basket's market cap peaked in month M" and "was N% below that peak by December", for the named basket.
- For a wallet: its own entry and exit versus its own tokens' candles (already computed elsewhere).

Cannot claim:
- Total market cap of a narrative on a past date. Category membership is today's label, and delisted or dead tokens are missing (survivorship).
- That a long-tail category ("Animal", "Urban Dictionary") performed any way. They have no coin-level basket; their members mostly lack coin ids and OHLCV for the group would be our sample only.
- That a narrative "pumped" because of a launch event. We have no cause data.
- That the wallet "rode" a narrative on volume share. Not stored today.
- That a token belonged to a narrative at the time. Labels are as of today.

## 5. Launch timing

Inputs we hold or can get cheaply:

| Field | Source | Cost | Meaning |
|---|---|---|---|
| `launchpad_details.completed_at` | `info` (already received, kept in `TokenInfo.launchpad.completedAt`) | 0 | Graduation time off the bonding curve. 59 of 72 sampled tokens have it |
| First OHLCV candle | cached day candles (`CandleHistory.candles[0]`) | 0 | First day with a trade on a DEX pool. For graduated pump.fun tokens CLAUDE.md records that the earliest candle is the graduation hour, so this equals graduation, not the curve start |
| Peak candle | cached candle with max `high` (or max close) | 0 | Peak day inside the cached window. Highs are received and unused today |
| `pool_created_at` | `onchain/networks/solana/tokens/{mint}/pools` (call 4, mihao) | 1 per token | Returns up to 20 pools sorted by liquidity, not by date. mihao: 20 pools, earliest on page 1 is 2026-10-25T16:43:15Z (pumpswap) and others on meteora 2026-10-31, 2026-11-10. Page 1 gives only an upper bound on the first pool |

Worked case from stored data: mihao pool created 2026-10-25, 5FZfE9 bought 2026-11-02 and sold 2026-11-11 (`win`, 13.9x). So "you got in 8 days after the pool opened" is supported by the report plus one pools call; the free version is the first candle date.

Rules:
- "Early" = entry date minus launch date, in days, where launch = first candle (or `completed_at` if earlier is unavailable). Say "after it went live on a DEX". Never say "after launch" for graduated pump.fun tokens without the word "graduated".
- "Before the peak" = entry date earlier than the peak-candle date within the cached window, and exit later than entry. A candle window shorter than the hold (`maxPages`) weakens this: skip.
- Percent-of-the-run: (peak high − entry price) / (peak high − first-candle open) only if the ledger has an entry price and both candles are cached.

## 6. Recipes

Common inputs (all but the first already exist in `lib/report`): events or ledger per token (mint, first buy date, last sell date, USD in and out), `TokenInfo` extended with `categories` and `gtCategoryIds`, cached day candles per token, and a repo table `lib/content/narratives.ts` mapping category slugs (GT slugs and CoinGecko coin category ids) to a narrative bucket and a copy line (R1 supplies the buckets). Shared (global, not per wallet) lookups: `coins/categories` snapshot and `coins/markets` basket per narrative.

Cost shape: per wallet 0 new calls for 1 to 3 below, if `info` is already fetched for the token. Today `info` is capped at 12 per report, so only the top 12 tokens by volume get a category. Lifting the cap costs 1 call per extra token; I do not recommend it before measuring the call budget in `docs/research/cost-model.md` (CoinGecko is not the binding limit; Helius is, 117 to 125 wallets a day).

### R-A. "Narratives you rode"

- Inputs: tokens the wallet traded with at least $X volume, each token's categories, the narrative table.
- Endpoint and cost: `info` (already paid). 0 extra per wallet.
- Cache key: `cg:token_info:{mint}` (existing; bump the stored shape so old entries lacking categories are refetched), per token, TTL as now.
- Claim: "Your trades touched N narratives; the most-traded was <narrative> ($ volume, K tokens)". Wording says "tagged", e.g. "CoinGecko tags 4 of your tokens as Animal".
- Skip rule: fewer than 2 tokens with a narrative-grade tag, or narrative-grade tags on under 25% of the wallet's volume: skip (or show "Pump Fun" as a launchpad stat, not a narrative). A wallet with only "Pump Fun" gets the launchpad beat, not this one. Expect this to skip many pump.fun wallets (section 2.4).

### R-B. "Your top narrative vs its year"

- Inputs: R-A winner (by volume) plus the basket for that narrative.
- Endpoints and cost: per narrative once per day, global: `coins/categories` (1 call for all narratives) and `coins/markets?category=<id>&per_page=25&price_change_percentage=30d,200d,1y` (1 call per narrative). For 8 launch narratives that is 9 calls a day for every wallet. With proxy C add 1 `market_chart/range` per basket coin, one time (about 25 per narrative), cached.
- Cache keys: `cg:cat-snapshot:{utcDay}`, `cg:cat-basket:{categoryId}:{utcDay}`, `cg:coin-chart:{coinId}:{year}`.
- Claim, proxy B: "The 25 biggest <narrative> coins on CoinGecko are down a median X% over the last 12 months (basket: <ids>, as of <date>). You traded it N times and finished +/-$Y on it." Claim with proxy C adds the peak month. Always show the basket list and the survivor note.
- Skip rule: the narrative has no `category` basket in `coins/markets` (long-tail tags such as Animal, Urban Dictionary have none), fewer than 8 coins with a 1y value, or the wallet's net result on that narrative is not computable. Then show only the wallet's own result.

### R-C. "Early or late"

- Inputs: per narrative-tagged token: first buy date, launch date (first candle or `completed_at`), peak date.
- Endpoint and cost: cached candles and `completed_at`: 0. Optional `tokens/{mint}/pools` for a true pool date: 1 per token, only for the single token we name.
- Cache key: `cg:ohlcv:day:{mint}:before:{ts}` (existing) and `cg:token_info:{mint}`; pools: `cg:token_pools:{mint}` (new, TTL 7 days).
- Claim: "You bought <token> N days after it went live on a DEX (graduated N days before you)", and "N days before its peak day" when candles cover the peak.
- Skip rule: no first candle in the cache window, buy date earlier than the first candle (data gap), fewer than 3 candles, or token not graduated and no pool date. Do not average across tokens. Say "went live", not "launched", for graduated pump.fun tokens. Handles the thin-data case where the day candle history is truncated.

### R-D. "The narrative that burned you"

- Inputs: realized and unrealized loss per token from the ledger, mapped to narratives; graveyard death dates.
- Endpoint and cost: 0 extra (loss comes from the ledger and `info` tags).
- Cache key: same as R-A. Basket optional as in R-B.
- Claim: "Your worst narrative was <narrative>: $L across K tokens, N of them dead (last volume <date>)". Dead = last candle with volume above threshold (existing rule), not `reserve_in_usd`.
- Skip rule: top loss narrative covers under 25% of total loss, or only the "Pump Fun" tag explains it (then phrase as launchpad: "pump.fun picks cost you $L"), or fewer than 2 tokens in the group. A single-token "narrative" is just the token.

### R-E. "The narrative you missed"

- Inputs: the list of narratives with a proxy B or C basket that did well in 2026, minus the narratives the wallet touched.
- Endpoint and cost: same global basket calls as R-B, 0 per wallet.
- Cache key: `cg:cat-basket:{categoryId}:{utcDay}`.
- Claim: "A narrative you never traded: <narrative>. Its 25 biggest coins are up/down X% median over 12 months (basket, date)." Only name a narrative that actually did well; otherwise say nothing.
- Skip rule: this is the weakest beat. From call 3, every Solana meme basket is negative, so no honest "you missed the pump" for memes exists today. Run only if some narrative has a basket median clearly positive on 200d and 1y (stablecoin and tokenized-fund baskets are positive but are not narratives to miss). Never claim "you would have made X", because baskets are survivor-picked and a wallet could not have traded them equal-weight. Do not run for wallets with no overlap beyond a window, e.g. wallet history shorter than 3 months.

## 7. Recommended order

1. Extend `TokenInfo` with `categories` and `gtCategoryIds`, store in the extras per token (schema change), and add a cache version. Zero new calls. Enables R-A and R-D with the "Pump Fun" fallback.
2. R-C launch timing from data already cached. Zero calls.
3. Daily global snapshot and per-narrative `coins/markets` baskets (about 9 calls a day, shared). Enables R-B and R-E. Keep proxy C for a baked static file if the deck wants a curve.
4. Measure, with a re-bake of the three wallets, the real share of tokens and volume with a narrative-grade tag (needs per-token volume in extras and `categories` kept). Until then the numbers in section 2.3 are the only evidence and are not a sample of random wallets.

## 8. Noticed outside scope

- `data/cache/scout/http/` holds 1,633 raw HTTP bodies; useful as a free fixture set for category tests. The app cache (`data/cache/*.json`) holds only parsed shapes.
- `coins/categories` shows `solana-ecosystem` with market cap 0 and null change, while `coins/markets?category=solana-ecosystem` returns coins (stablecoins, LSTs, tokenized funds). Category aggregate and membership disagree; do not use it as a Solana narrative.
- `onchain/categories` contains tags that are 2026 narratives by name (`x402-protocol`, `the-bags-hackathon`, `pumpfun-bip-hackathon`, `world-cup-coins`, `tokenized-stocks`, `terminal-of-truths`); R1 may want those ids.
- `onchain/categories/{id}/pools` returned pools created minutes before the call (new-pool feed), so it is a live feed, not a membership list.
- Highs and lows in OHLCV are received but unused (already in S1); launch-timing and peak beats need them.

## Appendix: CoinGecko call log (9 of 15)

All `GET https://pro-api.coingecko.com/api/v3/<path>`, key from the environment (`set -a; source .env; set +a`), never printed. Credits not visible. Bodies in the scratchpad `r2/` folder. Zero Helius calls.

| # | Path and params | HTTP | Notes |
|---|---|---|---|
| 1 | `onchain/categories?page=1` | 200 | 50 categories, fields listed in section 3 |
| 2 | `coins/categories?order=market_cap_desc` | 200 | 783 categories, current only |
| 3 | `coins/markets?vs_currency=usd&category=solana-meme-coins&order=market_cap_desc&per_page=25&price_change_percentage=7d,30d,200d,1y` | 200 | 25 coins, 1y null for 4 |
| 4 | `onchain/networks/solana/tokens/4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump/pools?page=1` | 200 | mihao, 20 pools with `pool_created_at` |
| 5 | `coins/bonk?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false` | 200 | 16 `categories` |
| 6 | `onchain/categories?page=2` | 200 | 50 more, includes `pump-fun` |
| 7 | `onchain/categories?page=5` | 200 | empty |
| 8 | `coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=30&price_change_percentage=30d,1y` | 200 | 30 coins, mostly stablecoins and large tokens |
| 9 | `onchain/categories/ansem-launchpad/pools?include=base_token&page=1` | 200 | 20 pools, 19 included tokens |

Non-API evidence: local read of `data/cache/scout/http/*.json` (72 token `info` bodies, parsed offline), `data/cache/*.json` (9 parsed `TokenInfo` entries, no categories), `fixtures/report/*.json`.
