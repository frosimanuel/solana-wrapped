# Handoff · 2026-12-09 · Final push (jitter, many wallets, the story)

The lead of the Dec 9 final push ran past its call budget. Here is what a fresh lead needs.

## Done and live
- **Jitter** (Wave J, e72ab27, 9a25061, 169a9d2, 588ee4c):
  - After every slide change, the old slide flashed for one frame. The cause: when the exit animation was cancelled, the
    old slide painted again before cleanup. It is now hidden first (`lib/motion/transitions/runners/kit.ts`).
  - The quiz reveal no longer pushes the screen. Its space is reserved.
  - The desktop "Previous" button no longer shifts on the last slide.
  - Guards: `tests/components/motion/no-layout-animation.test.ts` and `scripts/frame-check/stability.mjs` (CLS ≤ 0.01,
    no snap over 2 px, no flash frame). Production passes.
- **Wallet reviews:** 3 Sonnet reviewers covered 24 addresses (R1 8, R3 9, R2 7). Reports are in the session
  scratchpad (`review/R*/`); the findings are summarized in STATUS.
- **Fixes from the reviews:**
  - D-070: data consistency across slides.
  - D-071: busy wallets no longer 503. Months are slimmed and fetched with a cursor; wallets that are still too
    big return 422 `WALLET_TOO_LARGE`.
  - D-072: one story per deck.
  - Layout states.
  - Wave N: the dead first tap and the thousands separators.

## Open (in priority order, all buildable without cube)
1. **Busy wallets read as "your year" but cover early January.** At the 5,000-transaction cap the fetch reads oldest
   first. Make the persona, card and share copy name the real window, or read newest first. Tests first.
2. **Persona:** high-frequency wallets all get "The Sniper". Check the order of rules in `lib/slides/archetype.ts`
   against Grinder.
3. **Rhythm slide with few active days:** circles scale up and the screen scrolls 1,537 px. Cap the circle size.
4. **Top five clips long names at 375 px.**
5. **The SOL comparison after the cap** may count unsold lots against the whole year. Verify before changing it.
6. **Re-check the bot/MEV wallets** HWLAW… and 9973h… on production. Full addresses are in R2's REPORT.md.
7. **Loading copy says "up to a minute"**, but busy wallets take 76–111 s.

## Environment notes
- No `.env` on this VPS. Real wallets run only on production, limited to 10 starts per hour per IP.
- `lockf` is missing on Linux. Use `flock /tmp/orca-heavy.lock <cmd>`.
- `frames.test.ts` fails 5 tests here because ImageMagick 7 is missing. It is an environment gap.
- Git has no identity here. Pass `-c user.name=cube -c user.email=…` on commits.
