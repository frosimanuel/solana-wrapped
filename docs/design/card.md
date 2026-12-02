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


## Share page

Route `/s/[shareId]` (`app/s/[shareId]/page.tsx`). What a friend sees after a post. Layout spec, written before the code.

One column, left aligned, nothing centered, capped at 640px at 1280 (gutter 24px at 375, 48px from 768). Paper ground, ink type,
no accent on the page (the card image carries its own accent block). From the top, 48px between blocks:
1. Nav: one line, label style, "Solana Wrapped" as a link home, hairline under it. No logo mark.
2. Headline, 40px/800: "{handle}'s Solana year, wrapped". One body line under it saying what this is: "A year of one Solana
   wallet's trading: what it sold, what it missed, what died."
3. The card image at full column width, no frame, no radius, no shadow, with its alt text from the card model.
4. The one primary action: ink block "Make yours" (48px high, label style, no icon), linking to `/`. It is the only button.
5. Retention, meta grey: `retentionCopy()` (90 days for the link, 7 for the full report), plain statement of what is stored.
6. Footer folio, 24px from the bottom: the CoinGecko attribution component (single constant, D-015), logo on its ink plate, unmodified.
Unknown or expired id: same column. Headline "That card is gone.", one line "The link may be mistyped, or older than 90 days.
Share links last 90 days.", the same "Make yours" block, the same folio. No card image, no report link.
Dropped from the previous version: the section labels and rules per block (a default stack of titled sections), the secondary
"Open the full report" word (the report lives 7 days; it would dead-end), the second "See your year" call to action.

### Share page loop
Screens: `docs/media/screens/share-375.png`, `share-1280.png`, `share-gone-375.png` (CDP at 375x812 and 1280x800, device scale 2). Provenance: the payload comes from `buildSharePayload` (`lib/api/share-card.ts`) fed `fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json` through `reportSchema`, written to the local file cache. The first three screenshot rounds used a hand-written payload (88 swaps, 4 dead tokens); that was wrong and is replaced. Real values: 14 swaps, 3 dead tokens (Art, UBERCAT, AI), matching the graveyard slide's "3 of 6" (3 dead of 6 tokens touched).

Round 1 (five default-shadcn traits in the first screenshot):
1. Full-width stretched block button, the default mobile hero CTA. Fix: `w-fit`, an ink block sized by its label.
2. Headline orphaning "wrapped" on its own line (default heading wrap). Fix tried: `text-balance`; it produced a worse orphan ("Solana"), so removed in round 2.
3. Title plus muted description header pair (default card header). Fix: lead line is body ink, not grey, directly under the headline.
4. One uniform 48px gap between every block (default flex stack). Fix: button and retention note grouped at 24px, so the action and its fine print read as one unit.
5. Long grey muted paragraph with no measure. Fix: `max-w-[56ch]`.

Round 2:
1. `text-balance` orphan. Fix: removed, natural wrap ("wrapped" alone on mobile is accepted, it is the headline's last word).
2. Full-width button at 375 still. Fix: `w-fit` at every width.
3. Expired state repeated "90 days" twice and showed the retention note for a card we do not hold (false claim). Fix: one sentence, retention note hidden when the card is gone.
4. Card image tiny on mobile: inherent to a 1200x630 image at 327px wide, not a default-shadcn trait; kept full column width, no frame.
5. Section labels and rules per block from the previous version: already removed.

Round 3: list is empty. Class audit of the page: no rounded-*, shadow-*, gradient, blur, icon, badge or second button; one `Button`, one typeface, accent only inside the card image.

Round 4 (after the spec additions: own-address sentence, "See a demo", real payload):
1. Two secondary actions would read as a two-button hero. Fix: "See a demo" is a bare label-style word with a 1px ink underline (`Button variant="link"`); "Make yours" is the only block.
2. A default muted helper under the CTA. Fix: the own-address sentence sits above the block in body ink, under the card, not grey under the button.
3. Default "empty state" apology copy on the gone page. Fix: one plain sentence, "Share links last 90 days, then they are deleted", and the same action and demo link.
4. Hand-written numbers in the screenshot. Fix: payload built by the real builder from the baked FKey report (14 swaps, 3 dead tokens).
5. Retention note shown on the gone state (default shared footer). Fix: shown only when a card exists; a test pins its absence.
Round 5: list empty.
