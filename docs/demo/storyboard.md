# Storyboard

Status: draft v1, 2026-12-01. One block per shot. Maps to `video-script.md` row by row.

Frame types:
- D = desktop browser, 1920x1080, Chrome, 125% zoom, dark mode.
- M = mobile, a 375-wide frame from the Chrome DevTools device toolbar (375x812), centered on a dark 1920x1080 backdrop (`#0B0B14`).

Wallet A = juicy wallet (FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND, placeholder). Wallet B = quiet wallet
(28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K, placeholder). "Baked" = a report from `pnpm demo:bake`, opened with `?demo=1`.
Slides are 9:16 cards, centered on desktop. Cursor is large and slow. Hover 0.3 s before every click.
App colors seen on screen: ground `#0B0B14`, gain blue `#38BDF8`, loss orange `#FB923C`, grave ash `#B4A99A`.

## Shot 1 (8 s, frame D)
- Frame: Slide 6 (counterfactual) full height, punchline fills the card.
- Camera or cursor: Static. 5 percent slow zoom into the punchline text. No cursor.
- Transition out: Hard cut.
- Asset: Wallet A, baked, `?demo=1`, slide 6.

## Shot 2 (6 s, frame D)
- Frame: Landing page: title, promise line, empty paste field, "Show my year".
- Camera or cursor: Cursor enters from the right and rests on the field.
- Transition out: Cut.
- Asset: Live site root, no query.

## Shot 3 (12 s, frame D)
- Frame: Same page. Address pasted, button clicked, loading screen with the five honest lines.
- Camera or cursor: Paste, click, park the cursor right. Lines tick on their own. Speed up 4x in the edit if the wait passes 8 s.
- Transition out: Cross-dissolve 0.3 s.
- Asset: Wallet A, live run (preferred) or an earlier real recording.

## Shot 4 (10 s, frame D)
- Frame: Slide 2 (totals). Footer "Powered by" + CoinGecko API logo stays in frame.
- Camera or cursor: Cursor off the card. One tap on the right edge at the end.
- Transition out: The app's own slide advance.
- Asset: Wallet A, slide 2.

## Shot 5 (20 s, frame D)
- Frame: Slide 6 (counterfactual), then the second card "your trades vs holding SOL".
- Camera or cursor: Reach slide 6 by keyboard, cut the flicker in the edit. Cursor circles "left on the table" once. Move to the SOL card at about 0:50.
- Transition out: Cut.
- Asset: Wallet A, slide 6.

## Shot 6 (14 s, frame D)
- Frame: Slide 7 (graveyard): count and up to five tombstones.
- Camera or cursor: Slow push-in on the first tombstone (first traded, last active, lived N days).
- Transition out: Cut.
- Asset: Wallet A, slide 7.

## Shot 7 (18 s, frame D)
- Frame: Slide 8 (percentile), then the drawer "How we computed this" open as a right-hand Sheet.
- Camera or cursor: Cursor to the info icon at 1:16 and click. Rest under the sample size and the date.
- Transition out: Cut.
- Asset: Wallet A, slide 8.

## Shot 8 (9 s, frame D)
- Frame: Slide 11 (closing card) to slide 12 (share card).
- Camera or cursor: Click "Share my card". Hold 2 s on the share card footer.
- Transition out: Cut.
- Asset: Wallet A, slides 11 and 12.

## Shot 9 (7 s, frame M)
- Frame: 375-wide frame on the dark backdrop `#0B0B14`. Landing, "Connect wallet", wallet popup, address filled.
- Camera or cursor: Tap ripple instead of a cursor. No balance or seed phrase visible. Popup under 2 s.
- Transition out: Cut.
- Asset: Test wallet in Phantom or Backpack with no real funds, live site.

## Shot 10 (24 s, frame D)
- Frame: Split screen. Left: three label cards (wallet trades, token price history, SOL price for the year), built in the edit. Right: the live provenance drawer on one number.
- Camera or cursor: Labels appear one by one with the voice. Cursor stays on the right half.
- Transition out: Cross-dissolve.
- Asset: Edit graphics (ground `#0B0B14`, text `#F4F4FA`). Drawer from wallet A slide 8.

## Shot 11 (10 s, frame D)
- Frame: README heading "How Solana is used", then back to the paste field.
- Camera or cursor: Scroll the README once, then cut back to the app.
- Transition out: Cut.
- Asset: README on the deployed branch.

## Shot 12 (12 s, frame D)
- Frame: End card: "Solana Wrapped", live URL, repo URL, "Powered by" + CoinGecko API logo.
- Camera or cursor: Static. Text fades in. Hold 4 s with the music tail, no voice.
- Transition out: Fade to black 0.5 s.
- Asset: Edit graphic. URL and repo are TBD until deploy.

## Notes
- Durations sum to 150 s (2:30): 8+6+12+10+20+14+18+9+7+24+10+12.
- Optional insert, 5 s after shot 7: wallet B, one empty-state line ("No dead tokens. Everything you touched is still trading."). Cut it first if the video runs long.
- Every slide shot must show the footer "Powered by" + CoinGecko API logo. Check it on each take.
- Record shots 3 to 8 as one continuous run, then cut. One session keeps state consistent.
- Share-card link preview: use a real X preview screenshot or skip it. No mock-up.
