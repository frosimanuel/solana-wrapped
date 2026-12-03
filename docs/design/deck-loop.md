# Deck loop

Lane `deck-slides`. cube's method: write the layout spec in words, build, screenshot, list five things in the
screenshot a default shadcn page also has, fix each, repeat until the list is empty. Screenshots are the real baked
wallet at `/w/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND` (fixtures, no API calls), headless Chrome over CDP at
375x812 DPR 2 and 1280x800, saved as `docs/media/screens/deck-slide-<n>-<name>-<width>.png`.

## Layout spec (written before the build)

Shell, every slide
- Mobile: full-bleed paper, 24px gutter. Top: a progress strip of seven hairline segments (2px, ink up to the current
  one, rule after), no rounding. Then the slide, then a folio row pinned to the bottom (never overlaps content):
  hairline on top, "Powered by" plus the CoinGecko lockup, bare, on the left (the kit's light file on paper, its dark-background file
  on ink; no plate, no recolour; v1 of this doc used the white file on an ink plate), the word "Method" (opens the drawer) on the right. No icon buttons.
- Desktop: no phone frame, no shadow, no radius. One left-anchored column (max 520px) with a wide left margin, as in
  reference A. Previous and next are two words at the end of the progress row, label style.
- Header of a slide: the title is a small label (12px, uppercase, tracked, 600) with a hairline that draws in under it,
  the subline is meta (13px ink-2). The label is still the `h2`.
- Hero: the largest thing on the slide, 800 weight, tracking -0.03em, line-height 0.9, tabular figures. Sign glyph
  small and beside the number, not as big as it. Sentences too long for one line wrap at headline size, never crop.
- Secondary data is a specification table: label left (label style), value right (tabular), hairline rules only, rows 12px.
- Punchline: one sentence at 24px 800, after the hero has finished counting. Provenance line (meta) sits at the foot
  of the content, above the folio.
- One accent block per slide at most, radius 0, ink text on it, never animated. Inverted slides (graveyard, card): ink
  background, paper type, meta text in paper (ink-2 on ink fails contrast).
- Motion: settle for blocks, count for the hero number when it is 3 or more, draw for rules and bars, stamp only for
  the "You" marker on the percentile bar. Nothing on losses or graves stamps. Reduced motion lands every element in
  its final state (CSS plus the hook).

Per slide
1. Intro: label, then the teaser as headline type with the dead-token clause on the accent highlighter, period and
   short address as a two-row table, provenance at the foot.
2. Totals: hero trade count counting up, "on N days" sentence, then a four-row table (active days, tokens, volume, top
   token as plain type), busiest day line, notices.
3. Trades: win on top at full size with the accent block behind the amount, loss below, smaller, no accent; each half is
   a labelled section with a hairline, token as plain type, detail line.
4. Graveyard (inverted): "3 of 6" on the accent block, one line saying what it means, the cross-reference lines, then
   tombstone rows as table rows (token left, death date right), 90ms stagger, nothing bounces.
5. What if: lead sentence at headline size, missed/dodged items as table rows with the amount right-aligned, the SOL
   comparison as a hero difference (wrapping, never cropped) over a three-row table, SOL provenance line visible.
6. Percentile: "Top N%" or the wrapped "More than N of every 100", bars as flat fills on a hairline track (the bar the hero
   is about in accent, the rest ink), fill draws in, "You" marker stamps after, the sample line at once.
7. Card (inverted): the moment sentence on the accent block, facts as a table, result figure, the share actions as
   ink/paper words.

## Rounds

Round 1 (screenshots taken against a stale dev-server stylesheet: touching `app/globals.css` made Turbopack rebuild it;
the "ink-2 on ink" and blank card result were that, not the code).

Things a default shadcn page also has, found in the round-1 and round-2 screenshots, and what changed:
1. Next dev badge over the folio: dev overlay only, hidden in the screenshot driver, not a product change.
2. Meta text dim on the inverted slides (ink-2 on ink): `--muted-foreground` is paper under `.dark`, and `text-text-2` maps to it.
3. Pill and chip tokens: `TokenChip` is plain 800-weight type with a square logo or solid monogram; "Dead" is a label word.
4. Boxed stat tiles: replaced by spec-table rows (label left, value right, hairlines only).
5. Rounded cards, gradient glow, icon nav and a framed phone on desktop: removed; left-anchored 520px column, "Previous"/"Next" words.

Round 2 (per slide, what a default page would still show, then fixed)
- Intro: mark overshoot at 44px; now 40px with clone decoration. List empty after fix.
- Totals: rows repeated their unit ("ACTIVE DAYS / 3 active days"); rows now show the bare figure. Source line clipped at the foot; row padding tightened. List empty.
- Trades: doubled sign (triangle plus minus); sign dropped when the glyph carries it. Lead sentence repeated the hero and the punchline; made screen-reader-only. List empty.
- Graveyard: nothing left; accent hero, hairline rows, paper meta text.
- What if: nothing left; sentence hero wraps, three-row table, SOL provenance line visible.
- Percentile: "You" label floated with no anchor; now ends in a 2px tick at the fill edge. Folio hairline was wider than the content column; aligned.
- Card: result figure was invisible on stale CSS; renders paper on ink. List empty.

Copy wishes for `lib/slides/copy.ts` and the view model (not mine): Totals values as bare figures with the unit in the
label; Trades `hero` sentence duplicates the punchline.

## Inverted slides own the viewport (lane deck-shell-fix)

At 768px and up the graveyard and card slides read as a 520px ink strip on a paper page. The `dark` scope now sits on the
`StoryShell` root (`data-testid="shell-root"`), so the whole viewport turns ink and the column stays left-anchored.
The swap is instant, no animation (motion.md: transform and opacity only). 375 shots are unchanged. New shots:
`deck-slide-{4-graveyard,7-card}-{375,1280}.png`.
