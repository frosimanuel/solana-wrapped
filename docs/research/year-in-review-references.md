# Year-in-review references (lane R3, 2026-12-04)

Purpose: learn how strong year-in-review products tell a year, then pick devices to adapt to a Solana wallet year. Learn, not copy.

Provenance: git-wrapped.com was opened live in headless Chrome at 390x844 on 2026-12-04. Everything about the music recap, Strava, Duolingo and the onchain wrappers comes from web search and page fetches, not from using the products (they need an account or an app). Items marked (unverified) are single-source or inferred. Screenshots live only in the scratchpad: `S=/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/refs`. Nothing here is a copy of anyone's copy or art.

## 1. git-wrapped.com

"The sample profile" below is the public profile cube linked. No personal data about its owner is recorded beyond what describes the design.

### Entry points
- Landing (`$S/gw-landing.png`): one input ("type a username"), a big counter of people already wrapped (about 280k), a live "N unwrapping right now" bar, a live feed of the latest 20 profiles, featured famous profiles, a "head to head" compare box (two usernames), and a link to last year's edition. No login. Social proof and curiosity do the acquisition.
- Profile page `/profiles/<user>?theme=N` (`$S/gw-profile-t3.png`, scrolls at `$S/gw-profile-y*.png`): a summary hub, not the story. Hero (avatar, "Top 0.5% of developers, God Mode, mostly <language>"), four stat tiles, a "Watch the story" button, then "Download the cards" (3 sizes: story 9:16, square 1:1, wide 4:3; 4 card styles; 5 colours), then an embed block (README markdown, HTML, image URL, 1200x630 live image) and a repeat sign-up box.
- Story lives at `/?u=<user>` (not on the profile URL).

### `?theme=` parameter
Tested `theme=0,1,2,3,4` (`$S/gw-themes.png`). The hero hub page looked identical in all five (only the live numbers moved). The embed snippet uses `theme=0` in its image URL, so the parameter most likely picks the card colour/style for the exported or embedded image, not the page. The card section offers four styles (Bento, Poster, Headline, OG) in five colours each. I could not prove the mapping of 0..4 to colours (unverified). Lesson: theme is a share-asset knob, the on-screen story is a fixed system.

### Story screen sequence (`$S/gw-s03.png` .. `gw-s14.png`, montages `gw-story-a.png`, `gw-story-b.png`)
1. Loading ("Fetching 2026 · 92%"): jokey rotating status lines ("counting your commits", "next up: ..."). Turns waiting into voice.
2. Title: giant "2026" on lime, a contribution-grid motif, "Your year in code is ready. TAP".
3. Greeting: green field, avatar, "Hey, <name>. You pushed a lot of code this year. Let's rewind it."
4. Longest streak (blue): kicker label, one line ("And you've been on fire."), a counting-up number of days, date range of the streak.
5. Total commits (pink): giant tiled "git commit" word texture in the background, counting-up number, "That's a lot of code shipped."
6. Most productive month (orange): kicker, one line, big month name, commit count, a J-F-M...D strip with the month highlighted.
7. Peak day (lilac): kicker, weekday list in outline type with the winner filled, sentence with the count.
8. Total stars (black): "But you didn't just reach. You collected." Counting number, sparkle shapes. A connective "But" ties it to the previous screen.
9. Top languages (cream): "But a few resonated deeply." Ranked 1-5 with percentages filling in.
10. Sponsored screen (ad, 8 s, with BACK). An ad inside the story is a trust cost; noted, not recommended.
11. Final card carousel (dark): "My 2026" card in Bento, swipe for Poster, Headline, OG styles, colour dots, buttons Share / Save image, then Replay, Beat them? (compare), Make yours (viral loop).

Observed: 9 story screens plus loader and card, auto-advancing progress bars on top (about 4 s each) with tap to advance; a "music off" toggle; each screen is one solid saturated colour with one chunky shape; every screen is kicker + one human sentence + one big number. A closing "God Mode" power-level label and "Top 0.5%" rank are the personas/ranks.

### Devices used
- Rank vs everyone: a single universal percentile ("Top 0.5% of developers") on the hub, card and OG image. Method not shown (unverified how computed).
- Persona/title: "Power level: God Mode" label.
- Peaks: best month, best day-of-week, streak with dates.
- Narrative glue: each screen answers or contradicts the last ("And you've been on fire", "But you didn't just reach").
- Outside context: effectively none. Data is the user's only. Compare mode (two usernames) is its only external frame.
- Data wobble: the same profile showed different totals and different top language across loads (Go vs JavaScript; 29.3k vs 32k commits; streak 199 vs 257 days). Cause unknown (live vs cache). A recap that changes between loads looks untrustworthy; we should freeze a baked report.

### Visual language
Neo-brutalist: heavy black outlines with hard offset shadows, very saturated flat fields (lime, green, blue, pink, orange, lilac, black, cream), huge extended grotesque numerals, mono micro-labels in caps, rounded squares as decoration. Colour changes per screen = rhythm.

### Share/export mechanics
Three aspect ratios (1080x1920, square, 4:3), 4 styles x 5 colours, "Download Story PNG", native Share button, live wide image URL (1200x630) with README/HTML embed snippets, a "Beat them?" head-to-head link, and "Make yours" loop. Card watermark "git-wrapped.com" plus sponsor credit.

## 2. Other products

### A music streaming service's 2025 year in review (sources: the service's newsroom 2025-12-03 and press coverage; not used directly)
Format: swipe story plus extras. Devices:
- Listening Age: age inferred from release years of your most-played tracks versus peers. Went viral (reported 116k mentions in week one by a social-listening vendor, which is third party).
- Clubs: six listening-style groups, a persona that places you in a community.
- Fan Leaderboard: your rank among an artist's listeners worldwide by minutes.
- Top Artist Sprint: how your top five shifted month by month (a race over time).
- Top Song Quiz: guess your song of the year before the reveal.
- Listening Archive (AI): up to five snapshots of memorable listening days.
- Wrapped Party: live multiplayer comparison with friends (up to nine, one source).
- Outside context: global top artist/album list (Bad Bunny top artist), "data stories" about the world's year. Your year sits next to the world's.
- Share cards sent in-app or to social.
Worth adapting to Solana (3): (a) one derived age/identity number with a peer comparison (a "wallet age" or "market age": which cohort of the market your buys came from); (b) a top-5-over-months race; (c) a "guess before reveal" beat.

### Strava Year in Sport 2025 (support page 404 on fetch; relies on press)
- Personal recap is in-app only, needs a subscription and at least three activities (support page via search snippet). Shows distance, days active, elevation, time, each with % change vs last year (Cycling Weekly).
- Separate global Trend Report with outside context: billions of activities, a 30k-person survey, "most early birds" city, most popular shoe, kudos totals. Different artifact from the personal recap.
- Not found: slide-by-slide personal sequence, any personal percentile or persona.
Worth adapting (3): (a) every headline stat carries a delta vs previous period (here: vs the market, or vs holding SOL); (b) a companion "state of the world" page that makes the personal story feel anchored; (c) a minimum-activity gate with a graceful "not enough data" state (our empty-wallet path).

### Duolingo Year in Review 2025 (Android Authority returned 403; one snippet source, treat as thin)
- Lessons, XP, minutes, streak, comparison to other learners ("top 0.1% of Spanish learners" in one reviewer's case), final shareable card, and a gem reward for sharing (via search snippet, unverified).
Worth adapting (3): (a) percentile scoped to a meaningful cohort, not "everyone"; (b) a share reward/identity token (for us: a cNFT or a badge); (c) one final card that is the single thing to post.

### Onchain wallet wrappers (crypto; all EVM or hackathon-grade)
- WrappedOnChain (Karma HQ listing): carousel over a connected wallet, gas fees, volume, peak activity times, an "Onchain Persona" (examples "Diamond Hand", "Gas Guzzler"), share to X and Farcaster, optional paid mint (about 2-3 USD) of the persona as a soulbound or commemorative token. Page claims a Covalent data source.
- Bankless 2025 Onchain Wrapped: activity summary, top chains, personal token ratings, a proprietary score; EVM only. The page gives no detail on screens or sharing.
- Ethereum Wrapped (Devfolio, Jan 2026) and ETHGlobal 2023 On-chain Wrapped: activity, gas spent, builder/trader/explorer type, "see the data backing it" (hackathon pages, thin).
- No Solana wallet-level wrapper surfaced in search (an empty search is not proof of absence).
- Market context: none found in these wallet products. Market recaps exist only as editorial pieces (Solana 2025 annual review: app revenue, active wallets, DEX volume; Coinbase 2025 company review: volume, listings, milestones; Binance 2025 report). The wallet wrapper and the market year live in separate products. That gap is our opening: personal trades placed on the market's own timeline.
Worth adapting (3): (a) persona with named archetype as the share object; (b) peak-activity-time chart; (c) show the data behind each claim (receipts), contrasted with the black-box score.

## 3. Ranked list of 10 devices for a Solana wallet year

Data refs: Report = our wallet report (Helius-built trade list, per D-006/D-009); CG = CoinGecko API (OHLCV, `market_chart/range`, `categories`, trending, onchain pools, `launchpad_details`).

1. Counterfactual beat ("you sold X four days before a Nx") with a before-you-see-it reveal. Source: git-wrapped (screen contradiction glue) + music-recap quiz. Needs: Report trades with timestamps and sizes; CG token OHLCV daily for price after sale; SOL/USD for fiat value.
2. Real percentile in a stated cohort ("top N% of the sampled wallets by realized PnL / by trade count"), with the sample and method one tap away. Source: git-wrapped rank, Duolingo cohort. Needs: Report per-wallet metric; the sampled-wallet distribution (project sample job); CG for pricing the metric.
3. Named archetype / persona as the final card. Source: WrappedOnChain persona, music-recap clubs, git-wrapped "God Mode". Needs: Report features (hold time, trade count, win rate, % memecoins, hour of day), deterministic rules; CG category per token for the memecoin share.
4. The market's year as a thin timeline under the wallet's year (key events, SOL price, narratives), with your trades as dots on it. Fills the gap in every product above. Needs: CG `coins/solana/market_chart/range`, trending/categories history (research lane R2 to confirm what is available), Report trade dates.
5. Delta vs a baseline on every headline: vs the market, vs just holding SOL, vs last quarter. Source: Strava % vs last year. Needs: Report PnL series; CG SOL daily price; optional CG OHLCV for benchmark tokens.
6. Token graveyard with real death dates and what you held. Source: git-wrapped "pure brilliance"-style superlatives, applied to losses. Needs: Report holdings; CG OHLCV last candle with volume (death date rule from CLAUDE.md), `include_inactive_source=true`.
7. Best and worst superlatives with one-line copy, each on its own colour field (best trade, worst trade, longest hold, fastest flip, biggest day). Source: git-wrapped streak/peak-day screens, the music recap top five. Needs: Report realized PnL per round-trip; CG OHLCV for USD valuation.
8. Month-by-month top-5 race (what you held or traded most, per month). Source: music-recap top-artist sprint. Needs: Report per-month activity by token; CG token names, logos (`coins` or onchain token metadata).
9. Activity rhythm: busiest month, weekday and hour, longest streak of active days. Source: git-wrapped month strip, weekday list; WrappedOnChain peak times. Needs: Report timestamps only (no CG needed, cheapest device).
10. Multi-format share kit plus compare: story, square and wide exports, a live OG image, "beat my year" head-to-head link, and a final single card. Source: git-wrapped card section and compare, Duolingo reward. Needs: Report summary fields only for the card; compare needs a second Report and the same sample for percentile.

Ranking logic: devices 1-4 are what only we can do (long tail plus market context) and cannot be matched by a generic wrapper; 5-8 give the deck rhythm and honesty; 9-10 are cheap and reliable. Keep 9 and 10 regardless as the floor.

## 4. Craft notes worth copying as principles
- One idea per screen: kicker label, one sentence, one big number.
- Count-up numbers and short connective lines ("But...") make a list feel like a story.
- Colour field per screen makes rhythm; avoid a long run of the same field.
- Freeze the numbers: git-wrapped's totals changed between loads in our test; ours must be reproducible and cite window and method.
- No ads inside the story. git-wrapped's sponsored screen breaks the spell.
- The loading screen is a place for voice.

## 5. Not verified / limits
- the music recap, Strava and Duolingo personal flows were not opened; Strava and Duolingo have thin sources. Android Authority returned 403 and Strava support returned 404 on direct fetch; not bypassed.
- The `?theme=` mapping of values to colours was not proven.
- No Solana wallet wrapper found via search; not a proof none exists. A follow-up check of Phantom, Jupiter, Step and Solscan pages would settle it.
- Screenshots of the other products were not taken (account or app required).
