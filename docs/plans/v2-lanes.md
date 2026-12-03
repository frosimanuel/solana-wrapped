# v2 build lanes (V1 to V7)

The build of `docs/design/motion.md` (v2, lane 32), split as in its section 12. Decisions: D-038 to D-042. The video
waits for cube's visual sign-off (D-041), so no lane here touches it.

Order: V1 phase A (the interface) lands first, then V2 to V5 and V1 phase B run together. V6 runs from the start, since
it edits no component. V7 runs last.

## Rules for every lane

- **Read first:**
  - `docs/design/motion.md`, the whole file.
  - `docs/design/style.md`.
  - D-038 to D-042 in `docs/DECISIONS.md`.
  - Your row below.
- **Own only your files.** If you need a change in a file you don't own, don't make it. Put the exact change in your
  report.
- **Tests first.** Write or extend the test and run it. Watch it fail for the right reason: an assertion, not an import
  error, a typo or a broken mock. Then write the code. The report shows that RED.
- **Shared working tree.** Other lanes edit this checkout at the same time.
  - Iterate with targeted runs: `./node_modules/.bin/vitest run <files>`.
  - At the end, run each full gate once under `lockf -k /tmp/orca-heavy.lock`: `pnpm typecheck`, `pnpm test`,
    `pnpm lint`.
  - Report each gate's real exit code with the `pwd` and branch of that same command.
  - A failure in a file another lane owns: report it, don't fix it.
- **Commits.**
  - Run `git add <explicit paths>` then `git commit`. Never `-A`. Never push.
  - Never run `git checkout`, `restore`, `mv`, `stash`, `reset` or `rebase`.
  - If `.git/index.lock` exists, wait 5 s and retry. Never delete it.
  - Message: `feat(v2): <what> (lane V<n>)`, ending with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- **Keys.**
  - Never read or print `.env` or any env value.
  - A server shell loads keys with `set -a; source /Users/cube/casa/solana-wrapped/.env; set +a`.
- **Demo wallets only.** Never open `/w/<address>` for anything but the three baked wallets. Any other address starts a
  paid live job. The three are:
  - `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ` (mihao, the lead)
  - `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`
  - `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`
- **Copy.**
  - Never write "Spotify" anywhere.
  - Use plain words, no jargon.
  - Add no new number. Every number keeps its engine value and its provenance.
  - Every data screen keeps "Powered by CoinGecko API" (`lib/content/attribution.ts`).
  - No reference clip, frame or asset ships, and none goes into git.
- **Look.** Flat color, radius 0, no gradient, blur or shadow. Animate only `transform` and `opacity`. No overshoot.

### Screenshot loop (lanes with UI)

Build in your own copy, never in the main checkout, because other lanes build at the same time.
`$S` is `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad`.

```
L=$S/v<n>-build; mkdir -p $L
rsync -a --delete --exclude node_modules --exclude .next --exclude .git --exclude '.env*' /Users/cube/casa/solana-wrapped/ $L/
[ -d $L/node_modules ] || cp -Rc /Users/cube/casa/solana-wrapped/node_modules $L/node_modules
cd $L
export DEMO_WALLETS=5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ,FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND,28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K
(set -a; source /Users/cube/casa/solana-wrapped/.env; set +a; lockf -k /tmp/orca-heavy.lock ./node_modules/.bin/next build > build.log 2>&1)
(set -a; source /Users/cube/casa/solana-wrapped/.env; set +a; ./node_modules/.bin/next start -p <port> > server.log 2>&1 & echo $! > server.pid)
```

- **Dependencies.** If `package.json` or `pnpm-lock.yaml` changed since your clone, delete `$L/node_modules` and
  clone it again.
- **Build.** Use Turbopack (the default). A `--webpack` build renders unstyled.
- **Shots.** Use headless Chrome over CDP. `$S/rehearsal/lib.mjs` exports `launch(cdpPort, userDataDir)` with
  `viewport`, `nav`, `shot`, `key` and `ev`, and `$S/lane31/shoot.mjs` shows a full run. Use `scripts/frame-check/`
  once lane 34 lands it.
- **Viewports.** 375x812 at DPR 2, 375x667, and 1280x800.
- **What to shoot.** After settle (one tap), and at the wipe midpoint (200 ms) where your lane owns a transition.
- **Reduced motion.** Shoot it too, using CDP `Emulation.setEmulatedMedia` with `prefers-reduced-motion: reduce`.
- **Look at every shot.** Read the PNG. List what is wrong against `motion.md` section 11.3 and `style.md`, fix it, and
  re-shoot until the list is empty.
- **Clean up.** At the end, kill your server and Chrome (`kill $(cat server.pid)`, and check that the port is free),
  then delete `$L/.next`.

| Lane | Server port | CDP ports |
| --- | --- | --- |
| V1 | 3974 | 9690 to 9699 |
| V2 | 3975 | 9700 to 9709 |
| V3 | 3976 | 9710 to 9719 |
| V4 | 3977 | 9720 to 9729 |
| V5 | 3978 | 9730 to 9739 |
| V7 | 3980 | 9750 to 9759 |

### Report

Keep it under 400 words. Include:
- the commit hash and files
- the RED evidence
- the gates table
- the screenshot paths
- the choices you made without a source
- anything you saw outside your scope

## Lanes

### V1 shell, stage, wipe

**Owns:**
- `components/stage/*` (new: `Stage`, `Band`, `SettleProvider`, `use-settle.ts`)
- `components/slides/StoryShell.tsx`, `AttributionLink.tsx`, `ReportRunner.tsx`, `ProvenanceDrawer.tsx`
- `components/slides/EndRow.tsx`, but only as an extraction in phase A (V4 owns it after that)
- `components/motion/*`
- `lib/motion/beats.ts`, `lib/motion/motion.css`, `lib/motion/delays.ts`
- the motion block of `app/globals.css`
- the report route's page file, only to mount `MotionRoot`
- tests for all of these

**Phase A, the interface.** Make one commit, then report and stop.
- **Stage and Band:** `<Stage inverted? band?>` and `Band`. Band can be minimal at this point.
- **Settle hooks:** `SettleProvider`, plus `useSettled()`, `useSettleSignal()` and `useScreenActive()` in
  `components/stage/use-settle.ts`.
- **`lib/motion/beats.ts`:** every constant from `motion.md` section 6, keyed by screen. A test pins each one to the
  spec table.
- **`data-m`:** the attribute, plus the `[data-settled="true"] [data-m]` rule in `motion.css`.
- **`delays.ts`.**
- **`EndRow.tsx`:** a pure move of today's end row out of `StoryShell`, with no behavior change.

**Phase B, the rest.**
- **Stage and wipe:**
  - The persistent Stage and Band, centered at 1280. This replaces the 520 px left column.
  - The 400 ms wipe, up going forward and down going back, using `motion`.
  - `MotionRoot` around the deck, on the report route only.
- **Taps and keys:**
  - The interrupt rules (section 5.1): a tap mid-beat settles and does not advance; a tap mid-wipe settles the new
    screen; the next tap advances.
  - The seen set and Replay, keys and focus (5.2).
- **Progress segments:** they fill over 240 ms.
- **Layout at 375:** the body scrolls and the "More" cue shows. The footer sits outside the scroll area. Today slide 4's
  source line is cut by the footer at 375; fix it.
- **`ConnectChip`:** move it into the drawer. Today it overlaps the progress segments at 375.
- **The Method drawer's motion toggle:** store it in `localStorage` inside try/catch. The OS reduced-motion setting wins.

### V2 hero and early slides

**Owns:**
- `components/slides/HeroNumber.tsx`, `SlideFrame.tsx`, `IntroSlide.tsx`, `TotalsSlide.tsx`, `TradesSlide.tsx`
- `lib/motion/use-count-up.ts` and `lib/motion/count-up.tsx`, for deletion only
- their tests

**Work:**
- **`HeroNumber`:**
  - It counts with `useCountTo` (lane 33). `active` comes from `useScreenActive()`.
  - The ▲/▼ glyph goes to 0.6em, staying attached (lane 31 kept it attached).
- **Intro:** the title moment, rows, then the teaser beats.
- **Totals:** the count, then the caption at 2,140 ms, then the rows one by one.
- **Trades:** only one number counts. The toughest figure arrives final, after a 500 ms hold. Today both figures count
  at once.
- **Clean-up:** when `grep` shows no importer left, delete `use-count-up.ts` and `count-up.tsx`. Keep `parseCountText`
  in `count-format.ts`, because `count-curve.ts` uses it.

### V3 later slides

**Owns:**
- `components/slides/GraveyardSlide.tsx`, `WhatIfSlide.tsx`, `PercentileSlide.tsx`
- `components/slides/Halves.tsx` (new)
- `lib/motion/use-focus-cycle.ts` (new)
- their tests

**Work:**
- **Graveyard:** "N of 25" counts N only, then one sentence, then rows 250 ms apart, then the focus cycle.
- **What if:** the halves open over a figure that is already final. It never counts.
- **Percentile:** it is hidden (D-036). Build it to the spec so it is ready if it comes back.

### V4 card, finale, share

**Owns:**
- `components/slides/CardSlide.tsx`, `ShareActions.tsx`
- `components/slides/CardFace.tsx`, `TurnReveal.tsx`, `ShareReveal.tsx` (new)
- `components/slides/EndRow.tsx` (after V1 phase A)
- `app/s/[shareId]/page.tsx` and its image route
- `lib/api/share-card.ts`
- their tests

**Work:**
- **Card:** the turn reveal, then Share at 1,800 ms, then the end row at 2,200 ms.
- **Card face:** a 4:5 DOM render that equals the card model.
- **Fold:** Share stays above the fold at 375x667.
- **Share page:** a CSS-only turn, with no `motion` (D-042).
- **Images:** wait on `img.decode`.

### V5 landing, loading, routes

**Owns:**
- `components/landing/*`, `components/slides/LandingForm.tsx`, `components/slides/states.tsx`
- `app/page.tsx`, `app/not-found.tsx`, `app/s/[shareId]/not-found.tsx`
- their tests

**Work:**
- **Landing:** the beats and the sample line.
- **Loading:** the true stage lines swapping. It shows nothing for the first 300 ms, so a fast report doesn't flash.
- **Error state.**
- **Not found:** two staged beats, CSS only.

### V6 copy and view-model

V6 edits no component. It runs from the start.

**Owns:**
- `lib/slides/view-model.ts`, `lib/slides/copy.ts`, `lib/card/model.ts`
- the demo fixtures that `pnpm demo:rerender` rewrites
- `docs/content/slides-copy.md`, `docs/design/exit-gate.md`
- their tests

**Work:**
- **`motion.md` section 7, as amended by D-042:** the card keeps the missed sale.
- **Graveyard:** one sentence on screen. The other sentences go to Method.
- **Window strings:** "to today" becomes the report's real end date (`view-model.ts:295-296`, `310-315`).
- **Intro:** a title constant for V2 to import.
- **`LOADING_LINES`:** drop "Comparing you with {N} wallets..." while the rank is hidden (D-036). Every loading line
  must be true for the run it shows.
- **Money format:**
  - Slides 2 and 6 and the card still use the K format, while slide 5 shows whole dollars (lane 31).
  - Propose one precision rule and apply it.
  - The card slide and the share image must still match (`tests/lib/card/headline-parity.test.ts`).
- **Stale doc lines:** `$9.7K` at `docs/design/exit-gate.md:48` and `docs/content/slides-copy.md:156`.
- **Fixtures:** after any copy change, run `pnpm demo:rerender`. It makes zero calls. Never run `demo:bake`.

### V7 verify

Last. Owns `scripts/frame-check/` glue (`beats-manifest`) and e2e, if any. It runs the frame check and the screenshot loop
from `motion.md` section 11 on all screens, then the reduced-motion run, and writes `docs/design/v2-exit.md`.
