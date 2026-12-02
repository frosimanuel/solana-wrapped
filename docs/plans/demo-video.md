# Demo video plan

Status: v3, 2026-12-02, phase 2 done: every shot was driven on production at `83ec36b` over CDP and timed (details and
the capture recipe in `docs/research/video-rehearsal.md`). Seconds below are the measured takes, rounded up.
Owner: lane 10 `video-rehearsal` for the script, then lane 11 `video-record`.
Hackathon rule: video under 3 minutes. This script runs **2:24 (144 s)** including a 2 s end card, hard ceiling 2:45.

This file replaces the Dec 1 drafts and v1. v1 led with wallet `28K7...RV8K`, spoke a rank and an unfinished sample,
and assumed a dark app and a 7-slide deck. None of that is true any more (D-033, D-036, D-037; freeze review lines 7, 35-67,
72, 75, 78, 124-135, 167, 178, 216).

Sources: `docs/VISION.md` (wins on any conflict), D-033 to D-037 in `docs/DECISIONS.md`, `docs/research/freeze-review.md`,
`docs/research/why-both.md`, `docs/research/percentile-method.md` (only to confirm the rank stays out), the baked reports in
`fixtures/report/`, and the slide view model (`toSlideViewModel`, run offline on those reports, zero provider calls).
Production: `https://solana-wrapped-rosy.vercel.app`.

## 1. The sentence, the wallets, the window

**The sentence a judge should repeat:** "It showed me the sale I made too early, the tokens that died, and where every
number came from."

**Lead wallet: mihao**, address `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, short `5FZf...ftiJ` (D-033). A real, public
wallet, baked on 2026-12-02. It has a real missed sale: the part sold on November 10 was 5 days before a 12x.

**Second wallet: 28K**, address `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K`, short `28K7...RV8K`. Only its graveyard slide is
shown (5 of 12 tokens, TARD sold 3.6x up and dead the same day). "Second shot" is read as the second wallet, after the
mihao story. If cube wants it as the second shot of the whole video, swap shots 5 and 10 (same lengths).

**The window is part of the story.** The mihao report covers **January 1 to November 13** (the wallet has a very long
history, so the engine stops at 5,000 transactions; `extras.coverage.truncated` is true). The narration says so in shot 3,
and the card says "Jan 1 to Nov 13". No sentence in the video says "2026", "this year" or "all year" about mihao.

**Six slides, no rank.** The deck is: Your year, In numbers, Best and toughest, Graveyard, What if, Your card. The rank
slide is hidden (D-036: fewer than 100 wallets pass the sample rules), so the video never shows, says or implies a
percentile, a rank or "compared with other wallets". It does not use `docs/research/percentile-method.md` for anything.

## 2. Shot list

Times are cumulative. Seconds per shot are in the "s" column and sum to the total below the table.
Pass **P** = phone viewport (375 x 812, 2x) composed into the 1920 x 1080 canvas. Pass **D** = desktop 1920 x 1080.
Proves: **CG** CoinGecko as the core, **SOL** Solana integration, **CON** consumer appeal, **LT** long tail, **EXE** execution.
Voiceover (VO) is plain English. Every VO line is also the on-screen caption (shortened where marked), so the video
works with burned-in captions only (section 6).

| # | Start | s | Pass | On screen | VO (words) | Caption (burned in) | Proves |
|---|---|---|---|---|---|---|---|
| 1 | 0:00 | 10 | P | `/w/5FZf...ftiJ` slide 1 "Your year", already open. Teaser: "The part of mihao you sold on November 10 was 5 days before a 12x. Tap to see what it cost." Hold 8 s, then one tap. | "This wallet sold some mihao on November 10. Five days later, the price peaked at twelve times the sale price." (20) | Sold Nov 10. A 12x peak five days later. | LT, CON |
| 2 | 0:10 | 7 | P | `/` landing: "Your Solana year.", the one-line promise, field "Paste any address". Paste `5FZf...ftiJ` with Cmd+V, click "Show my year". The baked report opens straight to slide 1. | "This is Solana Wrapped. Paste any Solana address. No sign-up, nothing to install." (13) | Paste any Solana address. | CON, SOL |
| 3 | 0:17 | 9 | P | Slide 2 "In numbers": hero "640 trades on 62 days.", tiles 133 tokens and $65K. Hold on the notice "This report covers January 1 to November 13 only, because the wallet has a very long history." (the Window source line sits under the fold at 375 and is not used) | "640 trades on 62 days, 133 tokens, 65 thousand dollars moved. This report covers January 1 to November 13." (19) | 640 trades. Jan 1 to Nov 13. | CON, EXE |
| 4 | 0:26 | 8 | P | Slide 3 "Best and toughest": mihao $5.7K "14x, bought November 2, sold November 11, held 9 days"; Hypurr $1.8K "bought and sold October 29". | "Best trade: mihao, up 5.7 thousand dollars, 14 times. Toughest: Hypurr, down 1.8 thousand." (15) | Best: mihao +$5.7K. Toughest: Hypurr -$1.8K. | CG (day prices), CON |
| 5 | 0:34 | 11 | P | Slide 4 "The token graveyard": hero "2 of the 25 we checked", rows PLTR "lived 190 days" and Scooby "gone the same day you bought in". | "Two of the 25 most traded tokens have stopped trading. PLTR lasted 190 days. Scooby was gone the day it was bought." (22) | 2 of 25 tokens have stopped trading. | LT, CG |
| 6 | 0:45 | 11 | P | Same slide: tap "Method". Drawer "How we computed this" opens; hold 5 s on "A token counts as dead when its trading volume stays under $100 a day ..." and "Volume comes from CoinGecko's daily history". Esc closes. | "Tap Method. A token counts as dead when its daily volume stays under 100 dollars. The data is CoinGecko's daily history." (21) | Method: source, rule, dates. | CG, EXE |
| 7 | 0:56 | 18 | P | Slide 5 "What if": hero "$9.7K" "Left behind", "The part you sold on November 10 was 5 days before a 12x.", row mihao "Rose 12x". The whole slide fits at 375 x 812, no scroll: "Against just holding SOL" rows +$5,245, -$3,714, +$8,959, then the source line "Token and SOL/USD daily prices from CoinGecko." Point at each row as it is read. | "Now the cost. That part was sold on November 10 and rose twelve times: about 9.7 thousand dollars left behind. Against just holding SOL, this wallet still came out 8,959 dollars ahead. Prices are CoinGecko's daily closes." (38) | Left behind: $9.7K. Still +$8,959 vs holding SOL. | CG, LT, CON |
| 8 | 1:14 | 9 | P | Slide 6 "Your card": "You sold part of mihao 5 days before a 12x. That left $9.7K behind.", period "Jan 1 to Nov 13", "Result to Nov 13, sold plus still held" "$5.2K", short address, "Powered by CoinGecko API" with logo. Click "Share" (round trip about 0.6 s), then scroll the slide body down 141 px so "Link copied." and "Download" clear the footer (at 375 x 812 the confirmation sits behind it until you scroll). | "The card says it in one line, with a short address and the CoinGecko credit. Share makes a link." (19) | One card. Short address only. | CON, CG (attribution) |
| 9 | 1:23 | 10 | D | The shared image full frame (`/s/lvipyYYidOIw/opengraph-image`, 1200 x 630, scaled to fill): "12x", "mihao: the part you sold on November 10 rose 12x afterwards, about $9.7K more", "640 swaps", "+$5.8K realized", "2 dead tokens: PLTR, SCOOBY", "Powered by CoinGecko API". | "This is the image people see. It shows plus 5.8 thousand realized, from sold trades only. The card also counts what is still held: 5.2 thousand." (26) | Image: +$5.8K realized (sold only). Card: $5.2K with held tokens. | CON, CG |
| 10 | 1:33 | 15 | P | Second wallet. `/w/28K7...RV8K` slide 4: hero "5 of 12", "All 5 were gone the same day you bought in.", the line "You got out of TARD 3.6x up. It stopped trading that same day." Slow push-in on that line. | "Another wallet, a different story. Five of 12 tokens have stopped trading. This wallet got out of TARD at 3.6 times its buy price, and TARD stopped trading that same day." (31) | 28K7...RV8K: 5 of 12 tokens stopped trading. | LT, CG |
| 11 | 1:48 | 12 | D | GitHub README, heading "How CoinGecko API is used", the endpoint table: `.../tokens/{mint}/ohlcv/day` and `coins/solana/market_chart/range`. Highlight each row as it is named. | "CoinGecko is the core. Its daily token prices value every trade and find every death date. One call gives SOL's price for the year." (24) | CoinGecko: prices, death dates, SOL. | CG |
| 12 | 2:00 | 9 | D | `docs/research/why-both.md#2-data-need-by-data-need` rendered on GitHub, the table "Data need by data need" at the top of the frame; the right-hand columns are cut off at 1920, so point at the row "pump.fun bonding-curve swaps". | "Helius lists the transactions, because CoinGecko's wallet trades miss some meme-coin swaps. Our write-up is in the repo." (19) | Helius lists trades. CoinGecko prices them. | CG, EXE |
| 13 | 2:09 | 8 | D | Landing at 1920 x 1080 in the wallet profile: click the connect button (it only renders when a wallet extension is present), pick the wallet, approve; the chip shows the short address. **Needs a real wallet click: cube's.** Fallback in section 7 keeps the length. | "Prefer to connect? Pick a wallet. We only read the address. No signing, no payment." (15) | Connect, or just paste. Read-only. | SOL |
| 14 | 2:17 | 7 | D | End card on the app ground: "Solana Wrapped", the live URL, the repo URL, "Powered by" + CoinGecko API logo (from `lib/content/attribution.ts`). VO ends at 2:21, then 2 s of end card. | "Try your own wallet at the link on screen." (9) | Try your own wallet. | CON |

Total, computed (command in section 8): **144 s = 2:24**, 36 s under the limit. Spoken words 286. The rehearsal paced each
line at 2.3 words per second plus a 0.7 s tail and added the real latencies (page loads 0.4 to 0.7 s, paste to slide 1
1.2 s, Share round trip 0.6 s); the raw takes summed 134.5 s and rounding up per shot gives 144 s. A voice at 2.0 words per
second adds about 15 s in total, still under 2:45. Measured versus planned is in `docs/research/video-rehearsal.md`.

Cut order if the first assembly runs long: shot 9 (10 s), shot 12 down to 6 s, shot 8 down to 6 s. Cutting shot 9 gives
2:14. Never cut: the Method drawer (6), the attribution (8 and 14), the paste path (2), the connect path (13), the why-both
line (12), the cut-off sentence (3).

What each criterion gets: CoinGecko as the core in 4, 5, 6, 7, 11, 12 (and the logo in 8, 9, 14); Solana in 2 (read-only
paste of any address) and 13 (Wallet Standard connect, address only); consumer appeal in 1, 2, 4, 8, 14; long tail in 1,
5, 10; execution in 3, 6, 12.

## 3. Number table (every number spoken or shown)

All values read from the committed reports on 2026-12-02 (script check at the end of this section). `M` =
`fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json`, `K` =
`fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json`. `metrics` keys are flat dotted strings
(`M.metrics["graveyard.deadCount"]`). "Shown" is what the slide prints (the view model, same files). The recorder
pauses on each number and checks the shown text against the **live** report for that wallet.

| Shot | Spoken or shown | JSON path | Value in the file |
|---|---|---|---|
| 1, 5, 7, 8, 9 | sold November 10 | `M.extras.counterfactuals[45].soldAt` | 2026-11-10 |
| 1, 7, 8 | 5 days before | `M.extras.counterfactuals[45].daysBetween` (also `M.metrics["counterfactual.daysEarly"]`) | 5 |
| 1, 7, 9 | 12x | `M.extras.counterfactuals[45].multiple` (also `M.metrics["counterfactual.multiple"]`) | 12.196 |
| 7, 8, 9 | $9.7K left behind | `M.extras.counterfactuals[45].missedUsd` (also `M.metrics["counterfactual.missedUsd"]`) | 9671.54 |
| 3 | 640 trades | `M.sections[0].tradeCount` (also `M.metrics["totals.swaps"]`) | 640 |
| 3 | 62 days | `M.extras.totals.activeDays` | 62 |
| 3 | 133 tokens | `M.extras.totals.tokenCount` | 133 |
| 3 | $65K moved | `M.extras.totals.volumeUsd` | 65036.03 |
| 3, 8 | to November 13 | `M.extras.coverage.truncatedAt` (also `M.sections[0].provenance.window`) | 2026-11-13 |
| 4 | mihao $5.7K | `M.extras.win.profitUsd` | 5666.07 |
| 4 | 14x, bought Nov 2, sold Nov 11, held 9 days | `M.extras.win.multiple`, `.boughtAt`, `.soldAt`, `.holdDays` | 13.87, 2026-11-02, 2026-11-11, 9 |
| 4 | Hypurr $1.8K, October 29 | `M.extras.loss.lossUsd`, `.boughtAt`, `.soldAt` | 1751.96, 2026-10-29, 2026-10-29 |
| 5 | 25 checked | `M.metrics["graveyard.touched"]` | 25 |
| 5 | 2 stopped trading | `M.metrics["graveyard.deadCount"]` | 2 |
| 5 | PLTR lived 190 days | `M.extras.graveyardDetails[0].livedDays` (mint `2yfY...dpump`) | 190 |
| 5 | Scooby gone the day it was bought | `M.extras.graveyardDetails[1].livedDays`, `M.sections[1].tokens[1].deathDate` | 0, 2026-10-31 |
| 6 | dead under $100 a day | `DEATH_VOLUME_USD` in `lib/report/graveyard/constants.ts` | 100 |
| 7 | +$5,245 your result | `M.extras.solStory.yourResultUsd` | 5244.75 |
| 7 | -$3,714 held SOL | `M.extras.solStory.holdSolResultUsd` | -3713.55 |
| 7 | +$8,959 ahead | `M.metrics["pnl.vsSolUsd"]` | 8959 |
| 8 | $5.2K result to Nov 13 | `M.extras.pnlTotalUsd` (same as `solStory.yourResultUsd`) | 5244.75 |
| 8, 9 | 12x and $9.7K on the card and image | same as the first four rows, through `buildCardModel` (headline "12x") | see above |
| 9 | +$5.8K realized on the image | `M.sections[0].realizedPnlUsd` | 5779 |
| 9 | image headline, label, lines | rendered by `/s/lvipyYYidOIw/opengraph-image` from the share payload | "12x", "640 swaps", "+$5.8K realized", "2 dead tokens: PLTR, SCOOBY" |
| 10 | 5 of 12 | `K.metrics["graveyard.deadCount"]`, `K.metrics["graveyard.touched"]` | 5, 12 |
| 10 | TARD 3.6x | `K.extras.win.multiple` | 3.5514 |
| 10 | TARD stopped trading that same day | `K.sections[1].tokens[0].deathDate`, `K.extras.win.soldAt` | 2026-10-06, 2026-10-06 |
| 11 (caption option) | 133 CoinGecko calls, 51 Helius, for the mihao bake | `fixtures/report/5FZf....meta.json` `calls` | 133, 51 |

Two things to say honestly if asked:
- **+$8,959 vs the exact gap.** The report stores `pnl.vsSolUsd` as 8959; the exact difference of the two stored results is
  8,958.30. The slide shows the sum of the two rounded rows (5,245 + 3,714) so the three figures add up on screen (lane 16).
  The VO says "8,959", which matches the screen and the JSON field.
- **14x and 12x are different measures** (the best sale was 14x on its buy price; the missed sale rose 12x after the sale
  price). Shot 4 says "14 times" about the trade and shot 7 says "rose twelve times" about the price after the sale.

Verified live on 2026-12-02 (phase 2): every row above matches `GET /api/report/<wallet>` on production, not only the fixture.
Phase 1: every row above was read from the two JSON files by a script on 2026-12-02 (assertions passed for the mihao and 28K
rows; the shown strings come from `toSlideViewModel` on the same files). The card and share-image strings come from
`buildCardModel` and match the lane 23 wording. Re-run in phase 2 against production.

## 4. What the video does not say or show

- No rank, percentile, "Top N%", or "compared with other wallets" (D-036). The loading line "Comparing you with N wallets..."
  is therefore not shown (see section 9, item 1).
- No "Spotify", no "first Wrapped", no rival's name, no "best" or "only" about the product.
- No `?demo=1`, no synthetic data, no deck that is not a baked real wallet.
- No cNFT mint (D-026: not built; named as next in the README only).
- No "credits" (D-018: "API calls"). No "nothing is stored" (reports are kept 7 days, share links 90 days).
- No `.env`, no dashboard, no terminal with a key, no cube wallet, no extension list, no notification.
- No claim that mihao's result is "this year" or "2026": the window is January 1 to November 13.
- No profit shown as a flex of the owner: short addresses only (`5FZf...ftiJ`, `28K7...RV8K`), as on the app.

## 5. Where the data comes from (for the CoinGecko judge, shots 6, 7, 11, 12)

| Slide | CoinGecko | Helius |
|---|---|---|
| In numbers, Best and toughest | Day price of each token on the day of each trade: `onchain/networks/solana/tokens/{mint}/ohlcv/day` | The trade list: `getTransactionsForAddress` plus parsed events |
| Graveyard | Last day with volume above $100: the same OHLCV endpoint (`include_inactive_source=true`) | The tokens the wallet traded |
| What if | Daily closes for 30 days after each sale (OHLCV); SOL/USD for the window: `coins/solana/market_chart/range`, one call | The sales and the average price paid |
| Your card | The same numbers; "Powered by CoinGecko API" and logo | Same |

Source: the `provenance` entries in the view model, README "How CoinGecko API is used", `docs/research/why-both.md` section 2.

## 6. Voiceover and captions

Recording a voice is cube's. The video is written to work with **captions only**:

- Every VO line has a caption (shortened in the table) burned in, 10 words or fewer, same wording, large, in the empty
  area left or right of the phone in pass P and bottom third in pass D.
- Every number in a VO line is also on screen in the same shot (the table rows above), so a muted viewer loses nothing.
- Cadence is slow enough to read: 22 words in 11 s is the densest line. No line needs sound to make sense.
- If cube does not record a voice, ship the captions-only cut; the runtime does not change.

## 7. Capture plan for phase 2 (production, 1920 x 1080)

**Tools checked on this machine (2026-12-02, nothing installed):**
- `ffmpeg` and `ffprobe` 9.0.2 at `/opt/homebrew/bin`, with `libx264`, filters `overlay`, `scale`, `pad`, `crop`, `xfade`.
  **No `subtitles` filter and no `drawtext`** (no libass or freetype in the build). v1's `subtitles=captions.srt` command would
  fail. Captions are burned in as transparent PNG overlays instead (below).
- avfoundation lists `Capture screen 0` (index 4) and the microphone `Micrófono del MacBook Air` (audio index 0).
  Screen capture needs Screen Recording permission for the terminal (cube's, only for the fallback method).
- `/Applications/Google Chrome.app` exists. Node v24 (global `WebSocket`). No Playwright or Puppeteer in `node_modules`.

**Method A (primary): headless Chrome over raw CDP, scripted.** (Recipe tested in phase 2: pass P polls `Page.captureScreenshot`
(jpeg, 750 x 1624, about 18 frames per second) instead of `Page.startScreencast`, because screencast frames come out at
375 x 812 even with a device scale factor of 2. Exact recipe in `docs/research/video-rehearsal.md`.) No Screen Recording permission, no cursor, repeatable.
1. Launch Chrome `--headless=new` with a fresh profile under `/tmp`, remote debugging on a local port.
2. Pass P: `Emulation.setDeviceMetricsOverride` 375 x 812, scale 2, mobile. Pass D: 1920 x 1080, scale 1.
3. `Page.startScreencast` (png, every frame) to files with the frame timestamps; build a constant 30 fps clip per shot with
   the ffmpeg concat demuxer and `-vf fps=30`. Gestures are scripted: `Input.dispatchTouchEvent` for taps, `Input.insertText`
   for the paste, `Input.dispatchKeyEvent` for Esc, so each shot has the same timing every run.
4. Drive production only (`https://solana-wrapped-rosy.vercel.app`). Both wallets are baked and load without a provider call.
   The Share click calls the app's own `/api/share` once (a real link, expected). Never start a dev server.
5. Compose: pass P frames scaled to 462 x 1000 and overlaid, centred, on a 1920 x 1080 flat ground (`#F3F0E8`, the app's
   paper) with `overlay`; pass D frames used as is. Captions: render one transparent 1920 x 1080 PNG per caption with headless
   Chrome (HTML text, `Emulation.setDefaultBackgroundColorOverride` transparent), then `overlay=enable='between(t,a,b)'`.
6. Export: `-c:v libx264 -profile:v high -crf 20 -pix_fmt yuv420p -r 30 -movflags +faststart` (30 fps is enough for a deck; 150 s
   at about 4 Mbit/s is about 75 MB). Audio, if recorded: 48 kHz WAV, loudnorm to -16 LUFS, AAC 160k.
7. Gates: `ffprobe -v error -show_entries format=duration,size:stream=width,height,avg_frame_rate -of default=nw=1` reads
   duration under 180 (target 150 to 160), 1920 x 1080, 30 fps; then extract a frame every 2 s and look at each for keys, `.env`, a
   terminal, a long address that is not on the allowed list, a notification.

**Method B (fallback): headed Chrome plus avfoundation.** Same viewports, ffmpeg
`-f avfoundation -framerate 30 -capture_cursor 0 -i "4:none"` cropped to the viewport after a calibration screenshot.
Needs cube to grant Screen Recording to the terminal. Use it only if CDP frames drop.

**Where files live.** Raw captures, caption PNGs and the cuts go under `docs/media/demo/rehearsal/` (gitignored, never
committed) or `/tmp`; delete frames after the export.

**Shot 13, the wallet click.** Headless Chrome has no wallet extension, so the connect shot cannot be recorded by Method A.
It is cube's: a Chrome profile with one wallet extension holding a throwaway wallet with no funds (never cube's own), 10 s,
1920 x 1080 desktop. **Paste fallback that keeps the length (8 s):** record the landing on desktop with no extension. The app then
shows "No wallet found" with a "Get Phantom" link and no connect button.
Paste `28K7...RV8K` and click "Show my year". Swap the VO and caption to: "No wallet needed. Paste any address and we only read it." (11)
and the caption "Paste any address. Read-only." Do not claim a connect that is not shown.

## 8. Rehearsal (phase 2) and total check

Run when the pending fixes are live: `git status -sb` shows no "ahead", the Vercel deployment for that hash is Ready,
`pnpm smoke:prod` passes, `scripts/check-prod-honesty.sh` prints `failed checks: 0`.

- [x] Re-read the number table against the live `/api/report/<wallet>` for both wallets (zero provider calls): 35 of 35 rows
      match (2026-12-02, production `83ec36b`; the live mihao report is identical to the fixture).
- [x] Walk shots 1 to 14 on production, timed (CDP, 375 x 812 at 2x for P, 1920 x 1080 for D). Table: `docs/research/video-rehearsal.md`.
- [x] Note every shot that runs long or shows a loading state: none loads slowly; shot 8 needs a scroll to show the confirmation.
- [x] `ffprobe` a 5 s proof clip: h264, 1920 x 1080, 30 fps (path in the rehearsal doc).
- [x] Tune this file and commit it.
- [ ] Lane 11: record the full cut with the recipe, with cube's voice or captions only, and the shot 13 wallet click.

Total check (re-run after any edit to the table):

```
awk -F'|' '/^\| [0-9]+ \| [0-9]+:[0-9][0-9] \|/ {gsub(/ /,"",$4); s+=$4; n++} END {print n " shots, " s " s, " int(s/60) ":" sprintf("%02d", s%60)}' docs/plans/demo-video.md
```

Output on 2026-12-02 after the rehearsal: `14 shots, 144 s, 2:24`.

## 9. Fallbacks, and what was wrong outside this file

| What stalls | What to do |
|---|---|
| A baked slide shows a number that differs from the table | Stop. Reload (baked wallets load instantly). If it still differs, the fixture or the app drifted: fix the table only if the app matches the JSON, otherwise report it. |
| The Share click is slow or fails | Re-click once. If the link does not come, use the "Download" link, and change the shot 8 VO to "Download makes the image." |
| Share image slow (OG route cold) | Open `/s/<id>/opengraph-image` once before the take, then record. |
| GitHub is slow or the repo is not public yet | Record shots 11 and 12 from the rendered markdown of the working tree, or cut to the app's Method drawer for 12 s and say so. |
| Production down | Stop and report; never record from a local server with synthetic data. |
| CoinGecko budget | Nothing in this script makes a live provider call. |

Outside this file (for the orchestrator; not edited here):
1. `lib/slides/copy.ts:121` still lists "Comparing you with {N} wallets..." among the loading lines (`components/slides/states.tsx:94`
   renders it), although the rank is hidden (D-036). A cold run would show a rank claim. This is why the script has no loading
   shot, and it is also a cost reason (a cold mihao run is about 133 CoinGecko and 51 Helius calls).
2. The share image says "+$5.8K realized" (`realizedPnlUsd` 5,779) while the card slide says "$5.2K, sold plus still held"
   (5,245). Both are labelled correctly, but a viewer sees two results for one wallet. The VO never speaks either on the image.
3. `docs/WAITING-ON-CUBE.md` still asks which wallet to feature (permission for `28K7...RV8K`); the same question applies to mihao.

## 10. Submission text (matches the video)

Rules: no "first Wrapped", no cNFT, no rank, no number outside the table, no claim the video does not show. Word counts
are of the paragraph as written, checked with `wc -w` (section 11).

### 100-word blurb

```
Solana Wrapped is a year in review for any Solana wallet. Paste an address, or connect a wallet that we only read, and it shows your trades, your best and toughest moves, the tokens that died with the day each one stopped trading, and the sales you made before a price climbed. It also compares you with simply holding SOL. Every price and every death date comes from CoinGecko's daily token history, and every slide has a Method note naming the source and the rule. Helius lists the transactions, because CoinGecko's wallet trades miss some meme-coin swaps.
```

### 300-word blurb

```
Solana Wrapped is a year in review for any Solana wallet. Paste an address, or connect a wallet that we only read, and get a short story of your year.

What makes it different is the long tail. Most wallets are full of small tokens that nobody tracks and that often die within days. We show which of your tokens stopped trading and the last day each one traded, taken from CoinGecko's daily trading volume. We also show the sale you made too early: in our example wallet, the part sold on November 10 was followed five days later by a 12x peak, about $9.7K left behind. The same slide compares you with simply holding SOL. Each profit or loss is priced on the day it happened, not at today's price.

CoinGecko is the core. Token price history from the on-chain endpoints prices every trade and finds every death date, including tokens that have no coin page. One call to the SOL price history covers the window. Every slide has a Method button that opens the source, the rule and the date range for the numbers on it, and every slide and card carries the CoinGecko attribution. A report for one wallet takes dozens to a hundred or more API calls, and repeat requests are cached by token and day.

On Solana, any address works in read-only mode, and the connect button uses the Wallet Standard to fill in the address. We never ask for a signature or a payment. Helius lists the wallet's transactions, because CoinGecko's wallet trades miss some meme-coin swaps. Our write-up in the repo says exactly where each provider fell short and what we would ask CoinGecko to add.

The live app is at https://solana-wrapped-rosy.vercel.app.
```

## 11. Open points for cube

1. Record a voice or approve the captions-only cut (section 6). 2. Do the shot 13 wallet click or accept the paste fallback
(section 7). 3. Permission to feature mihao and `28K7...RV8K` as short-address examples (`docs/WAITING-ON-CUBE.md`).
4. Upload as an unlisted YouTube video and paste the URL into the form (`docs/plans/submission.md`).
