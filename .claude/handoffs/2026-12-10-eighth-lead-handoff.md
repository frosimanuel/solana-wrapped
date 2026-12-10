# Eighth lead handoff (AWS, Dec 10 2026)

## Done
- Wave 3 (c8dff22, D-081): round 3's majors, live. STATUS bda36e2.
- Critic round 4 (final, Opus, wallets Ciee2D3n…, 2ixx1swq…, EQmbv2nE…): 1 blocker, 3 majors.
- Wave 4 (9688ea1, D-082): the blocker, all 3 majors and most minors, live. Vercel success, smoke:prod 10/10, honesty 0
  failed. Checked on prod with Ciee: toughest trade now says "Sold April 17.", What-if names "on May 12".
- Loop stopped after wave 4, as the brief asked.

## Left (ranked)
1. R4-11: the landing poster sits on a black square. Needs a new crop or new art, so it's a **VPS art run** (no Codex
   on AWS).
2. R4-07/08: two tokens can share a symbol (MUMU), and a copycat mint shows as "ORCA". Quiz and top five add a mint
   suffix, but cover, best trade, receipt, What-if and card don't. `labelIn` (lib/slides/beats/shared.ts) is the
   helper; the view-model's `token()` and the card use raw symbols. Invasive, not started.
3. R4-13: share page "Make yours" sits below the poster at 375x667.
4. R4-14: the desktop What-if leaves the lower half of the frame empty.
5. R4-12: top five truncates "COMMUNI…".
6. R3-07: Q1 underline on a card hero, not reproduced.
7. The percentile is still hidden (unchanged).

## Environment notes
- frames.test.ts: 5 failures, ImageMagick missing on AWS (environment gap, not skipped).
- secret-scan.sh exits 2 on AWS (no env file; its self-test passes).
- Playwright on AWS needs the scratchpad libroot; it's not in the repo.
