# cNFT / collectible mint spike (feeds the Dec 10 go/no-go)

Date 2026-12-02. Scope: D-011 and D-012 (devnet only, Metaplex Core default, optional polish), finish map section E.
Branch `main`. Nothing was added to `package.json` or `pnpm-lock.yaml`; the proof ran in a scratch directory outside the repo.

## Recommendation

**Conditional GO on Metaplex Core, user-signed, devnet only, using the kit-native client `@solana-programs/mpl-core`.**
No Bubblegum, no server key, no tree. Build it only if every Must is green on Dec 10 (it is optional polish and blocks nothing).

Why:
- The library path is clean. A kit-native Core client exists and needs no Umi and no `@solana/web3.js` v1 (proof below).
- Core is one account, about 0.0033 SOL per mint on devnet and no tree to fund or maintain.
- User-signed means no server secret, no devnet faucet dependency on our side, and no abuse surface on a public route.
- The one hard problem is not code, it is **devnet SOL for a judge** (the public faucet is closed, see Risks). That is a README and demo-video problem. If cube is not willing to document a faucet step, the answer flips to NO-GO and the README says "next".

What I could NOT prove: a mint on real devnet. The devnet airdrop failed (below). The transaction was proven against the real devnet Core program binary on a local validator instead.

## 1. Core vs Bubblegum

| | Metaplex Core asset | Bubblegum v2 cNFT |
|---|---|---|
| Cost per mint | about 0.003 SOL mainnet per the docs (~17,000 CU). Measured locally with the devnet Core binary: 3,319,600 lamports (0.0033 SOL) all in, of which account rent for 132 bytes and a protocol fee. | about 0.00001 SOL in a large tree |
| Setup | none, the asset is a fresh keypair account | a Merkle tree first: about 0.34 SOL for 16,384 leaves, about 8.5 SOL for 1M; someone must own the tree and the minter must be its creator or delegate (server key) |
| Indexer for display | not required to exist (plain account); DAS providers index it | **required**: reading a cNFT needs a DAS RPC, standard RPC cannot |
| Wallet display | see section 4; unverified for Core on devnet | same unknown, plus indexer dependency |

Sources: [Metaplex Core docs](https://metaplex.com/docs/core) (cost and CU figures, as of 2026-09-29 on the page), [Bubblegum v2 docs](https://metaplex.com/docs/smart-contracts/bubblegum-v2) (tree costs, DAS requirement), [SDK table](https://metaplex.com/docs/agents/skill/programs-and-operations) (Core and Bubblegum have Umi SDKs only from Metaplex).

For a one-off collectible per user, Bubblegum's savings (0.003 vs 0.00001 SOL) are irrelevant on devnet where SOL is free, and its tree and DAS requirements add real work. Core wins.

## 2. Library path

- Official `@metaplex-foundation/mpl-core` 1.10.0 is Umi-based (peer `@metaplex-foundation/umi`). Umi's default bundle (`umi-bundle-defaults`) pulls `@solana/web3.js` ^1.99 as a peer, and so do `umi-rpc-web3js`, `umi-eddsa-web3js` and `umi-signer-wallet-adapters`. That would put web3.js v1 in the client bundle: against D-007. Metaplex lists a Kit SDK only for Token Metadata (`@metaplex-foundation/mpl-token-metadata-kit`), not for Core (SDK table above). Searched: [npm mpl-core](https://npmjs.com/package/@metaplex-foundation/mpl-core).
- **Kit-native alternative (third party, not Metaplex):** `@solana-programs/mpl-core` 0.6.2, generated with [Coda](https://coda.ianm.com) from the Core IDL, published 2026-10-30 by GitHub Actions, repo `macalinao/coda`. Peers: `@solana/kit` `^6.10 || ^7 || ^8` and `@solana/program-client-core` (same range; kit 8.4.0 already depends on it, so it dedupes). `sideEffects: false`, ESM, no runtime dependencies, no web3.js. Exposes `getCreateV1Instruction`, `DataState`, `fetchAssetV1`, and every other Core instruction.
- Risk of this choice: single maintainer, version 0.x, not an official Metaplex package. Mitigation: it only builds an instruction; the instruction layout is covered by our proof against the real program binary, and a unit test with a fake signer will pin the wire bytes.

Exactly what would be added to `package.json` (server-free, client-side only, lazy-imported on the mint button):

| Package | Version | Size | Note |
|---|---|---|---|
| `@solana-programs/mpl-core` | 0.6.2 | 5.0 MB unpacked on disk (3.9 MB dist + 1.1 MB src); tree-shaken bundle is far smaller, not measured | the only mandatory addition |
| `@solana/wallet-standard-features` | 1.5.0 | 68 KB unpacked | gives the `solana:signTransaction` / `solana:signAndSendTransaction` feature types for the wallet; deps are the `@wallet-standard/*` packages already installed |

Do not add `@solana-program/system` 0.16.0: it needs kit `^8.5.0` and the repo pins 8.4.0 (npm ERESOLVE in my scratch install). Core's `createV1` does not need it; the system program is just an account address.

Scratch install (`@solana-programs/mpl-core`, `@solana/kit@8.4.0`, `@solana/program-client-core@8.4.0`): 35 MB `node_modules`, no `@solana/web3.js` anywhere in the tree.

## 3. Who pays and signs

- **Server-side payer (rejected).** Needs a secret on Vercel, a funded devnet key, and a public route that spends it, so it needs rate limiting and abuse handling. The public devnet RPC faucet is closed (HTTP 410), so topping that key up is manual. No benefit except that a judge needs no SOL.
- **User-signed through Wallet Standard (recommended).** The browser builds the transaction with kit, generates the asset keypair locally (`generateKeyPairSigner`), and asks the connected wallet to sign. The asset account signs with its own key, the wallet pays and owns. Our existing `components/wallet/WalletProvider.tsx` uses `@wallet-standard/app` connect only (read-only); it would need the `solana:signTransaction` feature added, plus the `solana:devnet` chain check.
- Server route: only the metadata JSON (section 4). No secrets.
- Simplest for a judge: the button must refuse unless the wallet reports `solana:devnet`. A judge whose Phantom is on mainnet sees "Switch Phantom to Devnet (Settings, Developer Settings, Testnet Mode)", and no mainnet transaction is ever built because the transaction targets the devnet RPC and the blockhash from it.

## 4. Metadata and display

- Core stores `name` and `uri` on the asset account; the `uri` points to off-chain JSON with `name`, `description`, `image`, `external_url`, `attributes`, `properties.files` ([Core asset docs](https://metaplex.com/docs/smart-contracts/core/what-is-an-asset)). Hosting can be any HTTPS URL; permanent storage is only needed for immutability (and update authority None).
- So `image` can be our OG route `https://<site>/s/<shareId>/opengraph-image` and the JSON a small route `/api/mint/<shareId>/metadata`. Caveats: (a) the asset is only as durable as our deployment and the 90 day share payload TTL (D-014/D-011 notes), after which the image would fall back to the generic card; for a hackathon devnet collectible that is acceptable and should be said in the README. (b) Wallets and indexers fetch the JSON server-side and often cache; the OG route must return a stable `image/png` with a 200 and reasonable size. (c) An OG route is dynamic; if a shareId is unknown it must still return 200 (already the D-011 rule).
- Pure builders for this exist in `lib/solana/mint/metadata.ts` (asset name at most 32 characters, JSON, URLs, explorer links), 11 tests in `tests/lib/solana/mint/metadata.test.ts`. The route itself (`app/api/mint/[shareId]/metadata/route.ts`) is not written here.
- What explorers and Phantom render for a devnet Core asset: **not verified**. The searches found no source confirming either. Phantom's documented collectible rules ([docs.phantom.com](https://docs.phantom.com/best-practices/tokens/collectibles-nfts-and-semi-fungibles)) read `animation_url`, then `image`, but are written for Token Metadata. A third-party tool, [Core Playground](https://core-playground-ochre.vercel.app/), claims to mint Core assets to devnet from Phantom or Backpack, which suggests it works. Solana Explorer shows an asset account page for any address with `?cluster=devnet`. This needs one real manual check with Phantom in Testnet Mode before the demo video relies on it; budget 30 minutes and have a fallback screenshot of the explorer page.

## 5. Proof

Ephemeral keypair at `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/cnft/payer.json` (never in the repo, never printed). Public address: `JEqV5B7E5zQwo3DPJo38CgCVXjzD5PJQjuVhgiN2fvQ`. Scripts `mint.mjs` and `mint-local.mjs` next to it.

**Devnet airdrop: FAILED, every route.**
- Public devnet RPC `requestAirdrop` (1 SOL and 0.1 SOL): `{"error":{"code":410,"message":"The RPC faucet is closed on this cluster. Request test SOL at https://faucet.solana.com"}}`. Kit's `airdropFactory` surfaces it as `HTTP error (410): Gone`.
- Helius devnet RPC `requestAirdrop` (1, 0.5, 0.1, 0.01 SOL): `Internal server error` every time (the same endpoint's `getHealth` returns ok, so the key works).
- `devnet-pow` 0.1.4 (installed with `cargo install` in scratch): `devnet-pow mine` reported `No faucets found`; `get-all-faucets` lists one funded faucet with reward 0.0000001 SOL per proof, which is below one transaction fee, so it is not viable.
- `faucet.solana.com` was not used: its page tells AI agents not to use it, and it needs a browser login. A human can use it.

So **no devnet signature exists**. Instead, the transaction was proven against the real program:

- Dumped the deployed Core program from devnet (`solana program dump -u devnet CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d`, 855,888 bytes), loaded it into a throwaway `solana-test-validator` (ports 18899/19900, killed afterwards, ledger deleted), airdropped on that local validator, and ran the same script with only the RPC URL changed.
- Result: `MINT OK`, confirmed in 479 ms, signature `2PjXKUiH2rqGkxGdysyqeWUHjbbt4HhonPofQtHNTvvcW1sht23LLjBZXfpF1iaJUbR2ALy5fvSjQozYcPzcVGyF` (local validator only, not on devnet, so it has no explorer URL).
- The asset account is owned by the Core program, 132 bytes, total payer cost 3,319,600 lamports (0.0033 SOL, including the 5,000 lamport network fee). That matches the "about 0.003 SOL" figure in the docs.
- What this proves: the instruction layout, account order, signer set and `DataState.AccountState` args of `getCreateV1Instruction` are accepted by the real deployed Core binary, with kit 8.4.0 and no web3.js. What it does not prove: devnet RPC behaviour, wallet signing, or wallet and explorer rendering. The devnet leg is a 10 minute re-run (`node mint.mjs <metadataUri>`) once the key has SOL from a human faucet request.

## Effort estimate (go path, hours)

| Part | Work | Hours |
|---|---|---|
| Server route | `GET /api/mint/[shareId]/metadata` serving `buildMintMetadata` from the stored payload (load via `lib/card/load.ts`, 404 to generic metadata, cache headers); env `NEXT_PUBLIC_SOLANA_CLUSTER` guard | 2 |
| Client button | extend `WalletProvider` with `solana:signTransaction`, devnet chain check, build and send the transaction (kit, lazy-import `@solana-programs/mpl-core`), states (needs wallet, wrong network, no SOL with faucet hint, pending, done with explorer link), mobile fallback copy | 6 to 8 |
| Tests | metadata builders (done, 11), transaction builder with a fake signer pinning the instruction bytes, button states with a fake wallet, route test | 3 |
| README | "How Solana is used" mint paragraph, judge steps (switch to devnet, faucet), limits, demo-video note | 1.5 |
| Real-world check | one manual Phantom devnet mint, explorer and wallet rendering screenshots | 1 to 1.5 |
| **Total** | | **13.5 to 16** |

Finish-map size M for mint is consistent. Add 1 hour if `@solana-programs/mpl-core` bundle size needs a check (`next build` analyzer) and 2 hours if it turns out unusable and Umi plus web3.js must be isolated into a dynamic import instead.

## Risks

1. **Judge without devnet SOL (the main risk).** The public devnet RPC faucet is closed (410) and Helius devnet airdrop returned errors today. The remaining route is the web faucet at faucet.solana.com (GitHub login, limits reported as a few SOL per 8 hours, per third-party guides that conflict with each other; not confirmed from an official source), or other web faucets (QuickNode, Chainstack). A mint needs about 0.0035 SOL. The button must show a clear "need devnet SOL" state with the faucet link, and the video should show the mint happening with a pre-funded wallet.
2. **Wallet set to mainnet.** Which network a wallet signs for is a wallet setting (Phantom: Testnet Mode); whether its Wallet Standard `chains` reports `solana:devnet` accurately was not verified. Detect and instruct; never sign unless the chain is devnet. Our transaction uses a devnet blockhash, so it cannot land on mainnet by accident.
3. **Public RPC limits.** `api.devnet.solana.com` reported `x-ratelimit-method-limit: 150` and `rps-limit: 250` on the free tier in the headers I saw; one mint is about 4 calls, fine. Use the Helius devnet URL only if kept server-side; a client-side key is exposed, so the client uses the public endpoint, or a server proxy route (adds work).
4. **Wallet and explorer rendering of Core on devnet is unverified.** Fallback: explorer address page plus the OG image URL in the README.
5. **Third-party client.** `@solana-programs/mpl-core` is 0.x from one maintainer. If it breaks, the instruction is small enough to hand-encode against the Core IDL (discriminator 0 plus borsh args), but that is extra time.
6. **Durability.** The image lives behind our OG route; if the deployment or share payload expires the collectible goes blank. Say so in the README.
7. **Scope and rules.** Optional polish, devnet only, no mainnet transaction anywhere. Keep it behind a button shown only when connected, and keep `NEXT_PUBLIC_SOLANA_CLUSTER=mainnet-beta` for reading while the mint uses a separate devnet constant, otherwise the cluster variable would conflate read and mint networks.

## Files

- `lib/solana/mint/metadata.ts` and `tests/lib/solana/mint/metadata.test.ts`: pure, no new dependency (imports only existing `ATTRIBUTION_TEXT` and the `CardModel` type).
- Scratch (outside repo): `.../scratchpad/cnft/mint.mjs`, `mint-local.mjs`, `payer.json` (ephemeral key, local, devnet and local-validator only).
