# Handoff · 2026-12-09 · Third lead (Wave P, D-075)

## Done and live (b700a3e; docs after it)
- **Cut report opener:** slide 1 says "Your stretch" / "Part of your 2026" / "One sale in this stretch still stings"
  (`INTRO_CUT` in `lib/slides/copy.ts`), and the receipt title says "Your stretch, itemized". Checked live on 5FZf.
- **Cut report valuation:** held lots are valued at the cut day's close (`valuationCutoff` in `lib/report/stages/pipeline.ts`
  → `priceAndMeasure(..., valueAt)`). Counterfactuals and the graveyard keep the request date. Reports cached before b700a3e
  keep the old figure until their 7-day TTL; there is no refresh path. Not yet seen on a fresh live cut run (no new cut
  wallet was started, to save the 10-per-hour quota).
- **R4b mSOL:** real. Marinade `MarBms…` and SPL stake pool `SPoo1…` are on `SWAP_PROGRAMS`. `MR2Lqx…` (Marinade referral)
  is not added: its full id was never confirmed.
- **R4b Failed:** partly real. It now counts only failed transactions with `feeLamports > 0`, labeled "Failed, fee paid".
  The chain figure counts every failed signature that mentions the address, so it stays higher.
- **R4a receipt overflow:** real at 1280x800 (74 px) and 375x667 (91 px), not at 375x812. With the Totals hero capped at
  17svh and `gap-4` up to 820 px tall, overflow is 0 at all three sizes (Playwright on `/dev/deck`; live 5FZf 0 px).
- **Upstash v1 cleanup:** ticked (164 keys deleted from the Mac).
- Gate: typecheck 0; vitest 4477 passed, 2 expected fail, 5 failed (`frames.test.ts` only, ImageMagick 7 missing); lint 0
  (4 warnings); build 0. Production: Vercel success, smoke 10/10 (`BASE_URL=https://solana-wrapped-rosy.vercel.app`),
  honesty 0 failed.

## Open
1. **Art (D-074):** `codex login status` still says "Not logged in" at the end of this session. When cube is signed in:
   `pnpm tsx scripts/art/frames/runner.ts --auth-check`, then the pipeline with a modest budget, then check on the live site.
   Never start a device login from here.
2. Cut reports still say "year" in places: the "SHARE YOUR YEAR" button, the "In numbers" slide headline ("Your year in
   numbers"), and the share page's "A year of...".
3. R4b: the What if "Your result / kept the SOL / Difference" block has no heading. RALPH's 61x peak lands on the cut day.
   The streak repeats the whole window. MORE covers the last receipt row at 375.
4. R4a: the best-trade multiple counts up from 0.0x ("0.9x" next to "Profit $19"); a tap on an answered quiz does not
   advance; back after End + ArrowLeft x3 lands on `?at=card` (unverified); the zero-swap deck never says what the wallet
   did; a dev wallet's own token launch is never mentioned.

## Environment
- Playwright measuring script: `/tmp/claude-1000/s/952771722401/scratchpad/m2.cjs` (needs `next dev -p 3917`).
- `main` is checked out elsewhere: push with `git push origin HEAD:main`.
