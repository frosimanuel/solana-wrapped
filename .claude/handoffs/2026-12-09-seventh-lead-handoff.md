# Handoff · 2026-12-09 · Seventh lead (critic and improver loop, D-079, D-080)

cube's ask: "multiple rounds to make it look amazing overall and enter a loop where you have an improver and a critique".
Three critic rounds ran; two improver waves plus one blocker fix shipped. **Next rounds run on cube's AWS server, not the VPS** (coordinator, after round 2; this lead read that late and ran critic 3 + the R3-01 fix on the VPS). VPS limits: at most 2 agents and 2 browsers, full gates one at a time under flock. Stopped at the context budget, not at "only
minor left": round 3 still has 5 majors. The next lead runs improver wave 3 from the briefs below, then critic round 4
(Opus, the final round per the brief), then stops.

## Live (a3a0829)
- Wave T1 a4d768f (D-079): dark persona share card (slide, poster, OG); trades end on equal halves, win on top; hero by
  ~600 ms, settled ~1.6 s; rhythm grid; no repeated facts (rhythm/busiest, small print/receipt, fees, Perps moves under
  the receipt); cover no longer promises the next tap; quiz answer inside the picked option; missed-sale method + $ sold;
  graveyard rows "Day one"; stored SOL year names its real start.
- Wave T2 1d1a91a (D-080): "about N a day on average" (was a false "at least"); "Your result" split into sold + still
  held; "the one you let go too early" cover tag; more repeats cut (DOA folds into graveyard, persona callbacks);
  one-token and tiny-loss wallets; full-width card with figure + label, persona reason as hero; share link field + Copy,
  one share id per report (server index), Download = 1080x1350 poster, poster on the share page under 768 px; trades
  header kept; cut disclosure moved up; short-window rhythm row; graveyard 2x2; crossfade (no black flood); frosted
  What-if doors; "Tap to continue" on phones.
- a3a0829: R3-01 blocker, card rows numbered after the hero (never "01 … 03").
- Each wave: gates green (typecheck 0; vitest 4,686 tests, 5 failed = `frames.test.ts` only, ImageMagick 7 missing, an
  environment gap; lint 0 errors, 4 warnings; build 0), Vercel success, `smoke:prod` 10/10, honesty 0 failed.
- Before/after: `docs/media/review-loop/` (card, OG→poster, trades, rhythm, What-if before).

## Wave 3 briefs (round 3 findings, screenshots in `/tmp/claude-1000/s/411922343458/scratchpad/critic-r3/`)
1. **R3-02/03 (major, honesty feel)** What-if: the vs-SOL table fights the hero. FKey: setup promises "what it saved",
   $77.53 sits in mono while "Your result -$354.86 / kept SOL +$0.28" dominate, right after "SOL fell 51%" (different
   windows: per-buy hold periods vs the year). HfzG (a holder): "Your result -$448". Suggested: the saved/missed $
   becomes the hero; move the SOL comparison to SolYearSlide (it already accepts it, `resultNote` is carried but not
   rendered there) or label its window ("SOL over the days you held each token"); never under MORE at 375x667.
2. **R3-04 (major)** Landing: "No wallet found · Get Phantom" is the first thing a judge sees; no art. Show "Connect
   wallet" with a small Phantom hint; one persona poster above the fold (`public/card-art/persona/`); label the sample
   wallets by persona.
3. **R3-05 (major)** Restating lines under heroes ("DOWN 51%" then "SOL fell 51%"; "-$59" then "Loss on this trade:
   $59"; "NO. 1 THALIE" + THALIE chip). Drop solmoments when SOL year already shows high and low (or keep only the worst
   day).
4. **R3-06 (major)** Desktop 1280x800: frame the phone column (rounded border, soft shadow), Previous/Next inside or
   beside it, type ~1.15x above 1024 px.
5. Minors: Q1 underlined in the card hero (looks like a link); top-five ties by $ and say "trades" not "swaps"; rhythm
   dots faint, size/tint by trade count; tiny receipt shows "Failed, fee paid 0" (hide zero rows); card figure peach in
   the deck, lavender on images (pick one); Share full width; graveyard kicker jumps size; share-page privacy text too
   big; FKey intro says ÜBERCAT three times.
Clip verdicts so far: what-if and trades "would benefit" (round 3), round 2 said what-if no (persona clip follows it).
None given yet; only if wave 3's redesign leaves room. Rhythm, solmoments, DOA, graveyard, card: no clip.

## Not fixed, on purpose
- Percentile hidden: sample is 59 wallets after the bot filter, under the 100 minimum (WAITING-ON-CUBE has the top-up).
- Clips under 64 px of band stay hidden (forcing a minimum pushes words under MORE); hidden bands now collapse.
- Token logos (long-tail tokens mostly have none). Baked 28K7 still predates the Jan 1 SOL start (re-bake costs credits;
  the screen now names its real start date).
- 5FZf receipt at 375x667: its last row ("Most swaps") sits under MORE since the cut disclosure moved up (honesty wins).

## Environment
- Walker: `/tmp/claude-1000/s/411922343458/scratchpad/walk.mjs <base> <address> <out> <w> <h>`; critics used it with
  `next start` on port 3917 locally or production. Stop servers by PID from `ss -ltnp | grep 3917`; never `pgrep -f`
  with a pattern that is in your own command line (it matches itself).
- Persona stills for the card came from `/tmp/claude-1000/s/926172077780/scratchpad/art/persona-*/frame-08.png`;
  `scripts/art/make-card-art.sh <dir>` rebuilds `public/card-art/persona/`.
- `scripts/secret-scan.sh` exits 2 here ("env file missing"): pattern scan clean, real-value comparison can't run.
- Critic round 2 started 14 fresh reports in about an hour; plan wallet runs (baked: 5FZf, FKey, 28K7, HfzG free).
