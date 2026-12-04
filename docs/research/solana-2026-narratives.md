# Solana in 2026: narratives, moments and year beats

Lane R1. Written 2026-12-04. Window: 2026-01-01 to 2026-12-04. English only.

Method in one paragraph: web search plus page fetches, no CoinGecko data (both CoinGecko MCP attempts failed, see Appendix B). Every fact has a URL and a publication date where I could read one. Search snippets are not page reads: items marked `S` come from a search result only, `P` means I fetched the page. "Single" means one source only. Token mint addresses are NOT confirmed by any source I read; the few listed are from memory and marked `unverified`, and they must be checked against CoinGecko (`onchain/.../tokens/{mint}/info`) before use.

## 1. The year in one paragraph

2026 was a bear year with a real-economy upgrade underneath. SOL opened near $124.5, tagged a daily high of about $146.5 on Jan 15, fell through $100 on Feb 4, crashed again on Feb 6, and bottomed around $61 to $62 on Jun 6 to 7, its weakest level since Nov 2023. It sits near $66 to $68 on Dec 4. Memecoins started the year hot (Pump.fun record volume Jan 6, WHITEWHALE run), then cooled: Solana DEX volume fell 31% in Q1 and 45% in Q2, then recovered 23% in Q3. The growth stories were tokenized stocks and RWAs, stablecoins and payments, ETFs and agent payments. The year's infrastructure story was speed: 200 ms slots (Oct 9) and Alpenglow on mainnet (Oct 21). The year's damage story was Drift ($285M, Apr 1) and the Step Finance treasury breach (Jan 31).

## 2. Narratives and sectors, with rough peaks

| # | Narrative | Rough peak | What the evidence says | Source (date) |
|---|---|---|---|---|
| N1 | Memecoin / Pump.fun cycle, first leg | 2026-01-06 to 2026-01-11 | Pump.fun DEX daily volume hit a record near $2.03B on Jan 6 (DefiLlama via press). WHITEWHALE crossed $100M market cap Jan 8, peaked near $200M Jan 11 (S). | Coinspeaker/DailyCoin via search (Jan 2026, S); KuCoin flash and CryptoBriefing via search (Jan 2026, S) |
| N2 | Memecoin fade | Q2 trough | Galaxy: Solana spot DEX volume -45% in Q2, lowest since Q3 2024; memecoins 15 to 20% of DEX activity. PUMP token all-time low Jun 6 at about $0.0013 (DefiLlama, single). | solanacompass.com Galaxy Q2 summary (2026-08-11, P); defillama.com/token/PUMP (S) |
| N3 | Pump.fun as the fee engine | Q3 | Pump.fun share of Solana app fees went 22% to 32% in Q1, $212M and about 38% in Q2, $121.5M and about 41% of app revenue in Q3. Revenue measures differ by source (fees vs revenue), see caveats. | solanacompass Galaxy Q1 (2026-06-02, P); Galaxy Q2 (2026-08-11, P); KuCoin on Blockworks Q3 (2026-10-16, P) |
| N4 | PUMP buyback and burn | 2026-04-28 | Pump.fun burned about 36% of supply (about $370M) and cut the buyback to 50% of revenue for a year. PUMP stayed flat despite buybacks. | theblock.co 2026-04-28 (S); coindesk.com 2026-04-29 (S) |
| N5 | Launchpad rivals | Early 2026 | Pump.fun regained over 70% of launches by Feb 2026 (single, blog). Bonk.fun fell from about 84% (mid 2025) to about 7% by year end 2025. Bags is the named 2026 challenger (promotional source). | publish0x (S, single); kucoin on Bags (S, single) |
| N6 | Tokenized stocks and RWAs | Q3 to Oct | RWA TVL +58% to over $2.5B in Q1; crossed $3B in June (Galaxy); record about $5B in Oct (Solana Foundation). Tokenized-equity DEX volume $5.8B in Q2 (+114%) and $7.1B in Q3 (Blockworks). Public equities overtook private credit as the largest RWA category (Q2). Issuers: Ondo Global Markets, Backed/Kraken xStocks. | solanacompass Q1 (2026-06-02, P); Q2 (2026-08-11, P); KuCoin on Blockworks Q3 (2026-10-16, P); solana.com Oct roundup (2026-11-06, S) |
| N7 | Stablecoins and payments | Sep to Oct | Supply $15.45B (Q1), $15.6B (Q2), record $17.51B in Sep (Foundation). Feb stablecoin transaction volume $650B, double the old record (Galaxy). USD1 +473% in Q1. Western Union USDPT launched 2026-05-04. Open USD launched 2026-09-30. Samsung Wallet USDC rollout, Fiserv/Bank of North Dakota settling on Solana (Oct). | solanacompass Q1 (P); theblock.co 2026-05-04 (S); KuCoin Q3 (P); solana.com Oct roundup (S) |
| N8 | ETFs and institutions | Aug | Spot SOL ETFs live since Oct 2025. Bitwise BSOL passed $1B AUM about Aug 26 to 28. Cumulative net inflow about $1.42B on Nov 10 (single). SOL ETFs went net negative around the Jun low. | theblock.co 2026-08-28 (S); chaincatcher via search (2026-11-10, S, single); kucoin Jun low (S) |
| N9 | AI agents and machine payments | Q1 to Q2 | Messari Q1: agents moved from experiment to measurable output. PlayBabylon: 490,000 trades from 1,171 agents in five days. Onchain Agent Registry (Mar). x402 and Stripe MPP both supported. ABOUT 15M agent-payment transactions (single outlet). No sign of a price peak for agent tokens. | beincrypto.com Messari Q1 (S); yellow.com (S, single); cryptonomist 2026-05-19 (S) |
| N10 | Perps and DEX wars | Q2 (inflated) | Solana holds about 1 to 3% of perps. Q2 perp volume $111B but about $90B was GMTrade airdrop farming. PropAMMs matched the combined USDC-SOL volume of four big CEXs in March (Galaxy, citing Jump). Prediction markets peaked early Feb (above $10M a week) then fell to $3 to 4M by Apr. Hyperliquid dominates. | solanacompass Galaxy Q1 and Q2 (P) |
| N11 | Consumer / mobile | 2026-01-21 | Seeker phone, SKR token airdrop (10B supply, 30% airdropped at launch, 90-day claim). 118,000 Seeker activations in Q1. | theblock.co 2026-01-20 (S); solanacompass Q1 (P) |
| N12 | DePIN | Flat | Combined revenue of tracked protocols about $2.8M in Apr; Helium Mobile and Hivemapper weakened, Render burns up. Not a standout narrative. | blog.syndica.io April 2026 (S) |
| N13 | Network speed and client diversity | Oct | 200 ms target slots Oct 9. Alpenglow live Oct 21. Frankendancer sunset tied to Alpenglow. Full Firedancer 11.64% of stake (Aug 10, single) vs 2.5% (Apr, single): disagree. | solana.com Oct roundup (S); cointelegraph 2026-10-21 (P) |
| N14 | Security | Jan, Apr | Immunefi: 13 Solana-only protocols hacked in 2026 for $347.4M, 85% from one exploit. | immunefi.com 2026-11-12 (P) |
| N15 | Gaming / NFTs | not found | No dated 2026 evidence found. Collector Crypt ($35M Q3 revenue) is the one gaming-adjacent app with a number. | KuCoin Q3 (P) |
| N16 | Liquid staking | not found | No 2026 narrative source found. Staking yield fell about 7% in Q2; stakers earned $495.0M in Q3. Not covered, leave out. | solanacompass Q2 (P); Messari/Blockworks Q3 via search (S) |

## 3. Token moments

Mints are not confirmed. Fill from CoinGecko before shipping.

| Date | Token | What happened | Mint | Source |
|---|---|---|---|---|
| 2026-01-06 | Pump.fun ecosystem | DEX volume record near $2.03B in a day | Pump.fun program, not a token | Coinspeaker/DailyCoin (S) |
| 2026-01-08 to 01-11 | WHITEWHALE | 50x in about a month; passed $100M Jan 8; peak about $200M Jan 11 | unknown, find by symbol | KuCoin, CryptoBriefing, The Defiant (S) |
| 2026-01-20 | WHITEWHALE | A top holder sold about $1.3M; price fell about 60% (single) | | beincrypto.com (S) |
| 2026-01-21 | SKR | Seeker airdrop, new token | unknown | theblock.co 2026-01-20 (S) |
| 2026-01-31 | STEP | Step Finance treasury breach (261,854 SOL unstaked, about $27M; other outlets say $30M to $40M). STEP fell 80 to 96%. Platform shut down in Feb. | unknown | cointelegraph, halborn, invezz 2026-02-24 (S) |
| 2026-01 | (unnamed) | A memecoin linked to a seizure-theft wallet fell 97% | unknown | cointelegraph (S, single) |
| 2026-02-11 | (various) | X $1M article winner accused of about $600K from Solana memecoin rugs | n/a | theblock.co 2026-02-11 (S) |
| 2026-04-01 | DRIFT | $285M exploit, 2/5 multisig without timelock; DPRK linked. Sources also say Apr 8 and $270 to 286M. | unknown | solanacompass Galaxy Q2 says Apr 1 (P); halborn (S) |
| 2026-04-28 | PUMP | $370M burn | `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn` unverified, from memory | theblock.co (S) |
| 2026-05-27 | (unnamed) | A rug-pull token jumped about 6,000% after creators were arrested (single, relayed) | unknown | dextools.io relay of Decrypt (S) |
| 2026-06-06 | PUMP | All-time low about $0.0013 | as above | defillama.com (S, single) |
| 2026-07-16 | TUNA | DefiTuna exploit, $569,601 USDC | n/a | certik.com (S) |
| 2026 | HNUT | Fell 99%, bundled rug (date unknown) | unknown | beincrypto.com (S) |

Established names that kept appearing in 2026 memecoin coverage (no verified performance): BONK, WIF, PENGU, PIPPIN, FARTCOIN. Weak sources only. Mints from memory, unverified: WIF `EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm`, BONK `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`, JUP `JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`.

Gap: I could not name the year's single biggest Solana token run or rug with a verified mint. The CoinGecko data to settle it is a `price_change_percentage_1y` list for the `solana-ecosystem` category plus the memecoin category (one call each). I could not make those calls.

## 4. Network and ecosystem events (dated)

| Date | Event | Source (date) |
|---|---|---|
| 2025-12-12 (prior year) | Full Firedancer on mainnet, announced at Breakpoint Abu Dhabi | search summary of The Block (S) |
| 2026-01-21 | SKR airdrop | theblock.co (S) |
| 2026-01-31 | Step Finance breach | cointelegraph (S) |
| 2026-02 (peak early Feb) | Solana prediction markets weekly volume above $10M | solanacompass Q1 (P) |
| 2026-02 | Stablecoin transaction volume $650B, record | solanacompass Q1 (P) |
| 2026-03 | Onchain Agent Registry launched with Quantu AI | beincrypto Messari Q1 (S) |
| 2026-04-01 | Drift exploit $285M | solanacompass Q2 (P) |
| 2026-05-04 | Western Union USDPT live on Solana | theblock.co (S) |
| 2026-06 | RWA supply crosses $3B | solanacompass Q2 (P) |
| 2026-07-30 | SIMD-0286: compute limit 60M to 100M units | solanacompass Q2 (P) |
| 2026-08-03 | SIMD-550 (disinflation) and SIMD-553 (burn) enter formal review | solanacompass Q2 (P) |
| 2026-08-12 | TeraSwitch routing failure: 28.83% of stake offline about 33 minutes; finality threshold is 33.34%; no halt | forklog.com 2026-08-12 (P) |
| 2026-08 | Record 216M non-vote transactions in one day (single, search summary) | analyticsinsight (S) |
| about 2026-08-26 to 28 | BSOL passes $1B AUM | theblock.co 2026-08-28 (S) |
| 2026-09 | Record stablecoin supply $17.51B (Foundation); Sep DEX volume $78.33B | KuCoin Q3 (P) |
| 2026-09-30 | Open USD launches on Solana | KuCoin Q3 (P) |
| 2026-10-09 | Target slot time 400 ms to 200 ms | solana.com Oct roundup (S) |
| 2026-10-21 | Alpenglow live on mainnet (about 13:54 UTC; Foundation says start of epoch 1064). Cointelegraph saw 6.6 s finality on the dashboard at press time, far above the 150 ms target. | cointelegraph 2026-10-21 (P); solana.com (S) |
| 2026-11-13 | Solana Community Awards, London | solana.com (S) |
| 2026-11-15 to 17 | Breakpoint 2026, Olympia London, first UK edition | solana.com Aug 27 post (S) |
| 2026-12-03 | Post-quantum security fears: SOL down 5 to 7% in a day, BTC briefly near $56k, about $56.5M SOL liquidations | coincentral, blockchain.news 2026-12-04 (S) |

Reliability: no network-wide outage for nine straight quarters through Q2 (Galaxy). Q3 and Q4 outage status not confirmed except the Aug 12 near-miss.
Throughput: Q1 about 25.3B transactions (Artemis via AMBCrypto, S, includes votes); Q3 8.78B non-vote (Blockworks).
Regulation: SOL spot ETFs live (since Oct 2025). Q1 mention of the CLARITY Act as a price driver is a forecast, not an event. I found no dated 2026 regulatory milestone I can vouch for. Treat as gap.

## 5. SOL's own year

| Date | Event | Price | Source |
|---|---|---|---|
| 2026-01-01 | Open | $124.52 | `docs/research/story-data-audit.md` Z28 (CoinGecko, fetched 2026-12-04) |
| 2026-01-14 to 15 | Year high (daily) | $146.51 daily; $148.27 intraday on Jan 15 | audit Z28 and C4. Press also puts the top on Jan 14 and about $145 to 146 (tradingkey, S): within a day, not a conflict. |
| 2026-02-04 | Breaks below $100 | n/a | cointelegraph/coinmarketcap (S, single) |
| 2026-02-06 | Worst day: $92.06 to $78.40, -14.8% (daily closes) | | audit Z32. One press item cites $67.60 intraday that day (S, single; unreconciled). |
| 2026-06-06 to 07 | Year low | $62.18 daily close, Jun 7 | audit Z28. Press: about $61 intraday, 31-month low, "Jun 6" in some, "Jun 7" in others (kucoin, S). |
| 2026-08 | Rally | SOL $74.5 to $101.7 (+36.5%) in August | audit Z33 |
| 2026-12-04 | Now | $68.79 (CoinGecko); press $66 to $68 | audit Z28; blockchain.news 2026-12-04 (S) |

Cross-check: all CoinGecko numbers in the audit are consistent with press, with the daily-vs-intraday caveat the audit already states. SOL all-time high is $295.9 in Jan 2025 (okx.com, S), out of scope. Standard Chartered cut its end-2026 target to $250 from $310 (Dec 4, S); not data, skip it in the deck.

## 6. How a wallet connects (data per item)

Wallet-level proof comes from the Helius trade list (blockTime, mint, side, USD). CoinGecko supplies the context side. Items marked CONTEXT cannot be tied to a wallet.

| Item | Link type | Data that proves it | Status |
|---|---|---|---|
| SOL open, high, low, worst day | any wallet | `coins/solana/market_chart/range` (already fetched) | context, plus "traded that day" check |
| Jan 6 Pump.fun volume record | trade in window | any trade with `protocol=pump_fun` (Helius parsed events) or `launchpad_details` present on the mint, `blockTime` Jan 4 to 8 | wallet link |
| WHITEWHALE run, crash | trade in window | trade on its mint (find via symbol search), OHLCV day candles Jan 1 to Jan 31 for peak and crash day | wallet link |
| Drift, Step breach | held or traded token | trades in DRIFT or STEP mint before Apr 1 or Jan 31; OHLCV for the drop | wallet link, rare. Otherwise CONTEXT |
| Alpenglow, Oct 9 slot change, Aug 12 outage | transaction in window | any signature with `blockTime` in the window; Oct 21 13:54 UTC and Aug 12 about 33 min | wallet link by timestamp only; the claim is "you were active", not "you benefited" |
| Jun 6 to 7 low | trade in window | buys in Jun 5 to 8 vs SOL daily low | wallet link |
| Feb 6 crash | trade in window | trades Feb 5 to 7, or none ("you sat it out") | wallet link or absence |
| Tokenized stocks, RWAs | token category | CoinGecko token categories or `coins/{id}` category on mints with a `coingecko_coin_id`; exact category slugs unverified | wallet link if the wallet traded xStocks or Ondo tokens, else CONTEXT |
| Memecoin vs other mix per quarter | wallet vs ecosystem | trade list by quarter, share in pump.fun or `launchpad_details` mints vs Galaxy quarterly DEX moves (-31%, -45%, +23%) | wallet link plus context |
| SKR airdrop | token received | SKR mint transfer to the wallet on Jan 20 to 21 (Helius transfers) | wallet link, Seeker owners only. Mint unknown |
| Pump.fun fee share, PUMP burn, buyback | none | protocol level | CONTEXT |
| ETFs, stablecoin supply, USDPT, Breakpoint, DePIN, AI agents | none | no wallet signal unless the wallet holds a named token | CONTEXT |

## 7. Ranked shortlist of year beats

Rank is strength times data reliability. Each beat needs the sample label "of the tokens we could price" where relevant. Beats 1 to 4 reuse data the pipeline already holds.

1. **"January's memecoin fever"**: Did you trade Jan 1 to 14, the week Pump.fun hit its record day (Jan 6)? Recipe: count swaps with `blockTime` in window, split by `protocol=pump_fun`. Honest copy: "the ecosystem did $2B in one day; you did N swaps". Context line is the single-source record, so label it "per DefiLlama".
2. **"You bought the bottom (or missed it)"**: Any buy in Jun 5 to 8 when SOL hit its 31-month low. Recipe: SOL daily series min date, filter wallet buys by date, report SOL return since that day (uses `sol-hold.ts` data). Works for thin wallets.
3. **"Where you were on Feb 6"**: SOL's worst day, -14.8%. Recipe: trades on Feb 5 to 7 or none; "you sat that out" is also a result (audit Z32).
4. **"In before the peak"**: per token, first buy before the token's OHLCV peak day, and sold before or after. Recipe: OHLCV highs, the existing counterfactual. Extend with a calendar of narrative peaks as chapter labels.
5. **"Your year by narrative"**: classify each priced token as memecoin (pump.fun origin), tokenized stock, stablecoin, major, other. Recipe: `launchpad_details` presence, CoinGecko category on listed coins, otherwise "unclassified" (state the share). Compare to the year's mix. Needs category verification.
6. **"The year the chain got faster"**: If the wallet had any transaction on Oct 21 (Alpenglow) or Oct 9 (200 ms slots), say so with the date. Recipe: signature `blockTime`. Weak claim, strong visual; do not say it made anything faster for the wallet.
7. **"You survived the graveyard"**: Tokens that died in 2026 and the month they died, laid over the year timeline. Recipe: existing death date (last volume above threshold) from OHLCV, plot against SOL's curve.
8. **"Rugs we saw coming"**: For a wallet that held STEP before Jan 31 or DRIFT before Apr 1. Recipe: trade list on those mints plus OHLCV drop. Rare; show only when matched, else fall back to context.
9. **"Season check"**: Q1 memecoin heat, Q2 cold, Q3 tokenized assets. Compare the wallet's quarterly swap count and memecoin share with Galaxy's DEX changes (-31%, -45%, +23%). Mostly context; label it as such.
10. **"Seeker day one"** (only if the SKR mint is confirmed): received SKR on Jan 20 to 21. Tiny audience, delightful when it hits.
11. **"Tokenized stock trader"** (only if category data verifies): any trade in xStocks or Ondo tokens, versus a year where the category did $5.8B (Q2) and $7.1B (Q3). Recipe: CoinGecko category, mint list.

## 8. Contradictions and weak spots

- Drift exploit: Apr 1 (Galaxy Q2 page, P) vs Apr 8 (some outlets); $270M to $286M. Use "April 1, about $285M" with Galaxy as source.
- Step Finance loss: $26M to $40M by outlet. Use the on-chain 261,854 SOL.
- SOL low: Jun 6 (some press) vs Jun 7 (CoinGecko daily). Use the CoinGecko date.
- Tokenized-asset volume: $5.8B (Blockworks Q2, DEX volume) vs $10B in June alone (Solana Compass, "95% of on-chain equity volume"). Different definitions; use Blockworks.
- Stablecoin supply Q3: headline $16.8B vs body $17.51B (same KuCoin page).
- Application revenue Q2: $552M (Galaxy, fees) vs $201.5M to $228.4M (Blockworks, revenue). Fees and revenue differ; never mix.
- Full Firedancer stake: 11.64% (Aug 10) vs about 2.5% (Apr). Different dates, still a large jump; avoid a number in the deck.
- Alpenglow finality: the dashboard showed 6.6 s at press time vs the 150 ms target. Do not claim 150 ms as an achieved number.
- Messari Q3 page vs Blockworks PDF: author attribution unclear.

## Appendix A: search log (WebSearch "standard" unless noted)

Queries (about 26): 2026 year in review; Alpenglow mainnet; pump.fun revenue and PUMP burn; Galaxy Q2 2026; Q3 2026 reports; SOL June low; Q1 2026 AI agents; Solana hacks 2026; memecoin top; Step Finance; Breakpoint 2026; Firedancer; launchpad market share; Feb 6 crash; outage and records; best tokens (extended); rug pulls; Dec 2026 news (extended); SOL ETF milestones; Foundation Oct roundup; SKR; DePIN; WHITEWHALE; Jan 15 high; perps; Pump.fun record volume; Western Union.
Pages read (P): solanacompass Galaxy Q1 (2026-06-02) and Q2 (2026-08-11); immunefi.com (2026-11-12); KuCoin Q3 blog (2026-10-16); forklog.com TeraSwitch (2026-08-12); cointelegraph Alpenglow (2026-10-21); cointelegraph memecoin-crime article (that one is dated 2025-02-21, LIBRA belongs to 2025, excluded).
Fetch failures: solana.com April roundup (HTTP 429), cryptopotato, beincrypto (HTTP 403).

## Appendix B: CoinGecko call log (budget 10, used 0 successful)

| # | Call | Result |
|---|---|---|
| 1 | `coins/categories` (via MCP `execute`) | failed, "Deno is required for code execution but was not found". No HTTP request was made. |
| 2 | `coins/markets` category `solana-ecosystem` with 30d and 1y change (via MCP `execute`) | same failure |

I did not read `.env` or call the API by another route. These two calls are the first thing to rerun once the MCP's Deno dependency is installed: they answer the biggest token-moment gap in section 3.
