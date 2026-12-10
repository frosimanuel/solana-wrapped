# Ninth lead handoff (VPS, Dec 10 2026)

## Done
- Wave 5 (a138ed9, D-083), live: R4-11 new Codex landing poster keyed to a transparent ground
  (`scripts/art/make-landing-poster.sh`); R4-07/08 one token label everywhere (`lib/content/token-label.ts`, canonical
  table `lib/content/canonical-mints.ts`: SOL, WSOL, USDC, WIF, PIPPIN, ORCA, JUP, BONK, each with its proof); R4-12 top
  five wraps; R4-13 phone "Make yours" in the share page's top row; R4-14 desktop What-if centred.
- Critic round 5 (fresh agent, wallets 44S7K1pt…, G5L1CEjT…): 0 blockers, 3 majors.
- Wave 6 (c398554, D-084), live: R5-01 poster alpha feathered at the edges; R5-02 "kept running after one sale … rose
  another 3.6x"; R5-03 "Quiet after your trade" when the death date is the wallet's own first-trade day.
- Both waves: Vercel success, `smoke:prod` 10/10, honesty 0 failed. Checked on prod: landing at 375x667, G5L1 What-if,
  44S7 graveyard (`docs/media/review-loop/*-r5-*`).

## Left (minor/polish, ranked; details in D-084)
1. R5-07: taps ignored for ~2 s while a slide's intro plays; the quiz's first press reveals the answer.
2. R5-04: SOL block: "Your result" is the year's only P&L, unexplained; "-$2.29 if kept SOL" under "Down 50%".
3. R5-05: receipt fees "not counted" (44S7) vs "$11" (G5L1); "Failed, fee paid 79" is jargon.
4. R5-06: graveyard "+12 more, in Method" hidden under MORE at 375.
5. R5-09: ANSEM (often copied) has no suffix: add to the canonical table only with a CoinGecko proof. RAY, PYTH, JTO,
   POPCAT, USDT are also unproven.
6. R5-08 card face has no attribution of its own (exports do); R5-10 card "3.6X" close to its line.
7. `/w/<address>?at=…` posts a new report start (counts against the 10/hour limit).
8. Still open from before: R3-07, the hidden percentile.

## Environment notes (VPS)
- No ImageMagick: `frames.test.ts` fails 5 (environment gap). No `.env`: `secret-scan.sh` exits 2.
- gstack `browse` needs `bun` (not installed). Playwright: `npm i playwright-core` in a scratch folder, and launch the
  cached `~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell`.
- Codex is signed in (ChatGPT). Its image tool saves to `~/.codex/generated_images/<session>/`, and ignores
  "transparent background": key the black yourself (see the script).
