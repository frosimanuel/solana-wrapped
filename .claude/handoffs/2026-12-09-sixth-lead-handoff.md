# Handoff · 2026-12-09 · Sixth lead (waves S1 to S3, D-078)

## Done and live (40eedfc; S1 03154fa, S2 e2dfd51)
- **18 motion clips ship** (intro + 17): quiz, totals, day1, busiest, top5, held, ticker, solyear-up/down/flat, and the
  seven personas. Each was checked by eye (contact sheet of its 8 frames) and passed the assembler's green and shape gates.
  solyear-down's first run was rejected for green in the encoded clip and regenerated. quiet-one's 8th frame jumped to
  another shape, so frame 7 holds as its last frame.
- **One clip band** for every screen: `components/motion/ClipBand.tsx` (+ `clip-band.css`). `flex-1` between the words,
  fills only free space, hides the object under 64 px (container query), and each slide cancels its own gap with a
  negative margin, so a screen with no room lays out exactly as before (MORE cues unchanged, checked).
- **Room per screen** (measured with a temporary manifest on the 4 baked decks): persona, ticker, day1, SolYear show on
  most phones; busiest, top5, held, totals at 812 tall; quiz and rhythm rarely. Card and graveyard get no clip.
- **Perps**: `coverage.perpsTxCount` counts the wallet's own successful transactions calling Jupiter Perps
  (`PERPHjGB…qJu`) from the program list the Helius fetch already keeps. Line: "You also traded perps on Jupiter: N
  transactions." on the ticker, or on a no-swap deck's totals sentence. Transactions, not positions. **Cached reports
  (7 days) show nothing until rebuilt**, e.g. HmGu walked live without it.
- **RALPH 61x**: correct (D-078.5). Highest daily close in the 30 days after the Jan 5 launch-day sale over that sale's
  price; the series is not clipped at the cut day. Not independently priced (free GeckoTerminal refuses data >180 days).
- Live walk after S3: HmGu 375x667, DNfu (cut) 375x812, 28K7 1280x800: every clip plays, no MORE; DNfu's SOL rose 1%
  in its window and shows the level clip.
- Gate: typecheck 0; vitest 4,537 tests, 5 failed (only `frames.test.ts`, ImageMagick 7 missing); lint 0 (4 warnings);
  build 0. Production: Vercel success, `smoke:prod` 10/10 (needs `BASE_URL=https://solana-wrapped-rosy.vercel.app`),
  honesty 0 failed for all three waves.

## Open
1. Clips not made: rhythm (wired, rarely has room), percentile (SlideFrame has no flexible slot), trades, what-if, fees,
   solmoments, longhold, doa, survivors (not wired), graveyard and card (decided against). To add one: wire
   `<ClipBand asset={clipFor(id)} active={active} className="min-h-0 -mt-<gap>" />` after the headline, measure the band
   heights with the walker before spending Codex time.
2. solyear-flat's track ends a little high; only shows when SOL moved under 2% (the cut wallet DNfu).
3. The ticker caps facts at 5; the perps fact is pushed last and could be cut on a wallet with 5 other facts.
4. Older items from the fifth-lead handoff 4 and 5 are untouched.

## Environment
- Frames: `/tmp/claude-1000/s/926172077780/scratchpad/art/<id>`; batch runner `art-batch2.sh` (private Codex lock;
  never run two Codex runs at once: the runner takes the newest image across all Codex sessions). Assemble with
  `asm.sh <id…>`; contact sheets with `sheet.sh <id>`; walker `walk.mjs` (logs each slide's clip id and band height).
- Codex: no usage limit hit; 22 objects at about 45 s per frame (6 min per object).
- `pkill -f <pattern>` kills your own shell when the pattern is in the command line: find PIDs with `ps` and `awk` instead.
