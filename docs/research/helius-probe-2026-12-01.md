# Helius probe, 2026-12-01

Live probe with this project's Helius key (plan tier unknown: no plan or credit data is exposed by the API). 68 Helius calls (budget 150), 7 CoinGecko calls (budget 30). Raw bodies: `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/helius-probe/` (files `hNN-*.json`, `cgNN-*.json`). Reusable script: `scripts/probe-helius.sh`. All hosts: `https://mainnet.helius-rpc.com` (RPC, Parsed Events, legacy Enhanced) and `https://api.helius.xyz` (Wallet API). Keys go in `?api-key=`. Docs: https://www.helius.dev/docs/rpc/gettransactionsforaddress, https://www.helius.dev/docs/parsed-events, https://www.helius.dev/docs/billing/credits, https://www.helius.dev/docs/billing/rate-limits (see `helius-api.md`).

## Q1. getTransactionsForAddress

**It exists and works on this key (HTTP 200, no plan error); a 2026-01-01 to now filter returns the whole year in one call for Hq48.**

Request that works (POST `/?api-key=`, JSON-RPC):
`{"method":"getTransactionsForAddress","params":["<addr>",{"transactionDetails":"full","limit":1000,"sortOrder":"asc","encoding":"jsonParsed","maxSupportedTransactionVersion":1,"filters":{"blockTime":{"gte":1767225600}}}]}`
- `transactionDetails`: `signatures` and `full` accepted. `accounts` and `none` are rejected with `-32602 "Expected end of params, got [{...}]"` (misleading text; the value is the cause).
- `limit` max 1000 in both modes; 1001 returns `-32602 "Invalid limit: You can only request up to 1000 transactions at a time"` (HTTP 200, JSON-RPC error).
- `sortOrder` asc/desc OK. `filters.blockTime` with `gte`/`lte` OK. `filters.slot` `{gte,lte}` OK (3 sigs returned). `filters.status:"failed"` OK (returned txs with `err:{"InstructionError":[4,{"Custom":6001}]}`). `filters.tokenAccounts:"balanceChanged"` OK.
- Hq48 2026-01-01 to now: 78 transactions in ONE call (`full`, 0.54 s, 830,708 bytes). `paginationToken` came back non-null (`"476299228:456"` = slot:transactionIndex of the last item) although the page held only 78 of 1000; round trip with it returned `{"data":[],"paginationToken":null}`.
- Round trip with a real second page (GxDC window, `limit:20` asc): page 1 and page 2 do not overlap, and page1+page2 equal the first 40 signatures of the full 83-tx fetch.
- `maxSupportedTransactionVersion:0` fails with `-32015 "Transaction version (1) is not supported ... try maxSupportedTransactionVersion: 1"` as soon as the result set contains a version-1 transaction (seen with `tokenAccounts:"balanceChanged"` on Hq48; HTTP 200 + error body). Version-1 transactions exist on mainnet now (`version` field values seen: `"legacy"`, `0`, `1`).
- `encoding:"json"` works; `meta` then has `loadedAddresses` and `message.accountKeys` is a plain string list. `jsonParsed` gives account keys as objects `{pubkey, writable, signer, source}` with lookup-table accounts resolved.
- 1,000 `full` tx page (bot m7Vm...): 1.04 s, 9,582,810 bytes. 1,000 `signatures` page: about 0.5 s, 230 to 255 KB.

Shape of one `full` item (top level): `transaction, meta, version, slot, transactionIndex, blockTime`.
- Signature: `transaction.signatures[0]`. Block time: top-level `blockTime` (unix s).
- Instructions: `transaction.message.instructions[]` (jsonParsed: `program, programId, parsed{type,info}` or raw `accounts, data`). Inner instructions: `meta.innerInstructions[{index, instructions[]}]`.
- Token balances: `meta.preTokenBalances[]` / `meta.postTokenBalances[]`, each `{accountIndex, mint, owner, programId, uiTokenAmount{amount, decimals, uiAmount, uiAmountString}}`. SOL: `meta.preBalances/postBalances` (lamports, indexed like `accountKeys`), `meta.fee`, `meta.err`, `meta.logMessages`, `meta.computeUnitsConsumed`, `meta.costUnits`.
- `signatures` mode item: `signature, slot, transactionIndex, err, memo, blockTime, confirmationStatus`.
- `tokenAccounts` option: default (none) returns only txs that name the wallet in their account keys. `balanceChanged` on Hq48 returned 86 vs 78: 8 extra txs, all version-1, all Token-2022 unsolicited 1000-unit airdrops into the wallet's token account and their later closes (payers `G8eWEU`, `6Dp9t5`, `9MPiXC`; program `G2GMMDKk`); 5 of the 8 fall in the Nov 30 window.
- Full response saved as fixture: `h02-hq-full-2026-p1.json` (78 tx, Hq48). Small excerpt: `h35-hq-full-json-encoding.json`.

## Q2. Comparison on the same window

**Helius sees every CoinGecko row's transaction (CoinGecko-only = 0); Helius additionally sees 21 non-swap transactions on Hq48 and 23 on GxDC (2 failed swaps, 21 incoming dust or SOL receipts).**

Method. Hq48: CoinGecko `GET /onchain/networks/solana/wallets/Hq48.../trades?from=1793577600&to=1796083199&per_page=300` (2026-11-02 to 2026-11-30 23:59:59; returns the same 16 `tx_hash` values as the earlier probe's file 20; the original probe's from/to were not recorded). Hq48 has no tx earlier in 2026 on Helius (first is 2026-11-30T00:06:55Z) and the CoinGecko Jan, Jun, Nov-1 windows were empty, so the window start does not matter. Helius: `getTransactionsForAddress` `full`, `blockTime >= 2026-01-01`, filtered locally to `blockTime <= 1796083199`. GxDC is dense (300 CG rows in about 20 minutes), so a 15-minute slice was used: 2026-01-29T23:45:00Z to 23:59:60Z (`from=1769730300&to=1769731200`), same bounds on the Helius `blockTime` filter. Swap = tx invokes (top level or inner) any of the 7 program ids below.

Program ids verified as `programId` strings in live responses: Jupiter v6 `JUP6Lk...` (62 tx), PumpSwap `pAMMBay...` (24), Raydium CLMM `CAMMCzo5...` (14), Orca Whirlpool `whirLbMi...` (21), Raydium AMM `675kPX9M...` (20), Meteora DLMM `LBUZKhRx...` (21), pump.fun bonding curve `6EF8rrec...` (log lines `Instruction: Buy`/`Sell`, FKeyMdbp and 28K7hJ below). Also seen, not in the list: `CPMMoo8L3F...` (Raydium CP, named by Parsed Events), `cpamdpZCGK...` (CoinGecko dex `meteora-damm-v2`), `pfeeUxB6...` (pump fees program).

| Metric | Hq48 (30-day window) | GxDC (15-min slice) |
|---|---|---|
| Helius tx total (default `tokenAccounts`) | 37 | 83 |
| Helius swap tx (7 programs) | 16 (all PumpSwap) | 62 (all Jupiter v6; 2 failed) |
| CoinGecko rows | 16 | 203 |
| CoinGecko distinct `tx_hash` | 16 | 60 |
| Signatures in both | 16 | 60 |
| Only in Helius | 21 | 23 |
| Only in CoinGecko | 0 | 0 |
| CG rows per tx | 1 each | 2: 5, 3: 35, 4: 12, 5: 8 txs |

Helius-only, Hq48 (21): 16 transactions that route SOL through a temporary wSOL account (`createAccountWithSeed` + `initializeAccount` + `closeAccount`; 15 move 17.9 to 38.0 SOL out of the wallet to `7k4nqE...`, 1 brings 100 SOL in) and 5 transactions of 18 to 19 one-lamport `system:transfer` dust (fee payer `CStW4F...`). With `tokenAccounts:"balanceChanged"` add 5 more in this window (Token-2022 airdrops and their closes above).
Helius-only, GxDC (23): 2 failed Jupiter swaps (`Custom 6001`, `err` set, no CG row); 20 incoming system transfers of 890,880 lamports from third parties (plus a small second transfer of 30,000 to 51,000 lamports); 1 tx of 16 one-lamport transfers.

Hop counts (GxDC, 60 shared txs, `POST /v1/parsed-events/transactions` in one call, all `parserStatus OK`): Parsed Events `inner_swaps` total 210 vs CoinGecko rows 203. Equal count in 55 txs; CoinGecko has fewer legs in 5 txs: `66BpYv1c` (Parsed Events 4 hops: Raydium CP, pump_amm, Whirlpool, Raydium CP; CoinGecko 2 rows, both `raydium`), `38eXLHrG` (4 vs 3), `4TXitk4X` (3 vs 2), `4srkrYPs` (4 vs 2), `zacR46uf` (4 vs 3). In `66BpYv1c` the CoinGecko rows are the first and last hop; the middle `pump_amm` and `Whirlpool` hops are absent.

## Q3. Swap parsing

**Per-mint net balance deltas for the wallet (pre/post token balances plus lamports) reproduce the wallet's side exactly for simple swaps; they cannot give a pool-side price or hop path, and circular Jupiter routes collapse to a single wSOL delta. A non-deprecated parser exists: Parsed Events `POST /v1/parsed-events/transactions` (HTTP 200, returns swap summaries incl. Jupiter hops and pump.fun).**

Delta rule used: for the wallet as `owner`, `post - pre` `uiAmountString` per mint; native SOL = `postBalances[i] - preBalances[i]` (plus `fee` when the wallet is the fee payer).
- Hq48 sell `UHihPi9u...`: wallet delta -1,280,419.565225 GROKTIMUS and +18.677665365 SOL; CoinGecko row 1 (pumpswap): -1,280,419.565225 and +18.677665365. Identical.
- Hq48 sell `3uu6xd5J...`: -1,192,873.186514 and +18.879266317 SOL vs CoinGecko -1,192,873.186514 and +18.879266317. Identical.
- Hq48 buy `4zq78ukh...`: wallet +32,216,508.929771 token and -80.7045069 SOL; CoinGecko row: +32,216,508.929771 and -79.943598569 SOL. Gap 0.761 SOL. Parsed Events `tokenTransfers` for that tx show the pool leg (79.943598569 wSOL) plus further wSOL transfers to other accounts (0.019946008, 0.718056275, ...), i.e. fee transfers; Parsed Events summary says "swapped 80.70154686 SOL" (`in_amount 80701546860`, `kind buy`, `protocol pump_fun_amm`). CoinGecko rows are pool-side amounts; on buys they exclude these fees.
- GxDC, all 60 txs: non-SOL mint nets from balance deltas equal the CoinGecko legs' net in 39; in 21 the wallet has no non-SOL delta while the CoinGecko legs leave a residual in an intermediate mint (example `2qLZrUGZ...`: 3 CG legs, USDC residual +0.003398, wallet USDC delta 0). Cause of the residual (fees, tip, or an unlisted hop) is not determined. These are arbitrage loops (start and end mint wSOL); the wallet delta is one wSOL number. 5-leg example `2kHqAPyK...`: wallet wSOL +0.000032017 and native SOL -0.00088588; CoinGecko net +0.000081703.
- Parsed Events swap summary shape: `[{signature, parserStatus, parsed:{slot, blockTime, fee, feePayer, transactionStatus, error, nativeTransfers[], tokenTransfers[], summary, instructions[]}}]`. `summary = {type:"swap", description, parsedData:{type, protocol, kind, in_amount, actual_out_amount, input_mint, output_mint, inner_swaps[{amm_program_id, amm_program_name, input_amount, output_amount, input_mint, output_mint}]}}`; `summary` is `null` for non-swaps (Hq48 close-account tx). Seen `protocol`: `pump_fun_amm`, `jupiter`, `pump_fun`; `kind`: `buy`, `sell`, `swap`, `buy_exact_quote_in`. 60 of 60 GxDC Jupiter txs parsed. Jupiter circular route `66BpYv1c`: `input_mint` and `output_mint` both wSOL, 3,622,571 in, 3,634,756 out. Whether the amounts are wallet-side is not guaranteed (docs caveat in `helius-api.md`): a pump.fun sell `3JEjv6aa` names `3xtooA5i...` as the seller while wallet 28K7hJ's token balance also drops to 0 in that tx (unexplained).
- Body: `POST /v1/parsed-events/transactions` `{"transactions":[<60 sigs>]}`: 1 call, 1.07 s, 3.26 MB. `POST /v1/parsed-events/transaction-history` `{"address","limit","sortOrder","paginationToken"}` returns `{data[], paginationToken}`; `limit:5` worked.
- Legacy Enhanced is NOT dead on this key: `POST /v0/transactions` and `GET /v0/addresses/{a}/transactions?limit=5` returned 200. For the 4-hop Jupiter tx `66BpYv1c` it returned `type:"SWAP"`, `source:"PUMP_AMM"`, `description:""`, `events:{}` (no `events.swap`); also has `accountData[].tokenBalanceChanges`. Keys: `description,type,source,fee,feePayer,signature,slot,timestamp,tokenTransfers,nativeTransfers,accountData,transactionError,instructions,lighthouseData,events`.
- Wallet API `GET api.helius.xyz/v1/wallet/{a}/history?limit=5`: 200, items `{signature, timestamp, slot, fee, feePayer, error, balanceChanges[{mint, amount (decimal, signed), decimals}]}`, plus `pagination`.

## Q4. Pump.fun bonding-curve wallets

**Found two low-volume wallets with bonding-curve buys in 2026. CoinGecko DOES return `pump-fun` rows for them: 8 of 8 swaps for one wallet, 2 of 5 for the other. This contradicts the CLAUDE.md line "wallet trades miss pump.fun bonding-curve swaps".**

Path (not the CoinGecko route): `getTransactionsForAddress` on the program id `6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P`, `full`, `status:succeeded`, `limit:200` desc, filtered to txs with the program at top level and a `Instruction: Buy` log: 12 buys, 11 distinct fee payers. Then `signatures` count for 2026 per payer (9 payers queried; counts 35, 70, 95, 140, 228, 510, 1000+ x3). Chosen: lowest counts. (Whether either is a human is not established.) Calls on Q4: 13 Helius, 3 CoinGecko.
- Wallet `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`: 35 tx in 2026 (first 2026-10-02). Example buy `3YwqVRnEZRy7ARVCKiqBP8VtnXX6ud8pNBnqqKXtCCFw2MUVzgq4V5GB9rXcttUSLjnsEsAq7cufNbLWmarUP6ZU` (1.456888888 SOL for 24,702,214.937114 `J1cnn2hi...`, version 0). 2026 totals: 8 successful bonding-curve buys, 5 successful sells, 5 failed sells, 1 other; no PumpSwap. CoinGecko window 2026-10-02 to 10-31 (`from=1790899200&to=1793404800`): 8 rows, all `pool_dex:"pump-fun"`; Helius in that window: 8 successful curve swaps (5 buys, 3 sells), 8 of 8 signatures match, CoinGecko-only 0.
- Wallet `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`: 70 tx in 2026. CoinGecko window 2026-10-06 to 11-05 (`from=1791244800&to=1793750400`): 5 rows (2 `pump-fun`, 3 `pumpswap`), `include_anomalous=true` also 5. Helius in window: 13 successful swaps (3 curve buys, 2 curve sells, 8 PumpSwap). Of the 13: version-0 txs 4 of 4 in CoinGecko; version-1 txs 1 of 9 in CoinGecko. Missing ones include curve buy `21rUUtKudkVSZ...` (version 1). Correlation only; cause not established.
- Hq48 and GxDC txs were `legacy` or `0` only, and all of those swaps were in CoinGecko.

## Q5. Credits and limits

**No rate-limit or credit headers exist; only status codes 200 were seen, including for JSON-RPC errors.**
- Response headers on RPC/Parsed Events/legacy: `date, content-type, content-length, cf-ray, cf-cache-status, server, vary, zid, set-cookie, alt-svc`. Wallet API: `content-type, content-length, zid`. Errors (limit 1001, version, bad `transactionDetails`) return HTTP 200 with a JSON-RPC `error` body.
- Burst of 15 concurrent `getSlot` calls: 15 x 200, no 429 (docs: 10 req/s RPC on Free, 50 on Developer; this key's tier is unknown).
- Credits per docs (`helius-api.md`): `getTransactionsForAddress` full 10 per 100 tx, signatures 10 flat, failed calls free; Parsed Events 10 per request; Wallet API 100 per request; legacy Enhanced 100 per request; DAS 10. Actual consumption is not observable from the API.
- Timing: signatures 1,000 about 0.5 s; full 1,000 tx 1.04 s (9.6 MB); Parsed Events 60 sigs 1.07 s.
- Depth on bots (signatures, `blockTime >= 2026-01-01`, asc, 1 call each): m7Vm... 1,000 sigs cover 2026-01-01T01:11Z to 01-03T18:15Z (about 2.7 days; a year is on the order of 100+ calls); FkaLn... 1,000 sigs cover 2026-02-10 to 2026-04-09, token present. `getSignaturesForAddress` limit 1000 OK, 1001 returns `"Invalid limit: 1001 must be in [1, 1000]"`.

## Q6. DAS and prices

- `getAsset` (GROKTIMUS `569Mcff...pump`): keys `last_indexed_slot, interface, id, content{$schema, json_uri, files, metadata{name,symbol,description,json_name}, links}, authorities, compression, grouping, royalty, creators, ownership, supply, mutable, burnt, mint_extensions, token_info{symbol, supply, decimals, token_program, price_info{price_per_token, currency:"USDC"}}`. GROKTIMUS price_info 8.762729e-05 vs CoinGecko `onchain/simple/.../token_price` 0.0000910534 (same minutes). WIF: Helius 0.13801017, CoinGecko 0.13805057.
- `getAssetsByOwner` (Hq48, `showFungible`, `showNativeBalance`, limit 1000): `total, limit, page, items[]` (1 item) and `nativeBalance{lamports, price_per_sol, total_price}`.
- Wallet API `/v1/wallet/{a}/balances?limit=100`: items `{mint, symbol, name, balance, balanceRaw, decimals, usdValue, pricePerToken, logoUri, tokenProgram}`, `totalUsdValue`, `pagination{page, limit, hasMore}`. A long-tail mint (CLAUDIA in FKeyMdbp) had `pricePerToken` 1.0097325e-05; an airdrop token (SPOTIFY WRAPPED on Hq48) had `null`.

## What differs from docs/research/helius-api.md

- `getTransactionsForAddress` works on this key; `limit` 1000 confirmed; unlisted: `transactionDetails` values other than `signatures`/`full` fail; `paginationToken` is returned on a non-full last page and the follow-up is empty.
- `maxSupportedTransactionVersion:1` is required in practice (version-1 txs exist; `0` errors with `-32015`).
- Legacy Enhanced API still responds (200); `events` is `{}` for a Jupiter multi-hop swap, `source` mislabeled `PUMP_AMM`; PUMP_FUN/METEORA enum question stays open for legacy.
- Parsed Events request bodies and response shapes are now known (Q3). `summary` carries `kind` values beyond buy/sell, and `inner_swaps` for Jupiter.
- `getAsset` `price_info` field names resolved (`price_per_token`, `currency`).
- Wallet API `history` and `balances` are available on this key.
- Unverified item 3 (Free plan availability) remains unknown: the key's plan is not inspectable.

## CoinGecko vs CLAUDE.md "Data layer facts"

- "Wallet trades miss pump.fun bonding-curve swaps": not true for FKeyMdbp (8 of 8) and partly for 28K7hJ (2 of 5); misses correlate with version-1 transactions (unexplained).
- "Split multi-hop swaps into one row per pool hop, no aggregator label": confirmed; and 5 of 60 Jupiter txs had fewer CG rows than Parsed Events hops (7 of 210 hops absent).
- CoinGecko buy amounts for PumpSwap are pool-side and exclude protocol/creator fees (0.761 SOL on an 80.7 SOL buy).

Calls made: Helius 68 (62 interactive, 6 from the `scripts/probe-helius.sh` test run), CoinGecko 7 (one was a 400 for a future `to`).
Raw files: `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/helius-probe/`
