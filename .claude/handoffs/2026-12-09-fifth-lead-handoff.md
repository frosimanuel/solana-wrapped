# Handoff · 2026-12-09 · Fifth lead (waves R1, R2, D-077)

## Done and live (a3c1f50; docs after it)
- **Art works.** Codex 0.160 with the ChatGPT login generates images; it saves them to
  `~/.codex/generated_images/<session>/exec-<id>.png`, never into the work dir. That was the whole "no-image" failure.
  `scripts/art/frames/runner.ts` now copies the newest image written there during each call. About 1.5 min per frame.
- **Intro clip live** (0ab2e26): 12 Codex frames (gift box, lid lifts, coin rises, box sinks), checked by eye, assembled
  with `pnpm tsx scripts/art/frames/assemble.ts --object intro --frames-dir <dir>` (new CLI). mp4 332 KB, webm 491 KB,
  poster 25 KB; no green; shape jump 0.52 of 0.6. Plays in the intro's middle band in place of the comet, sized from the
  band's height, edges faded by a radial mask (the screen blend cannot reach the aura, so a dark rectangle showed).
  Band floor 120 px (112 px under 700 px height) so the hook fits 1280x800. Checked under `next start` at 375x812,
  375x667, 1280x800 and live on six deck walks (clip `held` at 6 s, webm served).
  The cross-fade in-betweens give the lid a soft double image during the 2 s transform; acceptable, not perfect.
- **Assembler fixes:** frames scaled to 1080x1920 first (Codex sizes vary: 941x1672, 941x1671); posters via ffmpeg
  libwebp (no `cwebp` on this VPS); `run()` names a binary that cannot start.
- **Review 5 leftovers** (2363b9e): tombstones in death order (same cap); MORE re-measured after the footer is reserved
  and on content resize; a wallet whose trades priced nothing drops "Tokens 0", "Volume $0.00" and the $0-vs-$0 SOL
  comparison; no "worth about $0.00"; quiz's lowest chip "1" not "Under 2". R2 (a3c1f50): "1 trade / this year".
  All checked live at 375x667 on HmGu, 3h65, 4DaB, 5wnt.
- Gate: typecheck 0; vitest 4,516 tests, only `frames.test.ts` fails (5, ImageMagick 7 missing: environment gap); lint 0
  (4 warnings); build 0. Production: Vercel success for 0ab2e26 and a3c1f50, `smoke:prod` 10/10, honesty 0 failed.

## Open
1. The other 27 motion objects (`pnpm tsx scripts/art/frames/runner.ts` dry run lists them). Each needs: frames
   (`--run --max-images N --work-dir <dir>`, flock), eye check, assemble, then wiring into its slide the way IntroSlide
   does (`getMotionAsset(id)`, band sized by height, `CLIP_MASK`), screenshots at three sizes. ~1.5 min per frame:
   persona objects are 8 frames (~12 min each). Priority list in `docs/design/motion-objects.md` (P1).
2. Perps are never named in the deck: the report holds no perps data; adding it needs Helius probes (no keys here).
3. RALPH's 61x on Gake's cut day (R4b): unchecked.
4. "Your stretch in numbers" headline never shows on screen (totals shows its setup line): not touched.
5. Browser Back after End + ArrowLeft x3 leaves the report (no per-slide history): not a bug unless cube wants it.

## Environment
- Frames: `/tmp/claude-1000/s/868922235274/scratchpad/art/intro`. Walker: `/tmp/claude-1000/s/868922235274/walk.mjs`
  (`node walk.mjs <base> <address> <out> [w] [h]`, uses the Playwright under `~/aider-projects/mashin-site`).
- Starts this session: 7 deck loads of cached reports + smokes. Note: when pushing, `main` is checked out elsewhere: `git push origin HEAD:main`.
