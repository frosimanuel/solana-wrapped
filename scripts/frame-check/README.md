# frame-check

Dev-only tool that measures real motion timings of a page. It drives Chrome over the DevTools Protocol, performs an
action (tap, key) and records Chrome's screencast frames after it. It reports, per region, when motion starts and when
it ends, in ms from the action, plus how dense the frames were so you know whether to trust the numbers.

Node 22+ built-ins only (global `WebSocket` and `fetch`, `child_process`). No npm dependencies. Chrome is started
headless by the tool on a CDP port you choose (default 9680). `ffmpeg` is optional (contact sheet).

## Usage

```sh
# the app must already be running
node scripts/frame-check/run.mjs scripts/frame-check/scenarios/deck-next-slide.json --out /tmp/fc/deck
```

Flags: `--out <dir>` (required), `--port 9680` (CDP port; use 9680-9689 in this repo), `--rate 0.25` (optional
slow-motion, see below), `--chrome <path>`, `--headed`, `--no-contact-sheet`. The tool kills its own Chrome on exit.

## Scenario file

```json
{
  "url": "http://127.0.0.1:3973/w/<baked address>",
  "viewport": { "width": 390, "height": 844, "deviceScaleFactor": 1, "mobile": true },
  "steps": [
    { "wait": "[data-testid=slide-body]", "timeoutMs": 20000 },
    { "tap": "[data-testid=tap-next]", "action": true }
  ],
  "recording": { "durationMs": 3500, "preMs": 300, "stableMs": 200, "pixelDelta": 24, "minChangedFraction": 0.002 },
  "regions": [
    { "name": "slide-body", "selector": "[data-testid=slide-body]" },
    { "name": "hero-count", "selector": "[data-count-live]", "padding": 8, "baselineAtMs": 140 }
  ]
}
```

- `viewport` goes through `Emulation.setDeviceMetricsOverride` (not `--window-size`). Keep `deviceScaleFactor: 1`
  unless you need more pixels; frames and diffs scale with it. `reducedMotion: true` emulates the OS setting.
- Steps: `{wait: selector}`, `{tap: selector, at?: [fx, fy]}` (mouse press and release at the element centre),
  `{key: "ArrowRight"}`, `{fill: selector, text}`, `{waitMs: n}`. Mark the measured step with `"action": true`;
  without a mark it is the last tap, key or fill. Steps before it run first, then the page settles (`settleMs`,
  500), then the screencast starts, `preMs` of pre-action frames are collected, and the action fires.
- No action step at all means "record from load": t0 is the instant before `Page.navigate` (Node clock).
- `recording.durationMs` is the window after the action.
- `regions` are measured after the window, using each selector's final bounding box plus `padding`. A region that
  moves during the action is therefore approximated by where it ends up. The whole `viewport` is always measured too.
  `baselineAtMs` moves that region's baseline to the last frame at or before that offset, so motion that starts after a
  screen has arrived (a count) is not mixed with the arrival itself.

## Outputs (in `--out`)

- `frames/fNNN_t+00240ms.png`: every screencast frame, named by sequence and ms offset from the action
  (negative before it). Offsets come from the screencast frame metadata timestamps, not arrival time.
- `timeline.json`: scenario, Chrome version, t0 source, thresholds, frame-rate stats and verdict, per-region result,
  and the frame list. `series.json`: per-frame diffs per region (vs baseline and vs the final frame), for plotting.
- `contact-sheet.png` (6x5 tiles, evenly spaced frames, first to last) and `contact-sheet.txt`, which maps each
  tile (row, column) to its file name. The local ffmpeg has no `drawtext`, so labels are by file name, not burned in.

## What the numbers mean

- Action instant t0: the page's own `click` (tap) or `keydown` (key) event time, captured in the page
  (`performance.timeOrigin + performance.now()`); falls back to the Node clock. Both are epoch time, the same clock as
  the screencast timestamps.
- Changed region: a pixel changed when its largest RGB channel moved by more than `pixelDelta` (24). A frame counts as
  changed when more than `minChangedFraction` (0.2 percent) of the region's pixels changed.
- `motionStartMs`: first frame at or after the action that differs from the pre-action frame (the last frame before
  the action, else the first frame).
- `motionEndMs`: the first frame after which the region matches the window's last frame, and stays so for
  `stableMs` (200) until the window ends. Compared against the last frame, so slow ease tails below the threshold
  cannot end it early. `null` means it was still changing inside the last 200 ms (ambient loops do this).
- Frame-rate honesty: `frameRate` has the median, p90 and max interval between consecutive frames inside the active
  span (first post-action frame to the last frame where the viewport changed). Chrome emits a frame only when pixels
  change, so idle gaps are excluded on purpose. `usableFor80msCheck` is false when the median is above 50 ms or there
  are fewer than 3 intervals. A value is only good to about one frame interval (16.7 ms at 60 fps).

## Optional: `--rate <0..1>` (Animation.setPlaybackRate)

Slows CSS animations, CSS transitions and Web Animations (WAAPI) by that factor, so a fast motion yields more frames.
It does not slow `requestAnimationFrame` loops, `setTimeout` or `setInterval` timers, canvas or video, or anything
driven by `performance.now()` (a JS count-up, a spring computed in JS). `timeline.json` adds `animationTimeScale`
(real ms times the rate) per region, which is only valid for pure CSS/WAAPI motion. Mixed pages get mixed results: the
count on this app's slide 2 is rAF-driven, so at 0.25 its delay (CSS) stretched 4x while its run did not. Treat rate
runs as a way to see sequencing, never as the number to compare against the reference.

## Known limits

- Screencast is PNG only here (the decoder is built in; JPEG would need a library). On a loaded machine PNG encode
  can lower the rate: check the verdict every run.
- Timing is quantised to the frame interval; the Chrome compositor can drop or merge frames, and the screencast
  timestamp is the frame swap, not the display scanout.
- Headless Chrome, so no real touch or finger-follow, no GPU raster differences; the tap is a mouse click.
- Regions use final geometry; the pixel diff cannot tell which element moved, and a changing background inside the
  region counts as motion.
- One page, one action per run. Run it several times: this app showed 12 to 24 ms jitter in motion start.
- The tool never opens a URL by itself that you did not name. Do not point scenarios at `/w/<address>` for a wallet
  that is not baked: it starts a paid live job.

## Stability budget (`stability.mjs`): does anything jump?

`run.mjs` times motion; `stability.mjs` fails when the screen jumps. It opens a baked wallet, walks the deck with the
keyboard (`--steps` ArrowRight, then `--back` ArrowLeft, `--gap` ms apart) and samples every animation frame:

- **Layout shift**: every `layout-shift` entry (PerformanceObserver, buffered), including those right after an input
  (Chrome's CLS drops those; a jump after a tap is still a jump). Budget: sum `<= 0.01` (`--cls-budget`).
- **Snaps**: a visible heading, paragraph, button, link or counting figure in the slide body, or the top or bottom
  chrome, that moves more than 2 px (`--snap-px`) between two frames while neither it nor an ancestor had an animation
  or transition in effect in either frame. That is layout moving it, not the motion system. Budget: 0.
- **Flashes**: a frame where the leaving slide layer is still in the DOM, visible and opaque with its exit animation
  gone, i.e. the previous screen blinking back between two slides. Budget: 0.

Exit code 1 when a budget is exceeded. `--out <dir>` writes `stability.json` (every shift, snap, flash, the key marks).

```sh
# app running (pnpm build && pnpm start -p 3973); one Chrome at a time
W=http://127.0.0.1:3973/w/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K
node scripts/frame-check/stability.mjs --url $W --viewport 375x812 --mobile --pick "[data-option]" --gap 1800
node scripts/frame-check/stability.mjs --url $W --viewport 375x812 --mobile --reduced --pick "[data-option]" --gap 1800
node scripts/frame-check/stability.mjs --url $W --viewport 1280x800 --pick "[data-option]" --gap 1800
node scripts/frame-check/stability.mjs --url $W --viewport 1280x800 --reduced --pick "[data-option]" --gap 1800
```

`--pick <selector>` clicks the first match once, 1.2 s after it appears and outside a transition (the quiz options: a
pick reveals the answer, which used to push the whole screen up). Chrome is found from `--chrome`, `$CHROME`, the macOS
default, then `/usr/bin/google-chrome` and `/usr/bin/chromium*`. Never point it at a wallet that is not baked.

What it caught on 2026-12-09 (all fixed, each with a vitest guard):

- Flash: the leaving slide was painted for one frame at full opacity in its original place at the end of every flood
  transition (16 of 16 transitions at 375x812). `startRun` cancelled the exit animation on done and React removed the
  layer one render later. Guard: `tests/lib/motion/transitions/runners/runners.test.ts` ("the leaving layer after done").
- Snap: the quiz reveal pushed the question and the options up 43 to 56 px (CLS 0.027 to 0.034 at 375x812) because the
  answer was inserted into a vertically centered column. Guard: `tests/components/slides/quiz-v3.test.tsx`.
- Static rule "only transform and opacity animate": `tests/components/motion/no-layout-animation.test.ts` reads every
  stylesheet, Tailwind class and `element.animate` call for layout properties.

Not covered: frame pacing. Headless Chrome here rasterises in software, so dropped frames mostly measure this machine.
