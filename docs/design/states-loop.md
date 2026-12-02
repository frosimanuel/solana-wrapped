# States loop

Loading, slow and error screens, built through cube's screenshot loop: layout spec in words first, build, screenshot, list
5 things the screenshot shares with a default shadcn page, fix each, repeat until the list is empty. Spec sources:
`ux-flows.md` 3.2 to 3.4, `style.md`, `motion.md`. Gallery: `/dev/states` (dev only), one screen alone with `?case=<id>`.
Screenshots: `docs/media/screens/deck-state-<id>-375.png` (375 x 812 at DPR 2) and `-1280.png` for loading, rate-limit-long, unknown.

## Layout spec (written before the build)

One column, left-aligned, 375 px wide up to `max-w-md`; on desktop it hangs from the left margin (`lg:ml-12`), not centered.
Top: the title as a tiny tracked label, then the address in mono at 12 px, one line. Then a gap, then the one state.
Loading state: a 2 px ink progress line (real percent, or a static third when the job reports none), five lines, each with a
fixed 16 px marker column: a check for done lines (stamp), an arrow for the running line, nothing for pending ones. The running
line is semibold ink with a 1 px hairline that draws in under it (`m-draw-rule`); pending lines are grey. Slow adds one ink
sentence above the retention note. No skeleton blocks, no pulse, no button.
Error state: the title as the one big thing (40 px, weight 800, tight), body in grey beneath, one `Button` part at its default label style (uppercase, tracked, like the landing). Rate limit up to
90 s: the part's disabled look, reading "Retry in {N}s", enabled at zero. Rate limit over 90 s: body gives minutes
rounded up, action "Try an example wallet". The attribution sits at the very bottom like a folio.
Motion: error block uses `m-settle`; the done check `m-stamp`; the running rule `m-draw-rule`. Reduced motion is handled by
`lib/motion/motion.css` (durations 0, fill-mode both), so the final state is what shows.

## The 14 cases

loading, loading-start (no counts yet), slow, invalid-address, not-a-wallet, job-expired, not-ready, rate-limit-short,
rate-limit-long, budget-exhausted, wallet-too-large, busy, jobs-off, stalled (error `slow`), offline, unknown.
(The last three of ux-flows 3.3, STAGE_FAILED and REPORT_INVALID, share `unknown`.)

## Round 1 (first build)

Shared with a default page: (1) title and error heading are the same size and weight, no hierarchy; (2) the address wraps and
orphans "ND"; (3) the running-line marker is a tiny glyph sitting low; (4) the attribution floats right under the button;
(5) the disabled button is a grey-filled block with opacity, the stock disabled look.
Fixes: title became a 12 px tracked uppercase label and the error title 40 px extrabold; address at 12 px fits one line; markers
semibold in a fixed column, arrow instead of a chevron; attribution pushed to the bottom (`mt-auto`); disabled was a hairline box.

## Round 2

Shared with a default page: (1) a centered column on desktop; (2) the running line differs from pending only by colour; (3) the
offline title repeated the body word for word; (4) skeleton blocks under the lines (stock loading look); (5) the logo vanished on
paper (asset issue, belongs to the slides lane, now fixed there).
Fixes: desktop column anchored left; running line semibold; offline title "No connection"; skeleton removed (style.md bans it);
logo checked again after the slides lane changed it.

## Round 3 (final)

Remaining list: empty. Open notes: the long rate-limit is only reachable when `Retry-After` is above 90 s; an unknown
`Retry-After` keeps the generic body and an enabled "Try again" (the header is always sent by the server, so this is the
offline-proxy edge).

Round 4 (orchestrator review): the action is now the `Button` part, so labels match the landing and share page (label style comes from `components/ui/label-style`, not from the states code). Disabled look is the part's own grey block. Five shots had captured the Next build-error overlay and were re-shot after a clean check of each page.

## Comparison line and rate limit without Retry-After (lane deck-shell-fix)

- "Comparing you with {N} wallets..." was always shown, and always read "other wallets", because job progress carries no
  sample size. In production the rank is hidden for the 20-wallet placeholder, so the line promised work the report never
  showed. `LoadingState` now takes `sampleWallets` and shows the line only at `MIN_SAMPLE_SIZE` (100) or more.
  `ReportRunner` has no such number yet, so the line is left out. To bring it back the job progress needs a real
  `sampleWallets` field, set only when the percentile artifact is not a placeholder.
- A 429 with no `Retry-After` now counts down `RATE_LIMIT_DEFAULT_WAIT_SECONDS` (60 s) with the disabled
  "RETRY IN {N}S" button, and keeps "Try an example wallet" as a second action. Shot: `deck-state-rate-limit-no-header-375.png`,
  `deck-state-loading-start-375.png`.
