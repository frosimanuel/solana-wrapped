# Helius API research for Solana Wrapped

Source: Helius docs, fetched 2026-12-01

Hosts: `docs.helius.dev` 307-redirects to `www.helius.dev/docs` (same content). All URLs below are under `https://www.helius.dev/docs/`. Pages read: enhanced-transactions/{overview,parse-transactions,transaction-history}, api-reference/enhanced-transactions/{gettransactions,gettransactionsbyaddress}, faqs/enhanced-transactions, rpc/{gettransactionsforaddress,historical-data}, parsed-events (+ parsed-response, guides/migrate-from-enhanced-transactions), wallet-api/{history,balances}, billing/{credits,rate-limits}, pricing (www.helius.dev/pricing), DAS getAsset / getAssetsByOwner / getTokenAccounts, webhooks/transaction-types.

## KEY FINDING: Enhanced Transactions API is deprecated

The docs call it "a legacy product in maintenance mode", "no longer receiving new parser types". Replacement: **Parsed Events API** (`/v1/parsed-events/*`) for parsing and **`getTransactionsForAddress`** for history. Do not build the core on the legacy API.

## Endpoints

| Method | Returns | Limits | Credits |
|---|---|---|---|
| `GET /v0/addresses/{address}/transactions` (Enhanced, legacy) | Parsed history (type, source, events, transfers) | `limit` 1-100 (default 10). Pagination is `before-signature` / `after-signature` (NOT `before`/`until`). Also `sort-order`, `gt/gte/lt/lte-time`, `gt/gte/lt/lte-slot`, `token-accounts` (none/balanceChanged/all), `commitment` (finalized/confirmed). Can return an "error: failed to find events within search period" with a `before-signature` to continue: loop until done | 100 (credits page); free-tier availability not stated |
| `POST /v0/transactions` (Enhanced, legacy) | Parse by signature | Body `{"transactions":[sigs]}`, max 100 sigs | 100 (credits page) |
| `POST /v1/parsed-events/transactions` | Parse signatures (replaces Enhanced) | Body fields not documented on overview page | 10 / request, all plans incl. Free |
| `POST /v1/parsed-events/transaction-history` | Parsed history per address | Request fields and limits not seen | 10 / request |
| `POST /v1/parsed-events/scan` | Matches by program or mint (`match.programs`, `match.mints`) | up to 1,000 tx scanned per page; default 10,000-tx scan | 10 + 1 per page scanned (max ~20 for a default scan) |
| `getTransactionsForAddress` (RPC) | `signatures` (default) or `full` (getTransaction-shaped `meta`) | **limit max 1000 both modes**; `paginationToken` ("slot:position"); `sortOrder` asc/desc; filters `slot`, `blockTime` (gte/gt/lte/lt/eq, unix), `signature`, `status` (succeeded/failed/any), `tokenAccounts` (none/balanceChanged/all; not before slot 111,491,819), `tokenTransfer` {with, direction, mint, amount}; `encoding` jsonParsed ok; `maxSupportedTransactionVersion:1` needed for v0; no batch requests | full: 10 per 100 tx (min 10); signatures-only: 10 flat; failed calls free. Plan availability not stated |
| `getSignaturesForAddress` | Signatures only, no associated token accounts | max not stated in Helius docs (standard Solana: 1000) | 1 |
| `getTransaction` | Raw tx | - | 1 |
| `GET api.helius.xyz/v1/wallet/{address}/history` (Wallet API, beta) | Per-tx `balanceChanges` [{mint, amount (decimal), decimals}], fee, feePayer, error | limit 1-100; `before`/`after` cursors; `type` filter (~35 types incl. SWAP); `tokenAccounts` default balanceChanged | 100 / request |
| `GET /v1/wallet/{address}/balances` | Holdings with `pricePerToken`, `usdValue` | limit 1-100, paged | 100 / request |
| DAS `getAsset` | Metadata (`content.metadata` name/symbol; `token_info` supply, decimals, token_program, authorities; `price_info` mentioned) | - | 10 |
| DAS `getAssetsByOwner` | Assets by owner | limit max 1000; page or before/after cursor; `options.showFungible`, `showNativeBalance`, `showZeroBalance` | 10 |
| DAS `getTokenAccounts` | Token accounts by owner/mint (address, mint, owner, amount, frozen) | max limit not stated; page/cursor | 10 |
| `getTransfersByAddress` | Parsed SOL/SPL transfer history | - | 10; Developer plan or higher only |

## Swap parsing shape

**UNVERIFIED for the legacy Enhanced shape.** I could not retrieve a page showing `events.swap` (the response-schema reference page, parse-transactions page and webhook types page do not include it). The fields `nativeInput/nativeOutput/tokenInputs/tokenOutputs/tokenFees/nativeFees/innerSwaps` and `accountData[].tokenBalanceChanges` are NOT confirmed by this fetch. To confirm: call `POST /v0/transactions` on one known Jupiter multi-hop signature and inspect the JSON.

What the docs DO confirm:

- Enhanced `SWAP` sources documented (webhook types): ELIXIR, JUPITER, FOXY, ALDRIN, HADESWAP, RAYDIUM. The `source` filter enum also lists ORCA, LIFINITY, SABER, SERUM, CROPPER, CREMA, MERCURIAL, SAROS, among others. **PUMP_FUN and METEORA do not appear in the enum or the SWAP source list** (the type enum has Meteora-style names like ADD_LIQUIDITY_BY_STRATEGY, so DLMM exists only as liquidity types). Coverage of pump.fun/Meteora swaps in Enhanced is therefore UNVERIFIED and likely partial. Test on real wallet signatures.
- Type enum is huge (~600 values). Relevant: SWAP, SWAP_EXACT_OUT, SWAP_WITH_PRICE_IMPACT, TRANSFER, ADD_LIQUIDITY, REMOVE_LIQUIDITY, STAKE_SOL, UNSTAKE_SOL, BURN, CLOSE_ACCOUNT, NFT_SALE, UNKNOWN.
- Parsed Events swap payload (`parsed.summary`, lowercase type):

```json
{
  "summary": {
    "type": "swap",
    "description": "...",
    "parsedData": {
      "protocol": "...", "kind": "...",
      "in_amount": "...", "actual_out_amount": "...",
      "input_mint": "...", "output_mint": "...",
      "inner_swaps": [
        { "amm_program_id": "...", "amm_program_name": "...",
          "input_amount": "...", "output_amount": "...",
          "input_mint": "...", "output_mint": "..." }
      ]
    }
  },
  "nativeTransfers": [{ "fromUserAccount": "", "toUserAccount": "", "amount": 0 }],
  "tokenTransfers": [{ "fromUserAccount": "", "toUserAccount": "", "fromTokenAccount": "", "toTokenAccount": "", "rawTokenAmount": "", "decimals": 0, "tokenStandard": "", "mint": "" }]
}
```

- Multi-hop: Parsed Events shows `inner_swaps[]` inside one swap summary (confirmed). Whether Jupiter multi-hop is ONE swap with `innerSwaps` in the legacy Enhanced API: UNVERIFIED (migration guide says innerSwaps has "no direct equivalent documented").
- **Caveat from the docs**: swap amounts are "venue-reported and are not the amounts the user's wallet actually sent or received"; for exact amounts compare token-account balances before/after. So per-mint net deltas must come from balance changes (Wallet API `balanceChanges`, or `meta.preTokenBalances/postTokenBalances` from `getTransactionsForAddress` full mode, which is getTransaction-shaped).
- `tokenBalanceChanges` shape in Enhanced `accountData`: UNVERIFIED (not in fetched pages).

## Coverage and history depth

- Mainnet retention "Unlimited" (genesis to present; dedicated archival nodes). Devnet 2 weeks. Archival access: "Yes" on all plans including Free (pricing page).
- Enhanced `/v0/addresses/.../transactions`: docs say full historical transactions, paginated; searching can hit empty windows (continue via `before-signature`).
- Gaps: `tokenAccounts=balanceChanged|all` filter misses transactions before slot 111,491,819 (~Dec 2022): irrelevant for 2026.
- Spam: `tokenAccounts=all` includes spam; `balanceChanged` is recommended.
- 2026 slice: `getTransactionsForAddress` with `blockTime gte/lt` for 2026-01-01..2027-01-01 gives exactly the year in one filtered, paginated stream (best fit).

## Pricing

| | Free | Developer |
|---|---|---|
| Price | $0 | $49/mo |
| Credits/month | 1M | 10M (extra at $5 per 1M) |
| RPC req/s | 10 | 50 |
| DAS and Enhanced APIs req/s | 2 | 10 |
| Wallet API req/s | 2 | 10 |
| sendTransaction | 1/s | - |

Other tiers: Business 100M credits, Professional 200M. Parsed Events available on all plans including Free (explicit). Enhanced (legacy) free-tier availability: not stated. `getTransactionsForAddress` plan gating: not stated (UNVERIFIED on Free). `getTransfersByAddress` is Developer+.

Cost example, one wallet with 5,000 tx in 2026: getTransactionsForAddress full = 5 calls x 1000 tx = 50 credits/100... i.e. 10 credits per 100 = 500 credits total. Enhanced legacy at 100 credits per request of up to 100 tx = 5,000 credits. Parsed Events transaction-history 10 credits per request. 1M free credits therefore covers on the order of thousands of wallets via getTransactionsForAddress, subject to 10 RPC req/s.

## USD prices

Helius DOES expose limited USD prices, contrary to our expectation:
- Wallet API `/balances`: `pricePerToken`, `usdValue`, sourced from DAS, updated hourly, top 10,000 tokens only (null otherwise), "estimates, not real-time". Current prices only.
- DAS `getAsset` `token_info.price_info`: cached up to 600 s, top 10k tokens by 24h volume; field names not documented on the page (UNVERIFIED, test live).
- No historical prices or OHLCV found anywhere. Wallet history has no USD fields.

## What Helius gives that CoinGecko wallet endpoints don't

- Complete per-wallet transaction truth, no 30-day window: genesis-to-present, filterable by exact blockTime/slot, 1000 tx per call.
- Exact net per-mint balance deltas (pre/post token balances in full mode, `balanceChanges` in Wallet API), so cost basis and flows are computed from chain data, not DEX-reported amounts.
- Non-swap activity: transfers in/out, SOL staking, LP add/remove, burns, closed accounts (rent), NFT sales, failed txs and fees paid (`status` filter, `fee`).
- Fees, tips and failed-tx counts per wallet for "fun stats".
- Token-account/holdings truth (DAS `getTokenAccounts`, `getAssetsByOwner`) including tokens CoinGecko does not list.
- Routing detail (protocol, inner swap venues) for "favorite DEX" stats.

## What CoinGecko gives that Helius doesn't

- Historical prices and OHLCV (Helius has none) to value each trade/holding at the time.
- Market context: market cap, volume, rank, categories, ATH/ATL, price change windows.
- Pool liquidity and DEX pool data (GeckoTerminal), pool age, trending.
- Reliable USD price for long-tail tokens (Helius prices only the top 10k, hourly, current).
- Token death/rug detection (liquidity collapse, price to ~0, delisting) from price and liquidity history.
- Curated token metadata (logos, links, categories) beyond on-chain/DAS metadata.

## UNVERIFIED (and how to confirm)

1. Legacy `events.swap` / `innerSwaps` / `accountData.tokenBalanceChanges` shape and multi-hop Jupiter handling: POST one known multi-hop Jupiter signature to `/v0/transactions`.
2. PUMP_FUN and METEORA swap coverage in Enhanced (not in documented source enum): parse a pump.fun and a Meteora DLMM swap signature, check `type`/`source`.
3. `getTransactionsForAddress` availability on Free plan: call it with a Free key (docs state no plan gating).
4. Enhanced `/v0/addresses` credit cost and free-tier access: credits page says 100 per request, no plan note; test with a Free key and read credit usage in the dashboard.
5. Parsed Events request body, pagination, per-page tx limit for `transaction-history`.
6. DAS `getAsset` `price_info` field names and `getTokenAccounts` max limit.
7. `getSignaturesForAddress` max limit on Helius (assume 1000).
8. Wallet API `/history` plan availability (beta).
