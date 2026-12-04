# Wrapped as a design object: UX and creative structure (wv3)

Scope: screen anatomy, story craft, personalization devices and the share moment of the music-streaming year-in-review, 2021 to 2026 (weight 2024 to 2026), and an original concept for each Solana Wrapped screen. Art direction (wv1-art) and motion (wv2-motion) are other lanes; this doc stays on structure.

Labels: [seen] = I looked at the real screenshot; [source] = from a linked article or newsroom page; [inferred] = my reading. Quotes stay under 15 words. Product copy proposed here never names the music service and never claims to be a first.

Evidence folders (scratchpad, untrusted downloads, not shipped): `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/wv3/`
- `contact.png`: screen-type exemplars. `current.png`: our current build.
- `ref/`: about 60 official press stills and clips (2021 `2021_PR_*`, 2022 `2022_11_*`, 2023 `2023_11_*`, 2024 `2024_12_*`, 2025 `2025_12_*`, 2026 `2026_*`). `sheets/`: per-year sheets (`a2022` to `e2026`, `f2021`, `gif_sandwich`). `cur/`: our screenshots (`rich-NN`, `thin-NN`, `fkey-NN`, `landing`).

## 1. Sources

| # | Source | Type | Used for |
|---|---|---|---|
| S1 | Official newsroom, Wrapped posts 2021, 2022, 2023, 2024, 2025 (downloaded HTML and the press stills linked in them) | [source] | Story lists, names of features, every `ref/` still |
| S2 | Official 2026 newsletter / story list and 2026 press clips (`2026_clip*`, `2026_g7`) | [source] | 2026 flow: Listening Age guess, trading cards, swipe pacing |
| S3 | Fast Company 2026 coverage (`scratchpad/wrapped-media/article.txt`) | [source] | Pace moving to the user, the identity-shock stories drive posting |
| S4 | TechCrunch coverage (listed in `docs/research/wrapped-motion-study.md`) | [source] | Feature framing |
| S5 | Contra, Rive, Envato, Alex Jimenez, It's Nice That, The Brand Identity (same motion study) | [source] | Design and motion commentary |
| S6 | Our own build, captured by script on the three allowed pre-baked report URLs (`cur/`) | [seen] | Gap list |
| S7 | uxdesign.cc article | blocked (403), skipped | none |

I never saw a full-length screen recording of the real flow. Everything in section 2 comes from stills, two GIFs (2025 minutes sandwich, 2025 entry) and short 2026 clips. Timings and tap behavior are therefore [source] or [inferred], never [seen] unless stated.

## 2. Screen-type catalog

Common frame [seen]: full-screen 9:16 card, segmented progress bar on top, a header row, a pill "Share this story" at the bottom of data stories. The brand mark sits in the corner of every press image and every card footer carries a URL line.

Rhythm [seen across `ref/2022_*`, `2024_*`]: each theme is a triple. (1) quiet setup: flat black or flat color, one to two lines, little else. (2) loud interstitial: animated pattern with no data. (3) reveal: the number or name, big, with one comparison line. Then the next theme. [inferred]: the quiet card is what makes the loud card feel loud.

| Screen type | Layout and hierarchy | Words | Number framing | Share appears | Screenshots |
|---|---|---|---|---|---|
| Opening / setup | Black or flat color, centered 1 to 2 lines, one small symbol (star, flower). The title says what is coming without the data ("This year you had layers, like an onion", then "Time to meet your listening personality"). | 8 to 15 | none | not on the setup; arrives on the reveal | `contact.png` tile 1; `ref/2022_11_Music-Personality-1.png`; `ref/2026_clip1.png` |
| Chapter / interstitial | Full-bleed animated pattern, zero data, sometimes one teaser line ("While it's not a competition... there is a leaderboard"). | 0 to 9 | none | none | tile 3 (`2024_12_Top5Songs.jpg`) |
| Big-number reveal | Number is the hero, 40 to 60 percent of the card height, a one-line frame above it ("You listened for X minutes this year") and a rank or comparison line below ("top N% of listeners"). 2022 stacks the same number as a repeating pattern. 2025 puts it over a hand-drawn scribble. | 10 to 25 | minutes plus percentile; biggest-day fact ("June 4 with 183 minutes") as the follow-up; number repeated as texture | bottom pill | tiles 4, 5, 6; `ref/2024_12_MinutesListened.jpg`, `ref/2022_11_Minutes-Share-2.png` |
| Top-5 list | Five rows, rank numeral, thumbnail, two lines. 2025 genres go typographic: genre names as the picture, no photos. | 20 to 40 | rank only | bottom pill | tile 7; `2024_12_Top5Artists.jpg` |
| Object metaphor | The data is drawn as an object: genre sandwich, vinyl, receipt, pack of cards. The setup asks a question ("How did your tastes stack up?"), the next card answers with the object. | 5 to 20 | proportions become layers | bottom pill | tile 8; `2023_11_Genre-Sandwich.png`; `sheets/gif_sandwich.png` |
| Persona / archetype | Setup "One moment please" (loading beat), a tap-to-reveal card, then the persona: a name, a generated shape, four trait words, a tag pill. 2023 gives one of twelve characters; 2022 gives one of sixteen types. | 20 to 35 | none | bottom pill | tile 9; `2023_11_Me-in-2023.png`; `2022_11_Music-Personality-Share-1.png` |
| Comparison / percentile | One card says the plain fact ("You listened to 3,055 artists"), a teasing line ("but one had a special place in your heart"), then the artist portrait with the status badge ("top 0.01% fan"). Percentile belongs to a thing the user loves, not only to a total. | 10 to 20 | percentile as identity badge | bottom pill | tile 10; `2024_12_TopArtist-2-scaled.jpg` |
| Quiz / guess-before-reveal | A question, 2 to 3 answer pills (Younger, The same, Older), then the reveal card with a giant number (16, 20) and a deadpan line. | 10 to 18 | the guess gap is the story | on the reveal | tile 2; `2026_clip1.png`; [source] S2/S3 for the quiz mechanic |
| Time machine / age | Photo-like or collage hero per era, name of the era, then a list of ages across a group. | 10 to 25 | age as the number | reveal card | tile 11; `2026_clip8.png` |
| Trading cards | A pack the user swipes open, one card per top item, tap to flip, rank and tiny stats on the back. | 15 to 30 per card | rank plus two micro-stats | final card | tile 12; `2026_clip6.png` |
| Summary / share card | Standalone poster: top 5 lists, one big number, top genre, six color variants, 4x5 and 9x16. Built to stand alone in a feed without context. | 30 to 50 | minutes, top genre | this IS the share | tiles 14 to 16; `2024_12_SummaryShareCard.jpg`, `2025_12_ShareCards-1920x1080.png`, `2022_11_Share-Cards.png` |
| End and replay | Black card, small, "Replay from beginning" and Share. Nothing else. | 3 to 6 | none | main button | tile 15 right-hand phone |
| Hub / entry | Not a story: a home-feed tile, then a list of every story plus social modes (party, blend, clubs). | 6 to 12 | none | n/a | tile 13; `2025_12_EntryPoints-1920x1080.png` |

Count and duration [source S1/S2, inferred]: roughly 15 to 25 cards in total, about 4 to 6 s each when timed, so a 2 to 3 minute run. 2026 trades timed cards for swipe pacing [source S3].

## 3. Chrome and interaction spec

What it is [seen on stills, source for behavior]:
- Segmented progress bar, one segment per card, current segment fills. 2022 to 2024 header row: brand mark left, pause and mute center-right, close right. 2025 and 2026: back arrow left, mark center, speaker right [seen `2026_clip1`].
- Tap right half = next, tap left half = previous [source, inferred for exact zones]. Hold = pause [inferred, matches the story-format convention]. Swipe down or X = close. 2026: swipe advances.
- Legibility over loud backgrounds [seen]: loud pattern lives on the interstitial; data cards use a flat or low-noise ground with 2 text sizes (hero and a 12 to 14 px caption). Text sits on a solid chip or flat color block when it must cross art.
- Share pill is a quiet, same-size control at the bottom of every data story, not a floating action [seen].

Spec for us:
1. Keep our segmented bar. Add close (X, top right), pause (hold anywhere), and a mute toggle only if we ship sound. Without sound do not show a speaker.
2. Tap zones: left 30 percent back, right 70 percent forward; keep the "Tap to continue" hint only on card 1 and fade after the first tap. [inferred]
3. Share pill at the bottom of every data card, not only the last. It shares that card's poster.
4. Max 2 type levels on a reveal card: hero and one caption line. Provenance goes behind an "i" or Method sheet, not inline (see gap list).
5. Attribution line stays on every data card (hard rule) but as a one-line footer at 11 to 12 px.

## 4. Story craft patterns

1. Arc [inferred from `a2022` to `e2026`]: warm hello, volume ("how much"), favorites ("who and what"), identity ("what kind of person"), compare ("versus everyone"), one surprise, summary, end. Identity and compare land late.
2. Setup then reveal [seen]: the setup card never holds the answer. The line teases in second person and a beat of motion or a tap passes before the reveal.
3. Humor and second person [seen]: the voice is dry and slightly teasing, addresses "you", admits when the data is thin or odd ("Not quite" before a number, "Cyclops" as a persona).
4. One fact per card [seen]: no card has two numbers fighting for hero status. Secondary facts get their own card (biggest day).
5. Comparison as flattery or roast [seen]: percentile is framed as a badge; age is framed as a joke. [source S3]: the age story is the biggest poster of identity shock.
6. Quiet before loud [seen]: see rhythm above.
7. End small [seen]: the end card is the quietest card of the run.

## 5. Personalization devices and how they stretch thin data

| Device | Year | What it uses | Why it works with little data | Ours |
|---|---|---|---|---|
| Audio Aura | 2021 [seen `2021_PR_2021_Aura`] | Two mood words mapped to a gradient | A name plus a color from two inputs | Trader aura from 2 to 3 signals |
| Two truths and a lie | 2021 [seen] | Three facts, one false | Turns three plain facts into a game | "Which one is false" on our own facts, only if all are real |
| Listening personality | 2022 | Several signals pick 1 of 16 | Small input space, big named output | Archetype (section 7) |
| Me in 2023 | 2023 | 12 characters | Same | same |
| Genre sandwich | 2023/2025 | Proportions drawn as layers | Few numbers become a picture | Token stack (section 7) |
| Music evolution | 2024 [seen `2024_12_MusicEvolution`] | Named eras by month | Timeline names beat charts | Named months from `busiest` and activeDays |
| Listening age | 2025/2026 | One number from tastes | The guess gap is the content | "Wallet age" is NOT possible honestly; see section 7 |
| Fan leaderboard | 2024 | Percentile on one artist | Percentile on a favorite, not a total | Percentile on one token or one metric, only with a real sample |
| Trading cards | 2026 | Top items as cards | One card per item, few stats each | Token card |
| Receipt | 2025 hub [seen] | Itemized list | List as the picture | Year receipt |

Rule [inferred]: the device turns 2 to 4 real inputs into one named, shareable thing. It never needs more data, only a better frame.

## 6. Concepts per screen

Fields refer to `lib/report/types.ts` and `lib/report/extras-schema.ts`. "Thin wallet" means the wallet 28K or FKey pattern: 5 to 6 slides, no win, empty counterfactuals, percentile hidden (D-014).

### 6.0 Landing
- Type: opening. Composition: flat black card, one line, one input, one wallet-connect button; hero is a single large word "2026" in the Wrapped genre colors, not a form.
- Copy: setup "Your wallet kept a diary." Reveal on submit: "Let's read it."
- Interaction: paste address field plus connect; examples chips for the three allowed demo reports only.
- Thin wallet: the same. Powered-by line in footer.

### 6.1 Loading wait
- Type: chapter / interstitial. Composition: full-bleed loud pattern while the job runs; progress text names real stages ("reading trades", "pricing tokens", "checking what became of them"), each tied to a real server stage.
- Copy: one line at a time, second person, never invented numbers. No counters unless they are real counts from the job.
- Interaction: none; a "keep this tab open" caption.
- Thin wallet: same; short.

### 6.2 Your year (opening of the report)
- Type: opening plus big-number. Setup card: black, "This year you traded." Reveal: `sections.totals.tradeCount` as the hero with caption "swaps" and `extras.totals.activeDays` as one caption line ("on N days").
- Fields: `tradeCount`, `extras.totals.activeDays`. No new data.
- Interaction: tap to continue; the number counts up once.
- Thin wallet: hero is a small number; copy changes to the honest tone ("A quiet year. Every swap counts."). Never pad.

### 6.3 In numbers
- Type: big-number plus object metaphor. Split in two cards: volume (`extras.totals.volumeUsd`) and variety (`extras.totals.tokenCount`, `extras.totals.topToken`).
- Copy: setup "Where did it all go?" Reveal: top token as a stacked-layers picture (the token "sandwich"), width by real share only if share is in data; otherwise show the single top token and label it as the most traded.
- Thin wallet: one layer. Say "one token carried your year."

### 6.4 Busiest day (new chapter card)
- Type: big-number. Fields `extras.busiest.date`, `swaps`, `volumeUsd`, `busiestHourUtc`, `topToken`.
- Copy: "Your loudest day: <date>. <swaps> swaps." Caption the hour in UTC and say UTC.
- Thin wallet: show if present; skip if absent.

### 6.5 Best and toughest trade
- Type: quiz / guess-before-reveal. Setup: "Pick one: which trade made the most?" with two or three real tokens as pills. Reveal: `extras.win.token`, `boughtAt`, `soldAt`, `holdDays`, `multiple`, `profitUsd`; toughest uses `extras.loss`.
- Interaction: the guess is optional, one tap; wrong or right the reveal is the same. We never fake a leaderboard.
- Copy rule: if `win.realized` is false, say "on paper".
- Thin wallet: no win => skip the quiz, show the toughest alone with a neutral frame, or collapse to one card. Never show a placeholder win.

### 6.6 Graveyard (our strongest slide)
- Type: object metaphor plus list. Composition: a row of tombstones, one per token, with logo if `graveyardDetails[].logoUrl` exists, symbol, death date, lived days.
- Fields: `sections.graveyard.tokens[].{symbol,deathDate}`, `extras.graveyardDetails[].{firstTradedAt, livedDays, logoUrl}`.
- Copy: setup "Some of them did not make it." Reveal: "<symbol> lived <N> days." Gently dry.
- Interaction: swipe through tombstones one per card for the top 3, then a receipt-style list for the rest instead of "MORE" truncation.
- Thin wallet: even one token gets a full card.

### 6.7 What if
- Type: quiz / time machine. Fields: `extras.counterfactuals[]` (`kind` missed or dodged, `daysBetween`, `multiple`, `missedUsd`, `salePriceUsd`, `lowAt`, `diedAt`, `dropPct`, `savedUsd`, `priced`).
- Copy: missed: "You sold <token> <N> days before a <x>x." dodged: "You sold <token> <N> days before it fell <pct> percent."
- Interaction: guess pill "Did you leave money on the table?" Yes/No; reveal either way.
- Thin wallet: counterfactuals are often empty. Then drop the screen. Do not fill with `solStory` unless it is its own card (6.9).

### 6.8 How you compare
- Type: comparison / percentile. Fields: `sections.percentile {metric, percentile, sampleSize, method, placeholder, hidden}` and `extras.percentileBars[] {key, topPct}`.
- Rule: shown only when `hidden` is false and `placeholder` is false. Always print sample size and method in a Method sheet.
- Copy: "Top <x>% for <metric>." Frame on the metric the wallet is best at (the min `topPct` across bars), not a total.
- Thin wallet: hidden in production, so this card is absent. Say nothing about percentiles anywhere else either.

### 6.9 SOL story (optional card)
- Type: big-number. Fields: `extras.solStory {solFromUsd, solToUsd, yourResultUsd, holdSolResultUsd}`.
- Copy: "You vs just holding SOL." Two numbers max: your result and the hold result. Name the window.
- Thin wallet: present only when all four fields exist.

### 6.10 Your card
- Type: summary / share card. Poster 9x16 and 4x5. Contents: archetype name, top token, trade count, graveyard count, best multiple if present, footer attribution and wallet short address.
- Interaction: three color variants (like the six in the source); Save image, Share link; Replay.
- Thin wallet: the poster drops missing lines instead of showing zeros.

### 6.11 End
- Type: end/replay. Black, "Replay" and "Method". Powered-by line.

## 7. New genre devices that fit our real data

Every number must come from the report; nothing here invents a metric.

| Device | What the user sees | Exact fields | Honesty flag |
|---|---|---|---|
| Trader archetype | A named character (e.g. "The Night Owl", "The Collector", "The Gravedigger") with 3 trait words | Rule-based from: `extras.busiest.busiestHourUtc` (hour band), `extras.totals.activeDays` vs `tradeCount` (bursts or steady), `extras.totals.tokenCount` (variety), `sections.graveyard.tokens.length` (dead share), `extras.win.holdDays` (patience) | Rules and thresholds must be written in Method. A wallet with too few fields falls back to "The Quiet One", not to a guess. No archetype from a placeholder. |
| Year receipt | An itemized receipt: swaps, active days, fees paid, tokens that died, net result | `tradeCount`, `activeDays`, `extras.fees {usd, sol, failedCount, tipsUsd}`, `graveyard.tokens.length`, `extras.pnlTotalUsd` | Fees may be unknown (`coverage.feesUnknown`): print "not counted" not zero. Name which "profit" it is (three exist). |
| Token trading card | One card for the top token: logo, symbol, first traded, days held, swaps | `extras.totals.topToken`, `graveyardDetails[].firstTradedAt`, `busiest.topToken`, `win.token` | Only if topToken is priced; logo only if `logoUrl`. |
| Chapter screens | Loud pattern cards between acts ("Act 1: the volume") | none | Zero data, zero risk. |
| Token stack | Layers by share of volume | `extras.totals.topToken` only | Per-token shares are not in the schema; needs new data to draw more than one layer. |
| Gravedigger quiz | "How long did it live?" guess with 3 pills | `graveyardDetails[].livedDays` | Real days only; pills are buckets. |
| Wallet age or "trader age" | Not recommended | none | Tempts inventing a number. Skip. |
| Aura | A color from archetype signals | same as archetype | Cosmetic only; never labeled as data. |

Needs new data: per-token volume shares, a month-by-month activity series (for "named eras"), and any reliable timezone beyond UTC. Both would require a schema change; flag to main.

## 8. Gap list (current build vs the genre)

Screenshots in `cur/` (rich = wallet 5Fz..., thin = wallet 28K..., fkey = wallet FKey...); overview in `current.png`.

| Screen | Current [seen] | Genre | Gap |
|---|---|---|---|
| Landing `cur/landing.png` | Form on cream | One-line hello with a loud mark | No hook; reads as a tool. |
| Loading | Not captured (pre-baked reports only) | Loud interstitial | Unknown; propose per 6.1. |
| Your year `cur/rich-01.png`, `thin-01.png` | Eyebrow, grey subtitle, hero number, paragraph, provenance rows, footer | Setup card then reveal, 1 caption | No setup beat; too many text levels. |
| In numbers `rich-03` | Same template | Object metaphor | No picture; a table of facts. |
| Best / toughest `rich-05`, `fkey-05` | Same template; FKey has no best trade | Guess then reveal; skip when empty | No quiz; thin case handled as a blank. |
| Graveyard `rich-07`, `thin-0x` | List truncated with "MORE" | Tombstones, one per card | Strongest data, weakest staging. |
| What if `rich-09` | Same template | Time-machine reveal | No setup; data often empty. |
| Compare `rich-11` | Percentile line | Badge on one metric | Percentile is a total; sample hidden. |
| Your card `rich-21`, `thin-11` | Share only here | Share on every data card plus poster | Share once; poster is a screenshot of the same template. |
| Chrome (all) | Progress bar, "Tap to continue" hint | Close, pause, share pill | Missing close, pause, share on each card. |
| Persona | none | Archetype | Absent. |
| Chapters | none | Loud interstitials | Absent. |
| Density | Dense small text on every card | 1 hero, 1 caption | Systemic. |

## 9. Out of scope observations
- Art: our deck is a uniform cream and black editorial poster; the genre is color-per-chapter. wv1-art owns this.
- Motion: no entrance choreography on reveals beyond the first count-up; wv2-motion owns this.
- Copy and data: three "profit" numbers need naming; the synthetic demo wallet must not be presented as a real result.
