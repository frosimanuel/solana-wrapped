# Pre-recording checklist

Status: draft v1, 2026-12-01. Run top to bottom on the morning of Dec 12 or 13 2026. Tick every line.

## Features deployed on the live URL (each blocks a shot)
- [ ] Paste-address landing, "Show my year", honest loading lines (shots 2, 3) [job-pipeline]
- [ ] Slides 2, 6, 7, 8, 11, 12 render with real data (shots 4 to 8) [slides-ui, pricing-engine, graveyard-metrics]
- [ ] Provenance drawer "How we computed this" on every number, desktop Sheet (shot 7) [slides-ui]
- [ ] Percentile artifact committed: 1,000-wallet sample, method, collection date (shot 7) [percentile-sample, AWS run]
- [ ] Share card plus share page working, footer "Powered by" + CoinGecko API logo on the image (shot 8) [share-card]
- [ ] Wallet connect, read-only, works with the test wallet on mobile frame (shot 9) [wallet-connect]
- [ ] Helius stage live, so wallet A returns its full trade list (shot 10 claim) [helius-stage]
- [ ] `?demo=1` loads baked reports and works with no keys [fixtures]
- [ ] cNFT mint: skip the shot unless shipped and tested on devnet [cnft-mint] (optional)
- [ ] Live URL and repo URL are final, README has "How CoinGecko API is used" and "How Solana is used"

## Demo wallets (placeholders until cube gives better addresses)
- Wallet A (juicy: counterfactual plus graveyard): FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND
- Wallet B (quiet): 28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K
- [ ] Both flagged as probe wallets. The probe found both only as retail pump.fun wallets, not as "juicy" or "quiet": run each through the live app and swap A and B if the real report says otherwise. UNVERIFIED which is which.
- [ ] Check wallet A report shows at least one counterfactual with "left on the table" over $500 and 3+ graveyard tombstones. If not, pick another public wallet.
- [ ] Wallet B shows at least one empty state without errors.
- [ ] cube's own wallet is not shown unless cube agrees.

## What to verify on screen, every shot
- [ ] "Powered by" + CoinGecko API logo visible on every slide and on the share card.
- [ ] Browser console is empty (no red errors, no failed requests) before and after each take.
- [ ] No secrets visible: no `.env`, no API keys in the URL bar, DevTools network tab closed, no key in terminal behind the window.
- [ ] No private addresses: only the two demo wallets, shown short (`Ab3d...x9Qz`) wherever the app shortens them. Do not paste or show any other wallet, no real names, no exchange or friend wallets.
- [ ] Every number has its provenance drawer one tap away. Open it once per slide and read the two sentences.
- [ ] Numbers match the baked JSON and the live report (spot check three).
- [ ] No copy says "first Wrapped". Voiceover also avoids it.
- [ ] The percentile slide shows sample size and date, and the profit bar notes "trades visible to CoinGecko".
- [ ] Mobile frame at 375 wide: nothing is clipped, footer above the safe area.
- [ ] Browser chrome clean: no bookmarks bar, no extensions icons, no other tabs, Do Not Disturb on.

## Before export
- [ ] Final video under 2:55 in QuickTime.
- [ ] Captions proofread. Music licence saved.
- [ ] Link opens in a private window without login.
