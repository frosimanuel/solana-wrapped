# Helius fixtures

Real Helius responses captured on 2026-12-01 by the probes in `docs/research/` (Helius probe, files `h02` to `h21`;
the raw probe dir lives in the session scratchpad, not in the repo). Values are untouched. The only edits are row
selection (listed below) and compact JSON formatting. Structure, including the JSON-RPC envelope, is intact so zod
schemas written against the real API parse these files. No API key or request URL is stored in any file (checked with
a grep for `api-key`, `api_key` and UUID-shaped strings: no matches).

Transactions per file are at most 20 (largest file: 8). Wallets are shortened as in `fixtures/README.md`.

| File | Method / endpoint | Wallet | Window | Source file | Rows kept / original and trim |
|---|---|---|---|---|---|
| `hq48-pumpswap-full.json` | `getTransactionsForAddress`, `transactionDetails: full`, `maxSupportedTransactionVersion: 1` | `Hq48Kh...R3e` | 2026-01-01 onward, first page | `h02-hq-full-2026-p1.json` | 8 / 78; kept `JCs2viYb`, `4zq78ukh` (buy), `3EJcmtCM`, `UHihPi9u` (sell), `3DVvpDgg`, `33iLD67i`, `3uu6xd5J` (sell), `2NxSnkaa`; cursor field kept as returned |
| `hq48-pumpswap-parsed-events.json` | `POST /v1/parsed-events/transactions` | `Hq48Kh...R3e` | same signatures | `h05-parsedevents-transactions.json` | 2 / 3; kept the entries for `4zq78ukh` and `UHihPi9u` (the third sell `3uu6xd5J` has no entry on purpose: attribution `none`) |
| `hq48-balancechanged-airdrops-full.json` | `getTransactionsForAddress`, `tokenAccounts: balanceChanged`, full | `Hq48Kh...R3e` | 2026 | `h16b-hq-full-tokenaccounts-balanceChanged.json` | 8 / 86; kept only transactions absent from the `h02` page (third-party token receipts the default filter hides) |
| `gxdc-jupiter-4hop-full.json` | `getTransactionsForAddress`, full | `GxDC9e...4Xq` | 2026-01-29 23:45 to 23:59 UTC | `h04-gxdc-full-0129-2345-2359.json` | 1 / 83; kept `66BpYv1c` (circular 4-hop Jupiter route) |
| `gxdc-failed-swap-full.json` | same | `GxDC9e...4Xq` | same | same | 2 / 83; kept `2zyTzTv5` and `gk9xm8Q5` (`InstructionError`, custom 6001) |
| `gxdc-jupiter-4hop-parsed-events.json` | `POST /v1/parsed-events/transactions` | `GxDC9e...4Xq` | same | `h06-parsedevents-gxdc-60.json` | 1 / 60; kept the entry for `66BpYv1c` |
| `fkey-pumpfun-full.json` | `getTransactionsForAddress`, full | `FKeyMd...c4ND` | 2026 | `h20-retail-FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND-full2026.json` | 3 / 35; kept `3YwqVRnE` (buy), `5imGWXqu` (sell), `KQFPxy6B` (failed, custom 6003) |
| `fkey-pumpfun-parsed-events.json` | `POST /v1/parsed-events/transactions` | `FKeyMd...c4ND` | same | `h21-parsedevents-pumpfun-bc.json` | 2 / 5; kept the entries for `3YwqVRnE` and `5imGWXqu` |
| `rpc-error-limit-1001.json` | `getTransactionsForAddress` with `limit: 1001` | n/a | n/a | `h07-limit-1001.json` | JSON-RPC error body (returned in an HTTP 200) |
| `rpc-error-version-1.json` | `getTransactionsForAddress` with a `maxSupportedTransactionVersion` value other than the number 1 | n/a | n/a | `h16a-err-version1.json` | JSON-RPC error body (code -32015) |
| `signatures-page-1.json` | `getTransactionsForAddress`, `transactionDetails: signatures` | probe wallet | probe window | `h09-sigs-page-small-1.json` | page 1, `paginationToken` kept |
| `signatures-page-2.json` | same | same | same | `h15-sigs-page-small-2.json` | page 2 of the same walk |

## How the tests use them

`tests/lib/report/stages/normalize.test.ts` runs `normalizeTransactions` on the `full` files, joined by signature with
the Parsed Events files, and asserts hand-derived amounts (for example the `4zq78ukh` buy: SOL balance delta plus the
15,000-lamport fee added back gives 80.7045069 SOL in for 32,216,508.929771 tokens out). The Parsed Events summaries are
used for labels (protocol, hops, actor) only; amounts always come from the wallet's own balance deltas.

## Synthetic file (not a probe capture)

`das-assets-by-owner-synthetic.json` is **hand-written, not a live response**: there was no live probe and no Helius key on the VPS
when it was made. It follows the documented envelope and the asset keys the 2026-12-01 probe saw on `getAsset`
(`interface, id, compression, grouping, burnt`); `grouping[].collection_metadata.name` and the `options` request params were not
probed live. Nine items: 3 in one verified named collection (a fourth, burnt, is excluded), 2 in another, a compressed NFT with no
collection, a `FungibleToken` (excluded), an `MplCoreAsset`, and an item whose collection grouping is `verified: false`.
Expected summary: count 7, compressed 1, collections 2, largestCollection 3, topCollection "Synthetic Apes" (3). Replace it with
a real capture once a key is available. Used by `tests/lib/clients/helius-assets-by-owner.test.ts` and `tests/lib/report/nfts.test.ts`.
