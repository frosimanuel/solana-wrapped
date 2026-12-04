# Wave B: the screens (D-047 to D-049)

Written by the orchestrator on Dec 4 2026 while Wave A finished. Wave A is gated and live at `dc79555` (tsc 0,
vitest 1,692 passed and 2 expected failures over 158 files, eslint 0, honesty 17 PASS, smoke 10/10). Launched the
same day.
The spec is `docs/design/wrapped-direction.md`; this file only says who owns what and which Wave A parts to build
with. Where they disagree, the direction file wins and this file gets fixed.

## Shared brief (paste into every lane prompt, then the lane's own section)

**Read first:** `CLAUDE.md`; `docs/design/wrapped-direction.md` sections 2, 3, 4, 5, 6, 7, 10 and 11, plus your
screen in section 8. The direction file is the look. Nothing on screen may look like the old paper-and-ink deck.

**Parts you build with (Wave A, already on main; import them, never edit them):**
- **Field colors** come from the stage: the stage root carries `data-field`. Inside a screen use only the CSS
  variables `--field`, `--ink`, `--accent`, `--accent-2`, `--on-accent`, `--accent-text` (and `--receipt-paper` for
  the receipt). No hex literals in components. Text is ink only; the accent goes on shapes and slabs; `--on-accent`
  is the only text color allowed on an accent slab. The table is `lib/design/fields.ts`.
- **Type classes** in `app/globals.css`: `type-hero` (Anton, sized by `--hero-chars` and `cqi`), `type-headline`,
  `type-display-word` (Anton words such as "THE GRAVEYARD"), `type-row`, `type-row-num`, `type-sentence`
  (Bricolage), `type-tag` (Space Mono, small caps label), `type-body`, `type-footer`. The page `/dev/type` shows them.
- **Big number:** `components/slides/WrappedHero.tsx` (lane A5) takes the view model's `hero` and does the count,
  the hidden-until-reveal slot and the settle. Every screen hero goes through it. Do not use the old `HeroNumber`.
- **Shapes:** `components/kit` exports `Comet`, `RingStack`, `Burst`, `DotGrid`, `TiltSlab`, `Scribble`,
  `Tombstone`, `ReceiptShell`, `TradingCardShell`. Each takes `seed` (deterministic) and most take `settled`. The
  page `/dev/kit` shows them. Animated parts carry the `kit-anim` class, which the stage pauses on hold and stops
  under reduced motion.
- **Beat clock:** `useBeat()` from `components/stage/use-beat.ts` returns `{ phase, settled, active, paused,
  requestSettle }`, phase being `setup` (0 ms), `beat` (900), `reveal` (1,800) or `settled` (3,400), measured from
  T0. Stage your screen off `phase`; never start your own timers for the beats. **Trap:** the clock reaching 3,400 ms
  sets `phase` to `"settled"` but leaves the `settled` flag false; only a tap, a seen screen or reduced motion set the
  flag. So "revealed" means `phase === "reveal" || phase === "settled"`, and a running count may finish after 3,400
  (see `WrappedHero.tsx`, which already does this). Anything you drive from JS (a counter, a stepped print) stops
  while `useScreenPaused()` (from `components/stage/use-settle.ts`) is true; CSS parts stop on their own through
  `kit-anim` and the stage root's `data-paused`.
- **Screen container** (drawn by `StoryShell`, not by you): `data-testid="slide-body"`, carries `data-field`, the
  `field` class, `container-type: inline-size`, `data-settled`, and is a flex column (`gap-6 px-6 pt-4 pb-8`) that
  scrolls (`overflow-y-auto`) inside the space between the segment bar and the footer band. The leaving screen is
  `slide-body-out` (inert, settled) while the candle flood runs (about 400 ms, 14 candles in the new field). The
  share pill sits bottom right just above the footer band: keep heroes and key rows out of that corner.
- `Deck.tsx` still passes the old `inverted` prop; the stage ignores it. Leave it; Wave C removes it.
- **View model** (`lib/slides/view-model.ts`, lane A4): every slide has `setup` (the setup line), `hero` (`Hero` or
  null) and `thin`; totals has `feesText` and `failedText`; each trade half has `amountLabel` and `hero`; the card
  has `archetype { id, title, why }`; the model has `profitLabels`. Every number on screen comes from these fields.
  Never parse a number out of a sentence.
- **Chrome** (segment bar, close, footer band with the CoinGecko logo and attribution, share pill, Paused tag) is
  drawn by `StoryShell` with `components/stage/Chrome.tsx`. Your screen does not draw attribution, the footer or the
  share pill, and nothing in your screen may cross the 36 px footer band.

**Rules:**
- Motion: transform and opacity only (plus `stroke-dashoffset`); no blur, no overshoot, no bounce; exit before
  enter; reduced motion mounts settled with static shapes; ambient loops only from the reveal on.
- A thin wallet gets a full-strength screen (shapes carry it). Missing rows are dropped, never zeroed or padded.
- Never write "Spotify" anywhere (code, copy, comments, commits). Plain language in product copy.
- TypeScript: `function` keyword and explicit return types on exports, `readonly` props, no nested ternaries,
  complex conditions in named booleans. Mobile-first at 375.
- Tests-first. Tests that pin the old look (class names such as `text-headline`, `py-5`, `gap-3`, HeroNumber sizes)
  are rewritten against the direction file; name each one you removed or rewrote and the clause that replaces it.
  Never touch tests on data, honesty, attribution, money, navigation or accessibility, and never relax a test.
- **Shared old test files** (`tests/components/slides/early-slides-motion.test.tsx`, `later-slides-motion.test.tsx`,
  `deck.test.tsx`, `story-shell.test.tsx`): edit only the `describe` or `it` blocks about your own screen, with
  small exact edits, and **do not commit these files**; list your edits in the report. The orchestrator commits
  them at the gate. Your own new tests go in a new file named in your section.

**Commands:**
- Targeted tests while iterating: `lockf -k /tmp/orca-heavy.lock pnpm vitest run <your test paths>`.
- Once at the end: `lockf -k /tmp/orca-heavy.lock pnpm typecheck`; report the exit code with `pwd` and branch from
  the same command. Other lanes' in-flight files may be red; report them, do not fix them.
- Screenshots: the orchestrator runs one `next dev` on port 3100. Never start your own server. Start your own
  headless Chrome on your CDP port:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$(mktemp -d)" --remote-debugging-port=<port> about:blank &`
  and remember its PID; kill it by PID when done (never `pkill` by name). Shoot with
  `node /private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/cdp-tools/shot-step.mjs <port> <url> <w> <h> <mobile 0|1> <loadWaitMs> <outPrefix> <presses> <times>`
  (`<scratchpad>` below is that same `/private/tmp/.../scratchpad` directory)
  (header comment explains it; one ArrowRight settles a running screen, the next moves on). Sizes 375x812 (mobile
  1), 375x667 (mobile 1), 1280x800 (mobile 0); the three baked wallets. Frames at setup, beat, reveal and settled
  (for example `300,1200,2200,4000`). Save under `<scratchpad>/wave-b/<lane>/`. Look at every frame you take
  (Read the PNG) and fix what is off before reporting.
- Only open `/`, `/dev/*` and `/w/<baked address>`. The baked addresses are
  `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND` and
  `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`. Any other address starts a paid live job: never.
- Git: `git add <your new files>` then `git commit -m "<msg>" -- <your paths>`; message ends with
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Never push; never checkout, restore, stash, reset,
  rebase, mv or amend; never `git add -A` or `.`. Never read or print `.env`.

**Final report** (one message): files touched; tests added, removed or rewritten, each with its clause; the vitest
line and typecheck exit code with pwd and branch; screenshot paths and what each shows; edits made to shared test
files; what you saw outside your scope; open questions for cube (they go to `docs/WAITING-ON-CUBE.md`, the
orchestrator adds them).

## Lanes

| Lane | Screen (section 8) | Owns | New test file | CDP port |
|---|---|---|---|---|
| B1 | 1 Your year, ultraviolet | `components/slides/IntroSlide.tsx`; rewrites `tests/components/slides/intro-fit.test.tsx` | `intro-v3.test.tsx` | 9861 |
| B2 | 2 In numbers, sun (receipt) | `components/slides/TotalsSlide.tsx` | `totals-v3.test.tsx` | 9862 |
| B3 | 3 Best and toughest, coral | `components/slides/TradesSlide.tsx`, `TokenChip.tsx` (trading-card chip; other screens import it unchanged and ask B3 through the report); `trades-slide.test.tsx`, `token-chip.test.tsx` | `trades-v3.test.tsx` | 9863 |
| B4 | 4 The graveyard, night | `components/slides/GraveyardSlide.tsx` | `graveyard-v3.test.tsx` | 9864 |
| B5 | 5 What if, mint | `components/slides/WhatIfSlide.tsx`, `Halves.tsx`; `what-if-slide.test.tsx`, `halves.test.tsx` | `what-if-v3.test.tsx` | 9865 |
| B6 | 7 Your card and End, lime | `CardSlide.tsx`, `CardFace.tsx`, `TurnReveal.tsx`, `ShareReveal.tsx`, `ShareActions.tsx`, `EndRow.tsx`, `card-motion.css`, `ProvenanceDrawer.tsx` (adds the archetype "why" line and the three profit labels to Method); their tests | `card-v3.test.tsx` | 9866 |
| B7 | Share page, OG image | `app/s/[shareId]/*`, `ShareTurn.tsx`, `lib/card/*`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`; `tests/lib/card/*`, `share-turn.test.tsx` | `share-v3.test.tsx` | 9867 |
| B8 | Landing, Loading, not-found | `components/landing/*`, `LandingForm.tsx`, `states.tsx`, `states.css`, `app/not-found.tsx`, `app/page.tsx`; `tests/components/landing/*`, `landing-form.test.tsx`, `states*.test.tsx` | `landing-v3.test.tsx` | 9868 |

No lane edits `components/stage/*`, `StoryShell.tsx`, `Deck.tsx`, `lib/motion/*`, `lib/design/*`, `components/kit/*`,
`app/globals.css`, `lib/slides/view-model.ts` or `lib/slides/copy.ts`. A lane that needs a change there says so in
its report; the orchestrator routes it.

**Lane notes:**
- **B1.** The hero is `slide.hero` (the multiple or drop with a missed or dodged sale, the trade count otherwise).
  The token sits on a lime `TiltSlab`. The comet sweeps lower left to top right in the beat. Tag line
  `{period} · {short address}` and the display word "YOUR YEAR" in setup.
- **B2.** The receipt is `ReceiptShell` on `--receipt-paper`, rows print stepped 120 ms apart at reveal; fees read
  `feesText` ("not counted" when unknown, never $0); the hero rule (volume when ≥ $1,000, else trade count) is
  already in `slide.hero`. At 375x667 the receipt may scroll with the More cue.
- **B3.** Best first, then the toughest slides through (exit before enter); "on paper" when not realized; a
  cream `Burst` behind the hero slot. Loss only: one reveal, no slide-through.
- **B4.** `DotGrid` soil rises in the beat; top three `Tombstone`s rise 250 ms apart; the rest a ruled list of up
  to five, then "+N more" opens Method. One dead token: one centered tombstone at 1.4x.
- **B5.** Violet `RingStack`, then the halves cover the slot and open on the hero. SOL rows only when `solStory`
  is complete. The screen is absent without a counterfactual (the view model already drops it).
- **B6.** Card title = `archetype.title` in Anton on `TradingCardShell`; three stat rows; Share and Replay; the End
  row keeps "Replay", "Try another wallet" and "Method". D-044's 375x667 card rules stay. Thin falls back to "The
  Quiet One" (already in the view model).
- **B7.** The share image is its own poster on the lime field: archetype title, three rows, the comet tail,
  attribution bottom-left. Satori with Anton and Bricolage ExtraBold only; drop SemiBold from `CARD_FONT_FILES`
  (cap math: 288,840 B against `CARD_FONT_BYTES_CAP` 307,200; never raise the cap). 1200x630 OG and the 4:5 card.
- **B9. Backdrop texture and motion** (D-051, cube input Dec 4 16:10 UTC), CDP port 9869. It is the one lane allowed in
  `components/stage/Backdrop.tsx` and `stage.css`, the `.field` grain block and grain tokens of `app/globals.css`,
  additive glow tokens in `lib/design/fields.ts`, `public/textures/*` and `docs/design/textures.md`. New test file:
  `tests/components/stage/backdrop-texture.test.tsx`. Screen lanes never style the backdrop; they keep their screen
  container transparent so the forms show through.
- **B8.** Landing: "Your Solana year" Anton marquee that crosses once and parks cropped, the comet draws behind it,
  the ring stack rotates slowly, the scribble boils under "year"; paste field, connect, demo chips, sample line.
  Loading: nothing for 300 ms, then the ring stack steps one notch per **real** job stage. not-found on the night
  field.
