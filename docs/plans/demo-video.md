# Demo video plan

Status: v1, 2026-12-02. Owner: orchestrator. Target runtime 2:30 with every shot in, 2:20 without the optional
percentile shot; hard ceiling 2:45 for the shot list and 3:00 for the rule (hackathon: under 3 minutes).
Record Dec 13, rehearse Dec 12, buffer Dec 14, submit Dec 14 (`docs/plans/2026-12-02-finish-map.md` section I, J).

This plan supersedes `docs/demo/video-script.md`, `storyboard.md`, `recording-plan.md` and `shot-checklist.md`
(Dec 1 drafts) where they disagree. Three things changed since those drafts:

1. The real reports say wallet `28K7...RV8K` is the juicy one and `FKey...c4ND` the quiet one. The old checklist
   had them the other way round and flagged it UNVERIFIED. It is now verified (section 2).
2. Neither real report has a sell-then-climb counterfactual (`extras.counterfactuals` is `[]` on both). The Dec 1
   script opened on one. This plan does not claim one anywhere (rule: no claims we cannot show).
3. The deck is the 7-slide order proposed in `docs/design/screens.md` (a proposal until the orchestrator adopts it,
   see "Dependencies"). Slide ids below are the ones in `docs/content/slides-copy.md`, with the screens.md number
   in brackets.

Sources read: `CLAUDE.md`, `docs/VISION.md`, `CONTEXT.md`, finish map (sections I, J, dates), `docs/design/slides.md`,
`docs/design/screens.md`, `docs/design/motion.md`, `docs/content/slides-copy.md`, `docs/research/wrapped-landscape.md`,
`docs/research/why-both.md` (sections 1 and 5), `docs/research/cnft-spike.md`, `README.md`, both
`fixtures/report/*.json` and their `.meta.json`. Production URL `https://solana-wrapped-rosy.vercel.app` answered
HTTP 200 on 2026-12-02.

## 1. The sentence and the first 10 seconds

**The sentence a judge should repeat:**

> "Paste any Solana wallet and it shows your year, including the dead tokens and the day each one died, with the
> source of every number one tap away."

It carries the four criteria in one line: consumer (paste any wallet), long tail (dead tokens with real dates),
CoinGecko as the core (the dates and prices are CoinGecko history), execution and trust (provenance on every number).

**First 10 seconds (0:00 to 0:10), cold open on a slide, no logo, no landing page.** The graveyard slide of wallet
`28K7...RV8K`, phone frame, already settled when the first frame arrives. On screen: "5 of 12 tokens" as the hero, the
tombstone rows with their last-active dates, and the cross-reference line "You got out of TARD 3.6x up. It stopped
trading that same day." Voiceover, 18 words, starts on frame 1:

> "This wallet got out of TARD at 3.6 times its buy price. TARD stopped trading that same day."

Caption (burned in): "Your Solana year, with the tokens that died." The product name is said in shot 2, not here.
Why this opens: `wrapped-landscape.md` section 4 found every recap opens with a total and that labels and
dated surprises are what get sent; `screens.md` section 6 picked this exact line as the strongest real moment. It is
the only moment in our real data where a win and a death meet (best trade TARD, dead the same day).

If the cross-reference line is not built by Dec 11, open on the same slide without it: hero "5 of 12 tokens", and the
voiceover becomes "Five of the twelve tokens this wallet touched are dead. Each one has a real last day." (19 words).
Decide on Dec 11 at the freeze; do not discover it on Dec 13.

## 2. Demo wallet: `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K` (short: `28K7...RV8K`)

Chosen over `FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`. Both reports were baked 2026-12-02 from real data.

| | `28K7...RV8K` (chosen) | `FKey...c4ND` |
|---|---|---|
| Counterfactual (`extras.counterfactuals`) | none (`[]`) | none (`[]`) |
| Graveyard | 5 dead tokens (TARD x2 mints, PlagueNut, XMART, SATOSHI), death dates 2026-10-06 (3) and 2026-10-15 (2), out of 12 tokens | 3 dead tokens (Art, UBERCAT, AI), all 2026-10-03, out of 6 tokens |
| Win | TARD, +$312.85, 3.55x, bought and sold 2026-10-06, and TARD is in the graveyard | none (`win` absent, `bestMoment: null`) |
| Loss | PlagueNut, -$102.10 (also dead) | AI, -$59.09 (also dead) |
| Against SOL (`metrics pnl.vsSolUsd`) | +$303.05 ahead (result +$157.34 vs holding SOL -$145.71) | -$12.33 (result -$238.17 vs -$225.84) |
| Size | 35 trades, 12 tokens, 6 active days, 87 transactions | 14 trades, 6 tokens, 3 active days, 36 transactions |
| Percentile | placeholder sample of 20 wallets, Top 65% on tokens (not showable) | placeholder, Top 80% |
| Calls to bake (`.meta.json`) | 31 CoinGecko, 17 Helius | 17 CoinGecko, 16 Helius |

Why `28K7`: neither wallet has a counterfactual, so the better story is the better graveyard plus a win to
cross-reference it with. `28K7` has more dead tokens (5 vs 3, in absolute terms), the only win ("+$313, 3.6x"), the win
token is dead (the cold-open line only exists here), and it ends the story on a high note (+$303 ahead of SOL) where
`FKey` ends on -$238. `FKey` stays as the second wallet for the quiet-wallet and a "same year as SOL" cut only if
time allows (it is not in the script).

Caveats that go in front of cube (all affect what we may say):
- **No real counterfactual exists in our data.** The script shows the SOL comparison as the "what if" slide. If the
  Dec 11 re-bake adds a showcase wallet with a real sell-then-climb moment, add an 8 second insert after shot 8 and take
  its numbers from that wallet's new fixture only.
- **The +$303 gap is not yet safe to speak.** `screens.md` section 7 item 2 says the implemented SOL formula
  (`lib/report/stages/assemble.ts:165`) differs from D-018. The number may change when that is fixed. The script
  speaks "303 dollars" only if the number on screen after the Dec 11 re-bake still rounds to it; otherwise read the new one.
- **The percentile is a placeholder in both fixtures** (20 wallets, `placeholder: true`). It must never be shown or
  spoken. Shot 9 is conditional on the real sample artifact (Dec 8) being baked in.
- **Every death is "lived 0 days"** on both wallets. The slide must say "gone the same day you bought in", never
  "0 days" (`screens.md`).
- 28K has two TARD mints; the slide must tell them apart (last 4 characters of the mint).

## 3. Shot list

Times are cumulative. "Proves" names the judging criterion: **CG** CoinGecko API as core, **SOL** Solana
integration, **CON** consumer appeal (could someone new to crypto use it), **LT** long tail, **EXE** execution and
design. Voiceover is plain English, 25 words or fewer per shot, no "Spotify", no "first". Slide ids are from
`slides-copy.md`; `[Sn]` is the screens.md slide number.

| # | Time | On screen (route, slide, gesture) | Voiceover | Proves |
|---|---|---|---|---|
| 1 | 0:00-0:10 | Phone frame, `/w/28K7...RV8K`, `graveyard` [S4], already open. Hold, then a slow push-in on the TARD row. No tap. | "This wallet got out of TARD at 3.6 times its buy price. TARD stopped trading that same day." (18) | LT, CG (the death date is CoinGecko volume), CON |
| 2 | 0:10-0:19 | `/` landing. Promise line, empty paste field, then paste `28K7...RV8K` with Cmd+V and press "Show my year". | "This is Solana Wrapped. Paste any wallet address. No sign-up, nothing to install." (13) | CON, SOL (read-only paste mode) |
| 3 | 0:19-0:31 | Loading screen, five honest lines, active line ticking (cold run, sped up 4x, caption "sped up"). | "It reads the public transactions, then prices each token with CoinGecko's daily history. These counts are real, not a fake progress bar." (22) | CG, EXE |
| 4 | 0:31-0:39 | `intro` [S1] for 2 s, tap, `totals` [S2]: hero "your year happened in 6 days", tiles 35 trades, 12 tokens. | "Thirty-five trades, twelve tokens, and the whole year fit into six days." (12) | CON, EXE |
| 5 | 0:39-0:51 | `biggest-win` + `biggest-loss` merged [S3]: "+$313, 3.6x, Oct 6" large, "-$102 on PlagueNut" smaller, tombstone mark on both. | "Best trade: TARD, up 313 dollars in a single day. Toughest: PlagueNut, down 102. Both are priced on the day they happened." (22) | CG (price of that day, not today's), LT |
| 6 | 0:51-1:03 | `graveyard` [S4]: hero "5 of 12", rows with the dates Oct 6 and Oct 15, "gone the same day you bought in". Slow scroll of the rows. | "Five of those twelve tokens are dead. Each has a real last day, taken from CoinGecko's daily trading volume." (19) | LT, CG |
| 7 | 1:03-1:12 | Same slide: tap the info icon, drawer "How we computed this" opens, hold 4 s on the provenance text (source, rule, window), `Esc` closes. | "Tap the info icon. The source, the rule and the date range are written out." (15) | CG, EXE (provenance), CON |
| 8 | 1:12-1:24 | `counterfactual`+`sol-story` merged "What if" [S5]: "$303 ahead of SOL", the SOL/USD provenance line "SOL/USD daily prices from CoinGecko" visible. | "Against just holding SOL, this wallet came out 303 dollars ahead. SOL's price for the whole year is one CoinGecko call." (21) | CG, CON |
| 9 | 1:24-1:34 | **Conditional.** `percentile` [S6] with the real sample: hero, four bars, the sample line "N wallets sampled on {date}". Tap info, hold 3 s. | "To rank a wallet we sampled real active wallets. The slide shows how many, which day, and what we measured." (20) | CG (pool trades), LT, EXE |
| 10 | 1:34-1:44 | `closing-card` + `share-card` [S7]: tap "Share my card", card appears with short address and "Powered by CoinGecko API" + logo. Hold 2 s on the footer. | "Pick your best moment and share it as a card. It shows only a short address." (16) | CON, CG (attribution) |
| 11 | 1:44-1:51 | **Second pass, desktop 1920x1080.** `/s/<shareId>` share page: card large, button "See your year". | "Anyone who opens the link sees the card, and can try their own wallet." (14) | CON, EXE |
| 12 | 1:51-2:01 | Desktop Chrome, wallet profile: `/`, click "Connect a wallet", Wallet Standard popup (under 2 s, no balances), approve, chip shows the short address. Stop on the chip. | "Prefer to connect? Pick a wallet. We only read the address. We never ask you to sign or pay." (19) | SOL |
| 13 | 2:01-2:12 | Split screen. Left: three plain labels (wallet trades, token price history, SOL price for the year). Right: the repo's `README` "How CoinGecko API is used" heading, then a provenance line. Caption: "This report: 31 CoinGecko API calls." | "Every dollar and every death date comes from CoinGecko: daily prices for each token, and one year of SOL prices." (20) | CG |
| 14 | 2:12-2:22 | `docs/research/why-both.md` rendered on GitHub, section 5 heading "Feature requests, ranked", scroll 2 s. | "Helius only lists the transactions, because CoinGecko's wallet trades miss some meme-coin swaps. Our write-up is in the repo." (19) | CG (honest use of both), EXE |
| 15 | 2:22-2:30 | End card, dark: "Solana Wrapped", the live URL, the repo URL, "Powered by" + CoinGecko API logo. Hold; voice ends at 2:28. | "Try your own wallet at the link on screen. The code is in the repo." (15) | CON, EXE |

Runtime: 2:30 with shot 9, 2:20 without it (cut it whole, do not re-time the others). Spoken words: about 285 with
shot 9, 265 without, at about 2.2 words per second leaves air between lines. The slack to the 2:45 ceiling is 15
seconds; the slack to 3:00 is 30 seconds.

Cuts, in order, if the first assembly runs long: shot 11 (desktop share page, 7 s), shot 14 (shorten to 6 s), shot
4 (shorten to 5 s), shot 9 (drop). Never cut: the provenance drawer (shot 7), the attribution (shots 10 and 15),
the paste path (2), the connect path (12), the "why both" line (14).

### Number sheet (every number spoken or shown, with its source)

All values are from the two committed reports. "Slide" is where the number appears on screen. If the Dec 11 re-bake
changes any row, the voiceover and caption change with it; nothing is typed by hand.

| Number | Value | Source (file, path) | Slide / shot |
|---|---|---|---|
| Win multiple | 3.55x, shown "3.6x" | `28K7.json` `extras.win.multiple` | `biggest-win` [S3], also cold open (shots 1, 5) |
| Win token and date | TARD, bought and sold 2026-10-06 | `extras.win.token`, `boughtAt`, `soldAt` | [S3] (shot 5) |
| Win profit | $312.85, shown "$313" | `extras.win.profitUsd` | [S3] (shot 5) |
| Loss | PlagueNut, $102.10, shown "$102" | `extras.loss.lossUsd`, `loss.token` | [S3] (shot 5) |
| TARD death date | 2026-10-06, same day as the win | `sections[graveyard].tokens[0].deathDate` | `graveyard` [S4] (shots 1, 6) |
| Dead tokens | 5 (dates 2026-10-06 x3, 2026-10-15 x2) | `metrics graveyard.deadCount`, `sections[graveyard].tokens` | [S4] (shot 6) |
| Tokens touched | 12 | `extras.totals.tokenCount`, `coverage.tokensRequested` | [S1], [S2], [S4] (shots 4, 6) |
| Trades | 35 | `sections[totals].tradeCount`, `metrics totals.swaps` | `totals` [S2] (shot 4) |
| Active days | 6 | `extras.totals.activeDays` | [S2] (shot 4) |
| Ahead of SOL | $303.05, shown "$303" | `metrics pnl.vsSolUsd` (result $157.34 minus holding-SOL -$145.71, `extras.solStory`) | `sol-story` [S5] (shot 8); formula caveat in section 2 |
| CoinGecko calls | 31 (Helius 17) | `28K7.meta.json` `calls` | caption only, shot 13; re-read after re-bake; the live cold run on Dec 13 may differ, use that run's own count if the drawer shows it |
| Percentile | not used | `sections[percentile]` is `placeholder: true` | shot 9 shows no number in the voiceover; any number on screen must come from the real Dec 8 sample |

Not used on purpose: volume $2,085 (`extras.totals.volumeUsd`), fees $0.35 and 11 failed (`extras.fees`), busiest day
2026-12-01 with 11 swaps. They are true and add nothing a judge repeats.

### What each criterion gets, and where

| Criterion | Shots | The line a judge writes down |
|---|---|---|
| CoinGecko data as the core | 1, 3, 5, 6, 7, 8, 13, 14 (and the logo in 10 and 15) | Dead dates, day prices and SOL history are all CoinGecko, and the provenance says so |
| Solana integration | 2 (read-only paste), 12 (Wallet Standard connect, read-only) | Works with any address, connects without signing |
| Consumer appeal | 1, 2, 4, 5, 10, 11, 15 | A person new to crypto gets the story with no jargon |
| Long tail | 1, 5, 6, 9 | Tokens with no coin page, dead tokens, same-day deaths |
| Execution and design | 3, 7, 11, 14 | Honest loading, provenance drawer, shareable card, write-up in the repo |

### What the video deliberately does not say or show

- No "first Wrapped", no "Spotify", no named rival (copy rule in `wrapped-landscape.md` section 4).
- No cNFT mint. `docs/research/cnft-spike.md` says "Conditional GO" and could not prove a mint on real devnet (the
  devnet faucet is closed, a judge would need devnet SOL), and the go/no-go is Dec 10. If Dec 10 is a written GO and
  a real devnet mint is captured with Phantom in testnet mode, add a 5 second silent clip at the end of shot 10 with
  the caption "Optional devnet test mint". Otherwise the mint does not exist in this video, the README or the blurbs.
- No percentile number unless it comes from the real sample.
- No sell-then-climb claim (no real data).
- No "credits" anywhere (D-018: "N CoinGecko API calls").
- No profit or loss as a flex of the wallet owner, only the short address `28K7...RV8K`.

### Dependencies that block a shot (check on Dec 11, the freeze)

| Needs | Blocks | Fallback if missing |
|---|---|---|
| Graveyard cross-reference line (`screens.md` section 4 slide 4; not in code as of today: no match for "same day" or "got out of" in `components/` or `lib/`) | shot 1 line | Alternative opening in section 1 |
| 7-slide merged deck per `screens.md` | shots 4, 5, 8 | Record the 12-slide deck: shot 4 = `intro` + `totals`, shot 5 = `biggest-win` then `biggest-loss`, shot 8 = `sol-story`. Shots stay the same length. |
| Real percentile sample baked (sampler run Dec 5-7, artifact Dec 8) | shot 9 | Cut shot 9. README stills use `slide-best-trade.png` instead of `slide-percentile-method.png`. |
| Baked wallet bypass for a cold run | shot 3 | Baked wallets load instantly by design (D-011), so the loading screen needs a cold live run. Question for the live-smoke owner: can production force a live job on a baked address? If not, record shot 3 on a local `pnpm dev` with `28K7` removed from `DEMO_WALLETS` and the fixture lookup skipped, and keep the address bar out of frame. |
| Share page `/s/<id>` live on Vercel with Redis (Dec 9) | shot 11 | Cut shot 11. The card in shot 10 still carries the idea. |
| Wallet-connect chip not auto-navigating (`ux-flows.md` section 1.7 bug) | shot 12 | Show what the app does today: it lands on the connected wallet's report or empty state. Either is fine on camera. |

## 4. Recording setup

**Capture the phone shots (1-10) and the CoinGecko/why-both shots (13, 14) at 2x, then compose.**

1. Chrome profile `demo`: new profile, no extensions, no sync, bookmarks bar off (Cmd+Shift+B), no other tabs.
   Appearance Dark (app is dark-first). Dock and menu bar auto-hide.
2. DevTools device toolbar (Cmd+Shift+M), Dimensions: Responsive, 375 x 812, DPR 2 (retina), throttling "No throttling",
   zoom 100%. Close DevTools docked panel after setting (use the toolbar only: Cmd+Shift+C is not needed). The emulated
   touch circle is the only pointer you see on the page; it shows taps clearly and is rendered by the page, so it is kept.
3. Screen capture with ffmpeg, region of the viewport only, system cursor not captured.

   Find the screen device index once:

   ```
   ffmpeg -f avfoundation -list_devices true -i "" 2>&1 | grep -i "capture screen"
   ```

   Grant Screen Recording to the terminal in System Settings > Privacy and Security. Find the viewport rectangle in
   native pixels with a calibration screenshot (`screencapture -x /tmp/cal.png`, open it, read the x/y of the top-left
   of the 375 x 812 viewport and double-check width 750 and height 1624). Then, with `SCREEN` the index above, `X` and
   `Y` that rectangle:

   ```
   mkdir -p ~/demo-raw && ffmpeg -f avfoundation -framerate 60 -capture_cursor 0 -capture_mouse_clicks 0 \
     -pixel_format uyvy422 -i "${SCREEN}:none" \
     -vf "crop=750:1624:${X}:${Y}" \
     -c:v libx264 -preset veryfast -crf 14 -pix_fmt yuv420p -r 60 \
     ~/demo-raw/shot-01.mp4
   ```

   Stop with `q`. If ffmpeg reports `dropping frames`, retry with `-pixel_format nv12`; if it still drops, record 30
   fps for that shot and say so in the log. Check each file with `ffprobe -v error -show_entries stream=avg_frame_rate,width,height -of csv=p=0 file.mp4`
   (must read `60/1`, `750`, `1624`). Not verified on cube's machine yet: run the calibration and a 5 second test on Dec 12.
   QuickTime Player (File > New Screen Recording, selected portion, 60 fps is not selectable) is the emergency
   fallback and is capped at the display refresh; use it only if ffmpeg capture fails.
4. Second pass, desktop (shots 11, 12, 13, 14): Chrome window at exactly 1920 x 1080 CSS px (set display to "More Space"
   or use a 1920x1080 external display; otherwise capture the 1920 x 1080 region of a 2x display and downscale), zoom 100%,
   same ffmpeg command with `crop=1920:1080:${X}:${Y}` at native pixels, or `crop=3840:2160` if the display is 2x and then
   `scale=1920:1080:flags=lanczos` in the edit. Keep the address bar visible on this pass (it shows the production URL).
   Shot 12 uses a separate Chrome profile `demo-wallet` with one wallet extension and a throwaway wallet with no funds,
   never cube's wallet, so the main profile stays extension-free. Unlock it before recording; test the popup once.
5. Device frame. Final canvas 1920 x 1080. For shots 1-10, scale the 750 x 1624 capture to 462 x 1000
   (`scale=462:1000:flags=lanczos`, a downscale so it stays sharp) and overlay it, centred, on a 1920 x 1080 dark
   background (`#0B0B14`, the app ground) with a plain rounded-rectangle frame drawn in the editor, no brand logos,
   no real phone model. The empty side areas carry the burned captions (large, left or right of the phone). The
   plain alternative, for an optional vertical cut for X: scale to `886:1920`, pad to `1080:1920` with the same ground, no frame.
6. Voice, separate and aligned. After the picture is locked, record each shot's line as its own take (3 takes each, keep the
   best) to 48 kHz 24-bit WAV, mic 15 to 20 cm away, quiet room, 10 seconds of room tone at the start:

   ```
   ffmpeg -f avfoundation -i ":${MIC}" -ac 1 -ar 48000 -c:a pcm_s24le ~/demo-raw/vo-01.wav
   ```

   (`MIC` from the same `-list_devices` output, audio list.) Listen to the playback of each shot while reading it, so
   the words land on the picture. Align in the editor by dropping each WAV at its shot's start plus 0.3 s, then trim breaths.
   Loudness target -16 LUFS integrated, peak below -1 dBTP; check with
   `ffmpeg -i vo.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=summary -f null -`.
7. Captions burned in. Write `docs/media/demo/captions.srt` from the table (10 words or fewer per caption, same text as
   the voiceover where short, key phrases otherwise). Burn at export (command below). Captions are required: a judge
   may watch on mute.
8. Music: none by default. If cube wants a bed, use one track at -24 dB under the voice that is CC0 or whose licence
   needs no attribution, and save the track name, URL and licence text in `docs/media/demo/music-licence.txt`. A track that
   needs attribution (CC BY, for example Incompetech) is acceptable only if the credit goes in the video description and the
   README. Licences were not re-verified in this plan: read the page on the day.
9. Export, one command after the edit gives a 1920x1080 master `docs/media/demo/master.mov` (or ProRes/H.264 high bitrate):

   ```
   ffmpeg -i master.mov -vf "subtitles=captions.srt:force_style='FontName=Helvetica,FontSize=28,Outline=2,MarginV=60'" \
     -c:v libx264 -profile:v high -preset slow -crf 20 -maxrate 4M -bufsize 8M -pix_fmt yuv420p -r 60 \
     -c:a aac -b:a 160k -ar 48000 -movflags +faststart \
     docs/media/demo/solana-wrapped-demo.mp4
   ```

   Size math: 150 s at 4 Mbit/s video plus 160 kbit/s audio is about 78 MB, under the 100 MB limit with room.
   Gates: `ffprobe -v error -show_entries format=duration,size -of default=nw=1 solana-wrapped-demo.mp4` reads under 165 s
   (target 150) and under 100 MB; also read the duration in QuickTime. If the size is over, raise `crf` to 22 first, never
   drop below 1080p.
10. Where files live: `docs/media/demo/` holds the captions `.srt`, the voiceover text `voiceover.md`, the stills
    (section 6) and `music-licence.txt` if used. **The `.mp4` and raw captures are not committed**: the repo is public,
    `.gitignore` has no video rule today (checked), and the finish map says "large video files stay out of the repo".
    Someone who owns `.gitignore` adds `docs/media/demo/*.mp4`, `*.mov`, `*.wav` before the first file lands (this plan does
    not edit it). The hosted copy is a YouTube unlisted video, link in the README and the Earn form. Keep the local
    `.mp4` in `docs/media/demo/` (ignored) and a second copy outside the repo.
11. Frame secret check before upload: extract a frame every 2 seconds
    (`ffmpeg -i solana-wrapped-demo.mp4 -vf fps=0.5 /tmp/frames/f%03d.png`), look at all of them for `.env`, API keys,
    a terminal, a long wallet address that is not `28K7...RV8K`, notification banners. The finish map requires it.

## 5. Rehearsal checklist (Dec 12) and recording checklist (Dec 13)

### Dec 12, rehearsal (no recording of keepers; 90 minutes)

- [ ] Freeze from Dec 11 is in place: re-bake done, STATUS records it, `fixtures/report/28K7...json` is the re-baked one.
- [ ] Re-read the number sheet against the re-baked JSON, row by row. Edit this file where a value moved; recompute
      "Five of those twelve", "Thirty-five trades", "303 dollars" and the captions.
- [ ] Decide the conditional shots: 1 (cross-reference line exists?), 9 (real percentile baked?), 11 (share page live?),
      cNFT (Dec 10 decision recorded?). Write the final shot list into `docs/media/demo/voiceover.md`.
- [ ] Walk the whole list on `https://solana-wrapped-rosy.vercel.app` in the real `demo` profile with a stopwatch, every
      gesture, no recording. Total under 2:45.
- [ ] ffmpeg: calibration screenshot, the 5 second test capture, ffprobe shows `60/1`, 750 x 1624, no dropped-frame warnings.
- [ ] Mic test: record one line, run the loudnorm check, listen on headphones.
- [ ] Read the voiceover aloud twice, once for timing, once for stumbles. Words that tripped: mark and rewrite.
- [ ] Confirm the cold-run path for shot 3 (section 3 dependencies) and time one cold run of `28K7`.
- [ ] Check the connect shot in profile `demo-wallet`: popup shows, approve works, nothing sensitive in the popup.
- [ ] Confirm the host: YouTube unlisted works logged out; note what Superteam Earn accepts (field list from the Dec 3
      capture in `docs/research/earn-submission.md`, if it exists).

### Dec 13, recording day (about 4 hours, stop polishing at 4:30)

- [ ] `pwd` and branch of the repo, `git status` clean, production commit equals `main` HEAD (Vercel deployment READY).
- [ ] Do Not Disturb on, Slack, Mail and Messages quit, notifications off, battery above 80% and plugged in, Wi-Fi stable
      (wired if possible), screen saver and sleep off (`caffeinate -d` in a spare terminal).
- [ ] Chrome profile `demo` only (no extensions, no sync), `demo-wallet` closed until shot 12. Console empty at the start
      of every take. DevTools network tab closed. No `.env`, no dashboard, no keys on any visible window.
- [ ] **API budget check before touching anything.** Open the CoinGecko dashboard (not on screen) and note the remaining
      daily and monthly credits; one cold `28K7` run costs about 31 CoinGecko calls and about 17 Helius calls (bake
      numbers, `.meta.json`). Confirm the live breaker is not tripped and the reserve is intact (`JUDGING_WEEK_RESERVE`,
      finish map N7). Expect at most 3 cold runs today (about 100 calls); stop the day if the remaining budget drops below
      the judging-week reserve.
- [ ] **Cache order matters.** First, with the cache for `28K7` cleared (Redis keys for that address, or the local
      `data/cache/` entry), record shot 3 once, live and cold. Then run the cache warm for the demo wallet and open the
      baked report once so shots 1, 4 to 10 load instantly and nothing stalls. Never record the slide shots on a cold run.
- [ ] Record in this order: shot 3 (cold) first, then 1, 4-8 (and 9), 10, then the desktop pass 11, 2, 12, 13, 14, then the end card.
      Two takes of each, stop on the first clean one. Log the file name of the keeper for each shot.
- [ ] Voice takes after the picture, section 4 item 6. Room tone first.
- [ ] Edit, captions, export, ffprobe duration and size gates, frame secret check, then open the exported file once, top to bottom.
- [ ] Upload to YouTube as unlisted; test the link in a private window while logged out; paste the link in the README
      (`TODO(submit)`), the Earn form draft and this file's header.
- [ ] Take the five README stills (section 6) from the keeper footage with `ffmpeg -ss <t> -i master.mov -frames:v 1`.
- [ ] Production smoke on three wallets including cube's if cube agrees (finish map Dec 13); the video must not be
      the only proof the app works.
- [ ] Dec 14 buffer: re-record only the shot that failed. If the app changed after Dec 13, re-bake is not allowed
      (freeze); fix only blocking bugs and re-record only affected shots.

## 6. Fallbacks

| What stalls on camera | What to do |
|---|---|
| The live job stalls or the slow banner appears during shot 3 | Stop the take. Do not wait it out: switch to a second cold run on the other real wallet `FKey...c4ND` for the loading shot only, since the loading voiceover has no numbers. If both stall, use the earlier real cold run recorded on Dec 12 in rehearsal (keep that recording) and say nothing different. Never fake a loading screen; never edit in progress counts. |
| A baked slide stalls or a number disagrees with the fixture | Reload `/w/28K7...RV8K` (cached, instant by D-011). If a number differs from the number sheet, the fixture or the app drifted: fix the sheet from the app only if the app's number matches the re-baked JSON, otherwise stop and fix the code. |
| Wallet connect fails (no popup, "Could not connect", wallet on testnet) | Retry once with the extension restarted. If it still fails, record shot 12 on the phone-width pass instead: show the connect button state, the "No wallet found / Open in Phantom" text, and the paste field with the sentence "Or paste any address", and change the voiceover to "You can connect a wallet, or just paste an address. We only read the address." Do not claim a connect we did not show. If the chip auto-navigates to an empty report, keep it: the empty state is honest. |
| The share image is slow (OG route cold, Satori warm-up) | Hit the OG image URL once before the take (`/s/<id>/opengraph-image` or whatever the route is; open it in a tab), then record. If it still takes over 3 s, keep the take and speed up the wait 2x with a "sped up" caption; if the card never renders, use the downloaded PNG from the last good run and say "download" instead of "link" in the voiceover. |
| Share page `/s/<id>` is not live | Cut shot 11. Shot 10's voiceover stays. |
| Percentile still placeholder | Cut shot 9, no replacement. |
| Production is down or the Vercel deployment broke | Record from local `pnpm dev` with `?demo=1` baked reports (real data, README fallback), crop the address bar out, and say nothing different. Re-record only the end card against the production URL when it is back. |
| CoinGecko budget exhausted | Cold shot is the only live call; use the Dec 12 rehearsal recording. All other shots are baked and do not call a provider. |
| The cNFT mint is not a written GO | It is not in the video. Nothing to do. |

## 7. Submission text (matches the voiceover)

Rules: no "first Wrapped", no cNFT, no number that is not in the number sheet, no claim the video does not show. Paste the
percentile sentence only if shot 9 ships. Word counts are of the paragraph as written, verified with `wc -w`.

### 100-word blurb

```
Solana Wrapped is a year in review for any Solana wallet. Paste an address, or connect a wallet that we only read, and it shows your trades, your best and toughest moves, and a graveyard of tokens that died, each with the real day it stopped trading. It also shows whether you beat holding SOL. Every dollar is priced from CoinGecko's daily token history, and every slide has a tap-to-open note naming the source and the rule. Helius lists the transactions, because CoinGecko's wallet trades miss some meme-coin swaps. Our write-up on why we need both is in the repo.
```

### 300-word blurb

```
Solana Wrapped is a year in review for any Solana wallet. Paste an address, or connect a wallet that we only read, and you get a short story of your year instead of a table.

What makes it different is the long tail. Most wallets are full of small tokens that nobody tracks and that often die within days. We show which of your tokens stopped trading and the real last day each one traded, taken from CoinGecko's daily trading volume. In our demo wallet the best trade and a dead token are the same token, and it stopped trading the same day. We also show whether you beat simply holding SOL, and each profit or loss is priced on the day it happened, not at today's price.

CoinGecko is the core. Token price history from the on-chain endpoints prices every trade and finds every death date, including tokens that have no coin page. One call to the SOL price history covers the whole year. Every slide has an info icon that opens the source, the rule and the date range for the numbers on it, and every slide and card carries the CoinGecko attribution. A report for one wallet takes dozens of API calls, and repeat requests are cached by token and day.

On Solana, any address works in read-only mode, and the connect button uses the Wallet Standard to fill in the address. We never ask for a signature or a payment. Helius lists the wallet's transactions, because CoinGecko's wallet trades miss some meme-coin swaps. Our write-up in the repo says exactly where each provider fell short and what we would ask CoinGecko to add.

The README lets you run it end to end with your own keys, and the live app is at https://solana-wrapped-rosy.vercel.app.
```

Optional sentence for the 300-word blurb, only if shot 9 ships, to put after the SOL sentence: "We also rank a wallet against a sample of real active wallets, and the slide shows the sample size, the date and the method."

Word counts: run `wc -w` on each block in `docs/media/demo/` once pasted; the check is part of the Dec 12 list.

### README stills (the five filenames the video stills can double as)

The README currently names four (`slide-intro.png`, `slide-counterfactual.png`, `slide-graveyard.png`,
`slide-percentile-method.png`). Neither real wallet has a counterfactual, so `slide-counterfactual.png` would show an
empty or invented slide. Proposed five, in `docs/media/` (the README paths are `docs/media/<name>`; the video's own stills
are copied into `docs/media/demo/` too):

| File | Source shot | Shows |
|---|---|---|
| `docs/media/slide-intro.png` | shot 4 (intro) | "Your Solana year", teaser with the dead count |
| `docs/media/slide-graveyard.png` | shot 6 | "5 of 12", dates, the cross-reference line |
| `docs/media/slide-what-if.png` | shot 8 | the SOL comparison with its provenance line (replaces `slide-counterfactual.png` in the README) |
| `docs/media/slide-percentile-method.png` | shot 9 (conditional) | percentile with the method drawer open. If shot 9 is cut, use `docs/media/slide-best-trade.png` from shot 5 |
| `docs/media/share-card.png` | shot 10 | the share card with the attribution |

README alt texts and the filename change are the README owner's edit, not this plan's.

## 8. Open points for cube or the orchestrator

1. Adopt the 7-slide deck from `screens.md` (dependency table above) by Dec 11, or the video shows the 12-slide deck.
2. The +$303 SOL gap waits on the D-018 formula fix (`screens.md` section 7 item 2).
3. Confirm the demo wallet: `28K7...RV8K` is a stranger's public wallet from our probe, shown as a short address only.
   `screens.md` open question 1 asks whether to use cube's own wallet; this plan does not.
4. A way to run a cold live job on a baked wallet in production (shot 3), or accept the local-run fallback.
5. `.gitignore` rule for video and audio under `docs/media/demo/` before any file lands.
6. YouTube unlisted vs what Superteam Earn accepts (field list capture, finish map J step 1).
