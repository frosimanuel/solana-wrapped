# Handoff · 2026-12-09 · Fourth lead (waves Q1 to Q3, D-076)

## Done and live (1a72df6; docs after it)
- Q1 (0863bb9): cut reports never say "year" (`CUT_COPY` in `lib/slides/copy.ts`: Share pill, In numbers headline and
  tag, day-one tag, six sublines; share page explainer). Multiple heroes land whole. Answered quiz options carry
  `data-advance-tap` (the shell treats a tap on them as a body tap). Rhythm drops a streak holding every active day.
  What if's "Against just holding SOL" is an `h3`.
- Q2 (8ab33c5): a no-swap wallet's receipt and sentence count free-token transactions.
- Q3 (1a72df6), from review 5: the graveyard judges swapped tokens only (`onlySwapped`, pipeline); day one says
  "stretch" on a cut report; no "1 trades", no busiest day when tied; deck shape `holder` never fires at heavy pace.
- Gate: typecheck 0; vitest 4,505 tests, only `frames.test.ts` fails (5, ImageMagick 7 missing); lint 0 (4 warnings);
  build 0. Production: Vercel success, smoke 10/10, honesty 0 failed. One gate run counted 4,488 tests (about 17 not
  collected); a clean JSON rerun counted 4,505, same per file as before plus the new tests.
- Times in earlier handoffs were off by about 1.5 h: the VPS clock said 15:00 UTC when STATUS claimed 16:30.

## Open
1. **Art (D-074).** Codex is logged in ("Logged in using ChatGPT"); `--auth-check` ok. Intro frames started:
   `pnpm tsx scripts/art/frames/runner.ts --object intro --run --max-images 12 --work-dir /tmp/claude-1000/s/970174836335/scratchpad/art`
   (log `run.log` there). **Result: the first call answered but saved no image ("stopped: no-image", 0 frames); check
   whether this Codex CLI exposes image generation before retrying.** `assemble.ts` has no CLI: call `assembleObject({...})` from a small script (ffmpeg is
   installed; ImageMagick is not needed for the real assembler). Then the id joins the motion manifest / `GENERATED_IDS`
   (`lib/art/manifest.ts`), gates, push, and check `/` and slide 1 live. Not done in this session.
2. Review 5 open items (full report in this session's transcript; screenshots under
   `/tmp/claude-1000/s/970174836335/scratchpad/review5/`):
   - Perps wallet HmGu… (Jupiter Perps, Nov/Dec): receipt "1 trade, Tokens 0, Volume $0.00", SOL rows all $0.00, the
     deck never mentions perps. Needs a "not a swap wallet" path or hiding $0 rows.
   - 375x667: content under the footer without a MORE cue (3h65 quiz answer line, totals cut line under "Share your
     stretch", 4DaB held row 5); MORE sits on the SOL slide's Difference row. Suspect `updateMore` in StoryShell missing
     small overflows (8 to 52 px). Measured after a resize, not a fresh load.
   - 3h65 (cut Jan 5): graveyard shows "VENEZUELA OCTOBER 27" and the list is not in date order; doa says "dead 10
     months after your first trade". Death dates use the request date by design (D-075); the order is a bug.
   - 4DaB small print: "1 free token landed in your wallet, worth about $0.00."
   - 5wnt quiz options "Under 2 / 2 / 3 to 4 / 5 or more".
   - "Your stretch in numbers" never shows on screen: the totals slide shows its setup line, not the headline.
3. RALPH's 61x peak on Gake's cut day (R4b): not checked (no API keys here).
4. Browser Back after End + ArrowLeft x3 leaves the report for `/` (slides add no history entries). Not a bug unless
   cube wants per-slide history.

## Environment
- No `.env` on this VPS: no CoinGecko or Helius calls from here. Public RPC heaviness check:
  `/tmp/claude-1000/s/970174836335/scratchpad/sigs.sh <address…>`; live runner `run-wallet.mjs` in the same folder.
- Starts used this session: 2 (DfMx…, 3h65…) + reviewer 4 + smokes.
- `main` is checked out elsewhere: push with `git push origin HEAD:main`.
