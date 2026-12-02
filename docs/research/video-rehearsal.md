# Video rehearsal (lane 10, phase 2)

Date: 2026-12-02. Target: production `https://solana-wrapped-rosy.vercel.app` at `83ec36b`. Script under test:
`docs/plans/demo-video.md` (v3). Method: headless Chrome driven over raw CDP, 1920 x 1080 for desktop shots and
375 x 812 at 2x (mobile, touch) for phone shots. Only the three baked wallets, no provider calls, no keys, no dev server.
Every shot was driven by key presses and clicks, timed with a wall clock, and each caption number was checked for
visibility inside the viewport at the caption moment (text node, not `.sr-only`, bounding box inside the viewport).

## 1. Result

- Total, final script: **144 s = 2:24** (14 shots, `awk` command in `demo-video.md` section 8 prints `14 shots, 144 s, 2:24`).
  Add the 2 s end card (already inside shot 14's 7 s) and the video stays 36 s under the 3:00 limit.
- Total, raw measured takes: **134.5 s**. The final column rounds each shot up to a whole second and to the narration pace
  (2.3 words per second plus a 0.7 s tail), so it is the number to cut to.
- Phase 1 plan was 156 s. The rehearsal removed 12 s (shot 7 needs no scroll, shot 9 and 13 shortened by the real wording).
- Every number in the number table was re-read from live `GET /api/report/<wallet>` for both wallets (about 0.33 s per call,
  zero provider calls): 0 differences. The live mihao report is identical to `fixtures/report/5FZf....json`.

## 2. Timed table

"Plan" is the phase 1 plan. "Meas." is the measured take. "Final" is the script's seconds now. "Checks" is caption numbers
visible at the caption moment over the number of checks.

| # | Start | Plan s | Meas. s | Final s | URL | Checks |
|---|---|---|---|---|---|---|
| 1 | 0:00 | 12 | 9.4 | 10 | `/w/5FZf..ftiJ` | 2/2 |
| 2 | 0:10 | 10 | 6.4 | 7 | `/` then paste, lands on `/w/5FZf..ftiJ` | none needed |
| 3 | 0:17 | 12 | 9.0 | 9 | `/w/5FZf..ftiJ` slide 2 | 4/4 |
| 4 | 0:26 | 9 | 7.2 | 8 | `/w/5FZf..ftiJ` slide 3 | 5/5 |
| 5 | 0:34 | 11 | 10.3 | 11 | `/w/5FZf..ftiJ` slide 4 | 4/4 |
| 6 | 0:45 | 10 | 10.1 | 11 | `/w/5FZf..ftiJ`, method drawer open | 2/2 |
| 7 | 0:56 | 24 | 17.2 | 18 | `/w/5FZf..ftiJ` slide 5, no scroll | 9/9 |
| 8 | 1:14 | 8 | 9.0 | 9 | `/w/5FZf..ftiJ` slide 6, Share | 6/7 (see problem 1) |
| 9 | 1:23 | 6 | 9.8 | 10 | `/s/lvipyYYidOIw/opengraph-image` | image 1200 x 630 |
| 10 | 1:33 | 16 | 14.2 | 15 | `/w/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K` slide 4 | 3/3 |
| 11 | 1:48 | 12 | 11.1 | 12 | GitHub README `#how-coingecko-api-is-used` | 3/3 |
| 12 | 2:00 | 9 | 9.0 | 9 | GitHub `docs/research/why-both.md#2-data-need-by-data-need` | 1/1 |
| 13 | 2:09 | 10 | 7.2 | 8 | `/` (no wallet: "No wallet found", "Get Phantom", "See an example wallet") | 3/3 |
| 14 | 2:17 | 7 | 4.6 | 7 | end card (`data:` page, the CoinGecko lockup from `/brand/coingecko-api-lockup.svg`) | n/a |
| | | 156 | 134.5 | **144** | | |

Notes per shot (what was on screen at the caption moment):

1. Slide 1 "Your year" already open after a 0.6 s load. The teaser line and the "Tap to see what it cost" hint are in view.
2. Landing, placeholder "Paste any address" read from the input attribute. Paste to slide 1 took 1.2 s.
3. Slide 2 shows 640 trades, 62 days, 133 tokens, $65K and the notice "This report covers January 1 to November 13 only". The
   Window source line below it is under the fold at 375 x 812, which is why the script holds on the notice instead.
4. Slide 3: "mihao", $5.7K, 14x, Hypurr, $1.8K, all in view.
5. Slide 4: four numbers in view, 10.3 s measured against 11 s of narration.
6. The method drawer shows "$100" and "CoinGecko's daily history". Esc closes it.
7. The whole slide fits at 375 x 812 without scrolling. Nine of nine numbers visible.
8. Share POSTs `/api/share` with `{jobId}` and gets `{shareId}` in 0.62 s. See problem 1 about the confirmation.
9. The image is 1200 x 630 and reads +$5.8K realized; the card reads +$5.2K. The VO and caption name which one is read.
10. The second baked wallet, 28K7: slide 4 reached through the progress button ("Slide 4 of 6").
11. README heading, `ohlcv/day` and `market_chart/range` in view.
12. Needs the anchor URL. Without it the page opens at the top and the heading is off screen (scrollY 1016 with it).
13. See problem 2.
14. Rendered from a `data:` URL, 4.6 s measured because there is no narration load; the script keeps 7 s for the VO close
    plus 2 s of card.

## 3. Share links created

The app's own Share path (slide 6, Share button) was used. Canonical link for shot 9: `/s/lvipyYYidOIw` (mihao).
Image: `/s/lvipyYYidOIw/opengraph-image`. Three more links were created while probing the flow (`Euhqw763Vnd6` and two
whose ids were not recorded). They are public pages of the same baked wallet and need no clean-up, but they exist.

## 4. Problems found

Medium
1. **Share confirmation hidden at 375 x 812.** "Link copied." renders behind the footer until the slide body scrolls about
   141 px. The script scrolls 141 px after pressing Share. Repro: open `/w/5FZf..ftiJ`, go to slide 6, press Share,
   look at the bottom of the screen. Found and left by the rehearsal (product code was
   out of its scope); fixed after it in `4c5e213`, so the script no longer scrolls.

Low
2. **No connect button without a wallet extension.** The desktop connect button is not rendered in headless Chrome, so shot 13
   cannot show a click. The page shows "No wallet found" with a "Get Phantom" link and the "See an example wallet" link. Lane 11
   either records with cube's browser profile that has Phantom, or uses the paste fallback in `demo-video.md` section 9.
3. **`why-both.md` table is wider than 1920.** The gap column is cut off at 1920 x 1080. Crop to the left columns or zoom the
   page to 80%.
4. **"percentile" appears on screen in shots 11 and 12.** `why-both.md` and the README endpoint table mention the percentile
   sampler while the video claims no rank (D-036). Keep the camera off those rows or accept it as a description of a script.
5. **Two measures, one card.** The share image shows +$5.8K realized (sold only), the card shows $5.2K (including held
   tokens). Both are correct and labelled; the VO and caption for shot 9 name which one is read.
6. **Label.** The Share UI link says "Download", not "Download image". The script's fallback line is fixed.

Info
7. `Page.startScreencast` frames come out at CSS size (375 x 812) whatever the device scale factor. The recipe below
   polls `Page.captureScreenshot` instead to get 750 x 1624 frames.
8. Outside this lane, noticed: `LOADING_LINES` in `lib/slides/copy.ts` contains "Comparing you with {N} wallets..." which
   reads like a rank while the rank slide is hidden (production shows the loading screen only for non-baked wallets, so it
   is not in the video); the 8958.30 versus 8,959 rounding on one surface; the percentile mentions in the README.

## 5. Capture recipe for lane 11

Tools: Google Chrome (headless new), Node 22 with the built-in `WebSocket`, ffmpeg 9.0.2 (`/opt/homebrew/bin/ffmpeg`:
libx264, `overlay`, `scale`, `pad`, `crop`, `xfade`; no `subtitles`, no `drawtext`, so captions are PNGs).
Working code from this rehearsal lives in the session scratchpad (`rehearsal/lib.mjs`, `proof.mjs`, `assemble.sh`); copy
into `scripts/` only if lane 11 wants it committed.

Pass P (phone shots 1 to 10, 13):
1. Launch `Google Chrome --headless=new --disable-gpu --hide-scrollbars --force-color-profile=srgb
   --remote-debugging-port=<port> --user-data-dir=<tmp>`.
2. `Emulation.setDeviceMetricsOverride {width:375,height:812,deviceScaleFactor:2,mobile:true}` and
   `Emulation.setTouchEmulationEnabled`.
3. Navigate, wait for `document.readyState === "complete"`, remove `nextjs-portal` nodes (dev overlay, not present on prod).
4. Drive the shot with `Input.dispatchKeyEvent` (ArrowRight moves a slide, Escape closes the drawer) and
   `Input.dispatchMouseEvent` (progress buttons `aria-label="Slide N of 6: ..."`, "How we computed this", Share).
5. In a loop, call `Page.captureScreenshot {format:"jpeg", quality:90}` (about 18 per second at 750 x 1624), write
   `fNNNNN.jpg`, and push the elapsed milliseconds into `frames.json`.

Pass D (desktop shots 11, 12, 14): same, with `setDeviceMetricsOverride {width:1920,height:1080,deviceScaleFactor:1,mobile:false}`;
GitHub pages need the anchor URLs of section 2 and a 1.5 s wait.

Captions: for each caption, set `Emulation.setDefaultBackgroundColorOverride {r:0,g:0,b:0,a:0}`, load a `data:text/html` page
with the caption block, and `Page.captureScreenshot {format:"png", fromSurface:true}` to get a transparent 1920 x 1080 PNG.

Assembly (`assemble.sh`, one shot at a time, then concatenate the shot files):
1. Build a concat list from `frames.json`: `file 'frames/fNNNNN.jpg'` plus `duration <next - this>` in seconds.
2. `ffmpeg -f concat -safe 0 -i list.txt -loop 1 -i caption.png -f lavfi -i color=c=0xDCD6C8:s=1920x1080:r=30
   -filter_complex "[0:v]fps=30,scale=462:1000:flags=lanczos[p];[2:v][p]overlay=(W-w)/2:(H-h)/2:shortest=1[a];[a][1:v]overlay=0:0:enable='between(t,A,B)':format=auto[v]"
   -map "[v]" -t <seconds> -c:v libx264 -profile:v high -crf 20 -pix_fmt yuv420p -r 30 -movflags +faststart shot.mp4`.
   Desktop shots skip the phone scale and the pad.
3. Join with `ffmpeg -f concat -i shots.txt -c copy`, add the narration with `-i voice.wav -c:a aac -b:a 192k -shortest`.
4. Gate: `ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,pix_fmt,duration`
   must print h264, High, 1920, 1080, 30/1, yuv420p, and a duration under 180 s.
5. Kill Chrome after each pass (`pkill -f remote-debugging-port=<port>`). Heavy runs go through
   `lockf -k /tmp/orca-heavy.lock`. Recordings stay out of the repo.

## 6. Proof clip

`/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/rehearsal/proof/proof.mp4`
5 s of shot 3 (mihao slide 1 to 2) with a PNG caption overlay. ffprobe: codec h264, profile High, 1920 x 1080, yuv420p,
r_frame_rate 30/1, duration 5.000000 s, 144,400 bytes. The caption overlay renders (PNG with alpha), which confirms the
no-`drawtext` path works.
