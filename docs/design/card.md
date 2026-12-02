# Share card

OG image (`lib/card/render.tsx`, Satori). Inverted spread from `docs/design/style.md`: ink ground, paper type, rules `#3A3834`,
accent `#FF4F00` on exactly one element (the block above the figure). Every value comes from `lib/design/tokens.ts`.

## Decisions
- Font: Bricolage Grotesque only. Two weights loaded (ExtraBold 800, SemiBold 600, ~235 KB) to stay under `CARD_FONT_BYTES_CAP` (300 KB). Geist files deleted after `grep -rn Geist lib app components scripts tests` came back empty.
- Tabular figures: not achievable. Satori ignores `font-feature-settings`, and the Bricolage TTF has `tnum` in GSUB but default advances are proportional. Figures on the card are proportional.
- Lockup deviation: style.md says to put the CoinGecko lockup on a paper plate on inverted grounds. The official lockup has a white wordmark, so on paper it vanished (round 1 render). It sits directly on the ink ground instead, never recolored. A test pins "no filter, no style on the img".
- Moment picker order (`lib/card/model.ts`): missed counterfactual ratio >= 2, dodged, biggest win >= 2x, graveyard >= 3 dead, SOL comparison, percentile only when the sample is real (`percentileMethod !== "placeholder"`) and top 50%. Never a placeholder, never a loss figure. `hideAmounts` swaps dollars for ratios and percentages.
- Fixture outcomes: 28K7...RV8K leads "$339 saved by selling TARD on October 6, before it stopped trading"; FKey...C4ND leads "$78 saved by selling UBERCAT on October 3 ...".
- Retention copy (share page, `lib/card/retention.ts`, from `SHARE_TTL_SECONDS` 90 d and `REPORT_TTL_SECONDS` 7 d): link works for 90 days, full report kept 7 days.

## Exit-gate rounds (card)
Items checked: gradient, rounded card, shadow, centered title, Geist, badge pill.
- Round 1: lockup on paper plate unreadable; duplicate token names in footer ("TARD, PLAGUENUT, TARD"); sentence wrapped leaving an orphan word on FKey. Fixed: lockup on ink, tokens de-duplicated, sentence max width 1072.
- Round 2: list empty. The only pill is the "API" badge inside the official CoinGecko logo, which may not be altered.

## Remaining
- Share page screenshots (`docs/media/screens/share-375.png`, `share-1280.png`) not taken.
- Share page exit-gate loop not run.
