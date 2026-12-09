# Handoff · 2026-12-09 · Second lead (closed the 7 open items; reviewer pass 4)

## Done and live
- **Wave O (e18b08b, D-073)**, the 7 items of `2026-12-09-final-push-handoff.md`:
  1. Cut wallets (5,000-transaction cap) name their window on the persona setup and the share card's fallback leads.
     The fetch still reads oldest first (newest first would change every busy wallet's numbers).
  2. The Sniper does not fire at Grinder pace (20+ trades per active day). D-049's order is otherwise unchanged.
  3. Rhythm week columns are capped at 1.25rem.
  4. A word hero (no digit) drops the 96 px number floor, so "SUPERCYCLE" fits at 375.
  5. Verified, then fixed: a cut report shows no "If you had kept the SOL instead" anywhere (lots sold after the cut ran
     to today on both sides). The 5FZf baked punchline was rerendered.
  6. Bot/MEV wallets re-checked on production: HWLAW… done in 81 s; 9973h… done (no priced swaps, honest no-swap deck).
  7. The loading note says "up to two minutes".
- **dbe3976:** SOL moments says nothing about trading on days before the wallet's first trade (R4a).
- Gate on dbe3976: typecheck 0; vitest 4461 passed, 2 expected fail, 5 failed (only `frames.test.ts`, no ImageMagick 7
  here); lint 0 (4 warnings); build 0. Production: Vercel success, smoke 10/10, honesty 0 failed.

## Open (in priority order)
1. **Art via OpenAI (D-074, cube Dec 9).** The Codex auth-check failed (401). `codex login --device-auth` was started;
   the code went to the coordinator for cube. When signed in: run `pnpm tsx scripts/art/frames/runner.ts --auth-check`,
   then the art pipeline with a modest budget, and check the frames on the live site.
2. **Upstash `helius:txs:v1:*` delete (cube approved, only that pattern).** There are no credentials on this VPS, so the
   coordinator runs it from the Mac.
3. **Card "Result through <date>" on a cut report** includes unseen-sale lots at today's price. Honest fix: price cut
   reports at the cut day (`priceAndMeasure` asOf in `lib/report/stages/pipeline.ts`). It also moves counterfactuals and
   graveyard dates, so it needs tests across all three.
4. **R4a findings** (`/tmp/claude-1000/s/501021053046/scratchpad/review/R4a/REPORT.md`, condensed):
   - A 7-row receipt with a one-digit hero overflows: 34 px at 375x812, 135 px at 375x667, 118 px at 1280x800, with a
     white scrollbar on desktop.
   - The best-trade multiple counts up from 0.0x and shows "0.9x" next to "Profit $19".
   - A tap on an answered quiz lands on an option and does not advance.
   - Back after End + ArrowLeft x3 lands on `?at=card`. Unverified.
   - The zero-swap deck never says what the wallet did.
   - A dev wallet's own token launch is never mentioned.
5. **R4b** (busy past the cap, stablecoin, NFT, liquid staking) was still running at handoff. Its report goes to
   `/tmp/claude-1000/s/501021053046/scratchpad/review/R4b/`, or to the final message if it can't write files.

## Environment notes
- No `.env`. Real wallets run only on production: 10 starts per hour per IP. This session used about 11 over two hours.
- Use `flock /tmp/orca-heavy.lock <cmd>`. Git has no identity, so pass `-c user.name=cube -c user.email=…`.
- `main` is checked out in another worktree. Work on `frosimanuel/sw-final-push-2` and push with `git push origin HEAD:main`.
- Subagents could not write report files in this session. They returned reports in their final message.
