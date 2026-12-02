# Judge review: if we froze on Dec 2

**Status, 2026-12-02 (lane 25):** the Dec 2 build failure is resolved. Production now serves the fixed code: the landing
has no `DemoWaLLet`, the example link is a baked wallet, the report page shows the 7 and 90 day retention copy, and
`?demo=1` shows no `DemoMint` (GET re-check against https://solana-wrapped-rosy.vercel.app; `docs/research/prod-honesty.md`
has the detail). The "Verified on the live app" section below is still the Dec 2 morning state, kept as written: its
percentile rows describe a 20-value placeholder, which is no longer what ships (a real 300-wallet sample was shown, and D-036
now hides it again until 100 real wallets remain). For current claims use `docs/research/freeze-review.md`.

Date 2026-12-02. Branch `main` at `aa32bb5`; uncommitted lanes were not judged.
**Verified** = I read the file or fetched the live URL. **Inferred** = my judgment of what a judge would do.
No tests, dev server or provider calls were run.

Verified on the live app (`curl`, 2026-12-02):
- Landing returns 200 in 0.17 s. Its "Try the demo" link is `/w/DemoWaLLetXKd7Pq9r3mVb2sT5uYhN8cJfAe4GgZ?demo=1`.
- `GET /api/report/FKey…c4ND` returns the baked report with a percentile section `"method":"placeholder","placeholder":true,"hidden":false,"sampleSize":20`.
- Attribution link and lockup are on the landing page. CSP, HSTS and X-Frame-Options headers are present.

## 1. Two judges, two scorecards

Rows are the criteria from `CONTEXT.md:30-34`. Scores are inferred.

### (a) CoinGecko API team judge: 24 / 50

| Criterion | What they see on Dec 15 if frozen now | Score | Their sentence |
|---|---|---|---|
| Usefulness | Graveyard with real death dates on two real wallets. No counterfactual on either (`fixtures/report/*.json`: `metrics.counterfactual.sellCount` 0, no counterfactual section). | 5 | "The graveyard is a real idea. The headline what-if never shows up." |
| CoinGecko data at work | Onchain OHLCV, `market_chart/range`, `tokens/{mint}/info` and `token_price` drive every price and death date (README:91-97). `why-both.md` has 11 ranked requests with numbers (§5). Their new wallet-trades endpoint is used only by the sampler (why-both.md:25). | 7 | "Serious use of onchain OHLCV, and the write-up is the most useful feedback we got. They routed around wallet trades, though." |
| Execution: it runs end to end from the README | Two keys are required (README:63, 72-76). The Helius Free tier is unconfirmed (why-both.md:108). README has visible `TODO` markers (README:29, 40, 47, 128, 176, 221) and empty screenshots. | 5 | "Runs if I have a Helius key. The README looks unfinished." |
| Solana integration | Paste mode works. Wallet connect is read-only. No signing, no mint. | 4 | "Read-only. Fine, not memorable." |
| Design and a 3-minute demo | No video. The deck is mid re-skin. The demo link opens a hand-written report. | 3 | "No video, and the demo is fake data." |

### (b) Consumer-track judge: 22 / 50

Their lens is "could someone new to crypto use it without help?" (`CONTEXT.md:36`).

| Criterion | What they see on Dec 15 if frozen now | Score | Their sentence |
|---|---|---|---|
| Usefulness | They click "Try the demo" and get BONK, WIF, PEPE2, MOONCAT and 1,284 trades, under a "Demo data, not a real wallet" chip (`app/w/[address]/page.tsx:30`, `fixtures/report/demo-report.json`). If they paste a real wallet, it has to be one with 2026 activity. | 5 | "Fun idea, but the example is made up, so why trust mine?" |
| CoinGecko data at work | They notice the logo and little else. | 5 | "Prices come from somewhere reputable." |
| Execution | A live job on a small wallet took 9.5 s and 18.6 s (why-both.md:66-67). That is acceptable. The copy says "Nothing is stored" (`lib/slides/copy.ts:121`, `app/s/[shareId]/page.tsx:48`), which is false. | 5 | "Worked, a bit slow, a couple of odd messages." |
| Solana integration | "No wallet found / Get Phantom" on a phone is a dead end (ux-flows.md R3). | 4 | "I just pasted an address." |
| Design and a 3-minute demo | No video. The rank reads "Top 80%" from 20 invented wallets on a baked wallet. | 3 | "Nothing to screenshot yet." |

## 2. The ten gaps, ranked by points per hour

| # | Gap | Why it costs points | Fix | Hours | Covered by |
|---|---|---|---|---|---|
| 1 | Placeholder percentile is **live** on both baked wallets (`hidden:false`). `lib/report/demo.ts:56-70` serves fixtures as baked. The hide flag only exists in the live pipeline (`lib/report/stages/pipeline.ts:496`), and the fixtures were baked outside production. | It is a fabricated-number risk (section 5), and README:127 says the opposite. | Apply the hide rule when loading a fixture in production, or re-bake with `NODE_ENV=production`. Add a test that loads each `fixtures/report/*.json` through the API path and asserts no visible placeholder. | 1 | **No plan.** Finish map N12 assumes the pipeline path only. |
| 2 | "Try the demo" opens the synthetic `DemoWaLLet…` report (`components/slides/LandingForm.tsx:64`, `lib/slides/demo.ts:1-5`). `?demo=1` ignores the address (`app/w/[address]/page.tsx:22-23`). | It is the first thing a judge clicks, and it shows invented tokens. | Point the link at `/w/28K7…RV8K`. Serve `?demo=1` only outside production. | 1 | Decided in `screens.md` §7.1. **No lane is named.** |
| 3 | False trust copy: "Nothing is stored" or "nothing was stored" at `lib/slides/copy.ts:121`, `copy.ts:213` and `app/s/[shareId]/page.tsx:48`. | Reports are kept 7 days and share links 90 days. A judge who reads the README sees the contradiction. | Use the replacements in copy-audit #1, #4 and #42. | 0.5 | `copy-audit.md`, ux-flows R5. **No build lane.** |
| 4 | No demo video | It is half of one criterion on both scorecards. | Follow `docs/plans/demo-video.md`. | 8 | Demo-video plan, Dec 12-13 |
| 5 | Baked reports are stale. They were baked at 22:09 -03:00, before the D-021 SOL fix at 22:20 (`git log`). Live 28K shows `vsSolUsd` 303.05 from the old formula. | It is a wrong number on the live demo wallet and in the video script. | Re-bake both wallets after `counterfactual-engine` lands. Re-bake again at the freeze. | 0.5 | Finish map A, Dec 11 re-bake |
| 6 | No real counterfactual moment in any fixture | It is the pitch's headline (README:5, VISION:9). Judges are told about it and never see it. | Find one real wallet with a sell-then-climb in the sampler output and bake it. | 3 | `screens.md` §6 suggests it. **No lane finds the wallet.** |
| 7 | A judge cannot run it with only a CoinGecko key | "Execution" is scored from the README. The finish-map definition of done (line 48) contradicts D-019 and README:72. | Test `getTransactionsForAddress` on a Free Helius key (`helius-api.md:117`). Write the answer and the signup step in the README. | 1 | **No plan** verifies the Free tier. |
| 8 | Real percentile (300 wallets) | It is the second differentiator. It is hidden or fake today. | `sampler-run-300`. Show "of N wallets we sampled", per copy-audit #16. | 4 + run | `sampler-run-300`, finish map K |
| 9 | README unfinished: TODO markers, empty screenshots, stale `docs/demo/` pointer (README:223 vs `demo-video.md:7`) | First impression for both judges | Screenshots after the re-skin. Strip TODOs at the freeze. | 1.5 | Finish map H |
| 10 | Deck polish: "lasted just 0 days", fallback lines on empty slides (`screens.md` §7.4-5), mobile connect dead end | Consumer judge feel | 7-slide model, wallet-flow, motion | 10+ | `slide-model-7`, `wallet-flow`, `motion-primitives`, `style-tokens` |

Gaps 1, 2, 3 and 5 take about 3 hours together and remove every visible honesty problem. Do them before anything else.

## 3. Claims audit

| Claim | Where | Truth today (verified) | Call |
|---|---|---|---|
| "what you missed and what you dodged (… WIF 4 days before a 10x)" | README:5, VISION:9 | Both real fixtures have none. | Soften to "when your year has one". Build a showcase wallet by Dec 11. |
| "Dodged does the mirror for buys: the lowest close after you bought" | README:111-112 | In the code, dodged is a sell outcome: the price fell after the sale (`lib/report/pricing/counterfactual.ts:160`). | Fix the text now. |
| "a real percentile against a sampled set of wallets" | README:6, VISION:9, landing `app/page.tsx:10` | The sample is 20 placeholder values (`data/percentile-sample.json`). | Build by Dec 8. Until then, drop it from the landing copy. |
| "the slide is hidden in production. We never show a made-up percentile." | README:126-127 | It is shown live on the baked wallets (gap 1). | Build the fix today. |
| "`/w/<address>?demo=1` … shows a baked report" | README:16-17, 72, 80 | It always shows the synthetic report, whatever the address. | Fix the code (gap 2) and change the README to `/w/28K7…`. |
| "Nothing is made up. Demo reports are produced by the real pipeline on real wallets" | README:183 | `demo-report.json` was written by hand (`DemoMint1111…`). | Keep the claim. Remove the synthetic report from production by Dec 3. |
| "Nothing is stored" | `copy.ts:121`, `copy.ts:213`, share 404 page | Reports are kept 7 days and share payloads 90 days (D-014). | Drop it today. |
| "Open the provenance drawer on any slide" / "every number carries its source" | README:180-181 | The drawer exists. 11 surfaces have no source line on the slide itself (copy-audit §3). | Keep the drawer claim. Build the on-slide lines by Dec 11. |
| "+$303 ahead of SOL" | `demo-video.md` §2, live 28K | This number predates the D-021 formula. | Re-bake, then read the new number. |
| Fallback: "`?demo=1` baked reports (real data)" | `demo-video.md:316` | `?demo=1` shows the synthetic report. Recording it would put fabricated data in the video. | Change to local `/w/28K7…` today. |
| "Connect a wallet … Phantom and others" | README:20 | Unchecked in the finish map. `wallet-flow` is uncommitted. | Build and test with Phantom by Dec 5. |
| "does not spend credits again" | README:100 | Banned word under D-018. | Change to "API calls". |
| "Plans and script are in `docs/demo/`" | README:223 | Superseded by `docs/plans/demo-video.md`. | Fix the pointer. |

## 4. What would make a CoinGecko judge quote us

1. **A per-transaction coverage table they can check.** The 13 pump.fun swaps on `28K7…`, one row each: signature, transaction version, present in wallet trades yes or no. The pattern to show is that version-1 transactions are mostly missing (1 of 9 present, why-both.md:26). Add the 7 missing Jupiter hops with signatures (`66BpYv1c…`).
2. **A reproducible comparison script.** `scripts/` has probes (`probe-coingecko.sh`, `probe-helius.sh`) but nothing that diffs the two providers. Write `scripts/compare-coverage.ts <wallet> <from> <to>`. It should print the table above for any wallet in under 50 calls, and the README should link it. About 3 hours. **No plan covers it.**
3. **One request with a payload sketch and its measured cost.** Request 1 (why-both.md:94) already has the shape. Add our measured cost next to it: 17 and 31 calls per report today (`.meta.json`), versus N calls with batch OHLCV. Also add the sampler's 6,000 token-death calls. "This endpoint cuts our calls by X%" is the sentence a product manager pastes into a roadmap doc.

## 5. The one risk that could take the entry out

**A fabricated number shown as real.** Live production shows "Top 80%" (FKey) and "Top 65%" (28K) ranked against 20 invented wallets. The slide shows no placeholder label: `components/slides/PercentileSlide.tsx:12,27` prints "among 20 wallets" and "Sample collected Dec 1", and the word "placeholder" appears only in the drawer. Meanwhile README:127 promises this never happens. The labelled synthetic demo report adds to it.

Keys look clean. I found no `CG-…` key-shaped string in `git log -p --all`. Only `.env.example` is tracked, and it holds no secret values. The first commit is 2026-12-01 (`a29e628`). Old-project reuse is limited to `.claude/` config, which VISION:41 allows as "setup conventions".

**Check that proves we are clear.** Run this after gaps 1 and 2 land, against production:

```bash
for a in FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND 28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K; do
  curl -s https://solana-wrapped-rosy.vercel.app/api/report/$a | jq -e '[.report.sections[]|select(.kind=="percentile" and .placeholder==true and .hidden!=true)]|length==0'
done
curl -s https://solana-wrapped-rosy.vercel.app/ | grep -c DemoWaLLet   # must print 0
```

Rerun on Dec 14 with a secret scan of the final commit.

## 6. cNFT: mention as next

The spike is a conditional GO for 13.5 to 16 hours (`cnft-spike.md:80-91`). Its main risk is devnet SOL for the judge: the faucet is closed and no devnet mint was proven (`cnft-spike.md:15-17`, `:95`). A mint that a judge cannot complete earns no points from either judge. Those hours buy gaps 1 to 9.

Cut it from the build. Add one line in the README under "How Solana is used": "Next: mint your card as a Metaplex Core collectible (spike in `docs/research/cnft-spike.md`)". Revisit only if every gap in section 2 is closed by Dec 10.
