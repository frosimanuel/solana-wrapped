# Screens: what each one says, and why

Status: product spec v1, 2026-12-02. Business angle only (what to show, what gets posted, what a judge remembers).
Layout and visual system stay in `docs/design/slides.md`; copy stays in `docs/content/slides-copy.md` and
`docs/content/punchlines.md`. Authority: `docs/VISION.md` > `docs/DECISIONS.md` > this file. Where this file
proposes a change to an older doc, it says so in "Decisions for the orchestrator" at the end; nothing here
overrides a decision by itself.

Inputs read: VISION, D-013 to D-018, `slides.md`, `slides-copy.md`, `punchlines.md`, the finish map (C, D, I),
`docs/research/wrapped-landscape.md`, `lib/report/types.ts`, `lib/report/extras-schema.ts`, the two real reports in
`fixtures/report/` (wallets `28K7…RV8K` and `FKey…c4ND`, baked 2026-12-02), the demo report, `lib/card/model.ts`,
`components/slides/`.

## 0. What the two real wallets taught us

Everything below is shaped by these facts. They come from the two real baked reports, not from the demo.

| Fact (real data) | Consequence for the screens |
|---|---|
| **Counterfactuals are empty on both real wallets** (`counterfactuals: []`). Short holds of pump.fun tokens that died the same day leave no "sold, then it climbed" moment. | The flagship "what if" can never be a slide that can be blank. It merges with the SOL comparison, which exists whenever buys were priced (both wallets have it). |
| **The graveyard is the strongest real slide.** 5 of 12 tokens dead on one wallet, 3 of 6 on the other, and every one of them has `livedDays: 0`: its last day with $100 of trading was the day the wallet first bought it. | Graveyard is the hook (teased on slide 1) and the centre of the deck. "Lived 0 days" must read "gone the same day you bought in", never "0 days". |
| **The best trade's token is in the graveyard.** Wallet 28K: best trade TARD, 3.6x, bought and sold Oct 6; TARD's last active day is Oct 6. Its toughest trade (PlagueNut) died the same day too. Wallet FKey: toughest trade AI is dead. | A cross-reference line computed from fields already in the report (`win.token.mint` or `loss.token.mint` in `graveyard.tokens`): "You got out of TARD 3.6x up. It stopped trading that same day." This is the single most memorable sentence in the real data. |
| **Real ranks are middling.** Best metric Top 65% (28K) and Top 80% (FKey), and both still come from the 20-wallet placeholder sample. | Never headline the share card with "Top 80%". Percentile leads the card only at Top 25% or better. The slide frames the same number positively ("more tokens tried than 35 of every 100 wallets we sampled"). |
| **Fees are tiny, no airdrops.** $0.35 and $0.11 for the year; 11 and 5 failed transactions; `airdrops` absent. | The "Freebies and fees" slide has nothing to say for real retail wallets. Cut to a line on the numbers slide. |
| **Whole years fit in days.** `activeDays` 6 and 3; both wallets only traded in October. | "Your 2026 on Solana happened in 3 days" is a real, surprising, dated fact. It replaces the busiest-day slide for thin wallets. |
| **One wallet has no win.** FKey: `win` absent, `bestMoment: null`, and the deck still renders the fallback "A good trade is a good trade." on an empty win slide. | Win and loss merge into one slide that shows whichever halves exist. The share card needs a non-win best moment for loss-only wallets (graveyard line). |
| **Three different "profit" numbers.** 28K: realized $244 (totals), total $157 (realized plus unrealized, SOL slide), best trade $313. | Each slide names which one it shows, in words: "profit on what you sold" vs "result including what you still hold". |
| **The landing's "Try the demo" link opens a synthetic report** (`DemoWaLLet…`, BONK, WIF, 1,284 trades, invented mints). | Fabricated results take the entry out (CLAUDE.md). The example must be a real baked wallet; the synthetic deck stays a dev fixture. See decisions. |

## 1. Final slide order (7 slides for a full wallet, max 10)

| # | Slide | Says, in one line | Strongest number |
|---|---|---|---|
| 1 | **Your year** (intro, the hook) | "14 trades, 6 tokens, and 3 of them didn't make it." | dead count, as a teaser |
| 2 | **In numbers** | "My whole 2026 on Solana happened in 3 days." | trades, plus active days |
| 3 | **Best and toughest trade** | "My best was TARD at 3.6x, my worst cost $102." | best trade profit |
| 4 | **The graveyard** | "Half the tokens I touched are dead, and I can see the day each one died." | "3 of 6" |
| 5 | **What if** | "I sold WIF 4 days before it went 3.4x" or "SOL fell 13%, I still came out $303 ahead of it." | days before the peak, or the gap vs SOL |
| 6 | **How you compare** | "I tried more tokens than 35 of every 100 wallets they sampled, and they show the sample." | Top N% |
| 7 | **Your card** (closing plus share) | "Here's my year in one line. Post it." | the best moment sentence |

**Why this order (tension, release, punchline).**
1. Open on tension, not a total. The landscape research found every recap opens with a total and that surprises and
   labels are what get sent. Slide 1 already says something only we can say: the dead count.
2. Context second, briefly: the numbers give the hook a scale ("3 dead out of 6").
3. The high and the low together: one swing, both dated. Win first, so the deck never opens its trades on a loss.
4. The graveyard right after the trades, because it calls back to them ("your best trade is in here"). This is
   the centre of the deck and the darkest joke, placed where attention is still high.
5. What if: the sting (sold too early) or the scoreboard (vs SOL). It is the first "you vs an alternative" slide.
6. How you compare: the second "you vs" slide, against other people. Late, so the method has room on the slide;
   it works as the verdict before the end.
7. The card is the punchline and the share moment in one: the deck ends on the exact thing that gets posted.

**Conditional slides.** A slide with no data is skipped, never shown blank, except slide 1, 2 and 7, which always
render. Percentile is skipped when hidden (placeholder sample in production, D-014) or under 5 swaps. So a thin
wallet gets 5 or 6 slides, a full wallet 7. The zero-activity deck stays 3 screens (D-014): slide 1, slide 2's
empty state, slide 7's quiet ending without a card.

**Per-slide sharing.** The final slide's moment picker (already in `slides-copy.md` §12) lists the punchlines of
slides 3 to 6, so the graveyard line or the what-if line can become the card. No separate share button per slide
in release 1: one share flow, one card renderer.

## 2. Cut list (12 to 7)

| Cut | Where it goes | Argument |
|---|---|---|
| **3 busiest-day** as its own slide | One line on slide 2: "Busiest day: October 3, 7 trades". | On real wallets the whole year is 3 to 6 days, so a "busiest day" slide repeats slide 2. The dated fact survives as a line; a 63-trade day still gets its punchline (`totals-busiest-day`) on slide 2. |
| **4 biggest-win and 5 biggest-loss** as two slides | One slide, two halves. | Loss-only and win-only wallets produced an empty slide plus a fallback line that reads like a bug. Side by side the swing is the story; the win sits on top (Rule 3). |
| **9 airdrops-and-fees** | One line on slide 2 when it is worth saying: free tokens worth $10 or more, or 10 or more failed transactions. Tips never (D-018). | Real wallets: fees $0.35 and $0.11, no airdrops. A whole slide for 11 cents is filler. |
| **10 sol-story** | Merged into slide 5 "What if". | `slides-copy.md` already put a "vs SOL" card inside the counterfactual slide, so the two slides duplicated each other. Merged, slide 5 is never empty for a wallet with priced buys. |
| **11 closing-card and 12 share-card** | One final slide: the card preview is the closing. | The closing card repeated the best moment; the share card showed it again. One slide ends the deck on the posted object. |

What stays out on purpose: top-5 token lists, personas from a stock pool, a total-volume hero, any chart without a
claim. The landscape doc lists these as what every recap already does.

## 3. Screens before the deck

### Landing (`/`)

| Question | Answer |
|---|---|
| One thing | "Paste any Solana wallet and see its year, including the tokens that died on it." |
| Long-tail angle | The promise names the graveyard and the what-ifs; no portfolio tracker leads with dead tokens. Under the field, one real example line from the baked example wallet, for example "One wallet's best trade: 3.6x on TARD. TARD stopped trading the same day." (short address only). It proves the product before any input. |
| Screenshot | Rarely shot. Largest element: the promise line. Then the paste field with one primary button "Show my year". |
| Provenance | Footer: "Powered by CoinGecko API" plus logo (D-015), "Public on-chain data only. For fun, not financial advice." |
| Cases | Connect is a secondary text action, example wallet a text link: one primary button only (style banned list: no hero with two buttons). |
| Judge memory | That they could paste any wallet without installing anything. |

### Connect or paste

| Question | Answer |
|---|---|
| One thing | "No wallet needed: paste any address. Connecting only fills the address in." |
| Long-tail angle | None by itself; it is a door. Its job is zero friction for judges (VISION: paste mode so judges can try any wallet). |
| Screenshot | Not shot. Largest element: the field. |
| Cases | Invalid string: inline error, field kept. Token mint or program address: "That is a token or app, not a wallet" (copy table). A connected wallet: show the short address and one button "Show my year"; never ask for a signature (D-013). |

### Loading (`/w/[address]` while the job runs)

| Question | Answer |
|---|---|
| One thing | "They are really reading my history and pricing each token, and they tell me the count." |
| Long-tail angle | Honest counters show the work a tracker hides: "Found 87 transactions, 35 swaps", "Pricing 12 tokens with CoinGecko's daily history", "Checking which tokens survived". The third line is the graveyard trailer. Only counts that `ProgressCounts` really carries; never a fake percentage. |
| Screenshot | Not shot by users; it is a demo-video beat (CoinGecko is visibly core). Largest element: the live count on the active stage. |
| Provenance | Stage lines name the source in words (Solana chain, CoinGecko daily history). |
| Cases | Demo and cached wallets skip loading entirely. 2,000+ trades: after 20 s, "Big wallets can need a few more minutes" with elapsed seconds; if the 5,000-transaction cap hits, say "This report covers Jan 1 to {date}" before the deck opens. Budget hit mid-pricing: "We priced your top {N} tokens." |

### Error states

Business rule: no error is a dead end. Every error has one action, and the ones that stop new reports point to a
real example wallet, so a judge always reaches a deck. Copy is in `slides-copy.md` §Error copy; this section only
fixes the priorities.

| Case | What the judge must take away | The one action |
|---|---|---|
| Invalid address, token or program | "My input was wrong, the app is fine." | Try again (field kept) |
| No activity in 2026 | "The wallet is quiet, not broken." | Try an example wallet |
| Rate limit, busy, unknown | "Their side, not mine; nothing was lost." | Try again |
| Daily budget used, new reports off | "Live reports are paused; the examples still work." | Try the example (real wallet) |
| Missing API key (judge running locally) | "One env var away from working." | Open the setup steps |
| Expired, not ready, slow | "It's still coming." | Start again, check again, keep waiting |

## 4. The deck, slide by slide

Each slide carries one plain provenance line on the slide itself (small, above the footer), not only in the drawer.
That line is what a CoinGecko judge reads; the drawer keeps the two-sentence explanation.

### Slide 1: Your year (the hook)

| Question | Answer |
|---|---|
| One thing | "14 trades, 6 tokens, and 3 of them didn't make it." |
| Long-tail angle | The teaser already includes the graveyard count. The year is framed by what died, which no tracker counts. |
| Screenshot | "Your 2026 on Solana" plus the teaser line. Largest element: the heading; the teaser line is second and carries the dead count. Short address chip, period "2026 so far". |
| Provenance | "Trades from the Solana chain. Prices and token history from CoinGecko." |
| 3 trades | "3 trades, 2 tokens." No dead clause when the count is 0. |
| 2,000 trades | "2,000 trades, 140 tokens, 12 of the top 25 didn't make it." If truncated: "Jan 1 to {date}" replaces "2026 so far". |
| No dead tokens | "1,284 trades, 37 tokens, all still trading." |
| Only lost money | Same teaser; the intro never shows money. |
| No history before June | Same teaser; the period line stays "2026 so far" (the window is Jan 1 to now; the wallet just started late). |

### Slide 2: In numbers

| Question | Answer |
|---|---|
| One thing | "My whole 2026 on Solana happened in 3 days." (thin) or "1,284 trades on 87 days." (busy) |
| Long-tail angle | Active days and the busiest date are habits, not balances. Optional lines: free tokens, failed transactions that still paid a fee. |
| Screenshot | Largest element: trade count with "on {activeDays} days" directly under it. When `activeDays <= 10`, the sentence "Your year happened in {activeDays} days" becomes the hero instead. Tiles: tokens, dollars traded, top token. One line: busiest day. |
| Provenance | "Trades: Solana chain. Dollar amounts: CoinGecko daily prices on the day you traded." Volume uses onchain token OHLCV (`/onchain/networks/solana/tokens/{mint}/ohlcv/day`); SOL legs use `coins/solana/market_chart/range`. |
| 3 trades | Hero "3 trades"; tiles collapse to tokens and dollars; no busiest-day line (under 3 trades a day nothing "stood out"). Punchline `totals-tiny-volume`. |
| 2,000 trades | "2K trades on 214 days"; busiest-day line plus its punchline when 30+ trades in a day. Truncation and "top {N} tokens priced" notices stay visible here. |
| No dead tokens | No change. |
| Only lost money | No change: this slide shows no profit. |
| No history before June | Active days tells it ("on 3 days"). No first-trade date is claimed (the report does not carry one). |

### Slide 3: Best and toughest trade

| Question | Answer |
|---|---|
| One thing | "My best was TARD at 3.6x in one day; my worst cost $102." |
| Long-tail angle | Both trades are dated and priced with the price of that day, not today's price (the landscape found rivals price at today's rates). The cross-reference to slide 4: when the token is dead, a tombstone mark and "now in the graveyard". |
| Screenshot | Top half: token chip, "+$313", "3.6x, bought and sold Oct 6". Bottom half, smaller: "-$102 on PlagueNut, Oct 6". Largest element: the win amount. Rule 3: the loss figure never renders larger than the win. |
| Provenance | "Profit on what you sold, at the average price you paid. CoinGecko daily prices." Unrealized shows the word "still holding" and never as profit taken. |
| 3 trades | Usually one half only. Show the half that exists at full size; no empty half. |
| 2,000 trades | No change; one best, one worst. |
| No dead tokens | No tombstone mark. |
| Only lost money | Loss becomes the hero with the kind copy ("Every trader has one"), in loss colour with ▼. No "No winning trades" sentence; the absent half simply does not render. |
| No history before June | No change. A buy before the window with no basis is excluded (`coverage.noBasis`), and the drawer says so. |

Hold time 0 reads "same day", never "0 days".

### Slide 4: The graveyard

| Question | Answer |
|---|---|
| One thing | "3 of the 6 tokens I touched are dead, and here's the day each one died." |
| Long-tail angle | The core long-tail screen. Real death dates from candle volume, not from a "rugged" label. Each row: token, first traded, last active. Cross-reference line when a dead token was the best or toughest trade: "You got out of TARD 3.6x up. It stopped trading that same day." |
| Screenshot | Largest element: "3 of 6". Under it "tokens you touched have stopped trading". Then up to 5 tombstone rows and the rule in plain words. This is the slide we expect people to post. |
| Provenance | "Dead = no day with $100 of trading since that date, and 30 quiet days after. CoinGecko daily volume." Source `/onchain/networks/solana/tokens/{mint}/ohlcv/day` with inactive pools included. If more than 25 tokens: "Checked your 25 most-traded tokens" (`GRAVEYARD_TOKEN_CAP`). |
| 3 trades | Shows when 1+ is dead ("1 of 2"). With none: skip the slide (do not show "Clean record" to a 2-token wallet). |
| 2,000 trades | Only the 25 most-traded tokens are judged, so the hero reads "12 of the 25 we checked". Five rows, then "and 7 more". |
| No dead tokens | When 3+ tokens were touched: keep the slide as a short brag, "Every token you held is still trading" (`gy-zero`). Under 3: skip. |
| Only lost money | Unchanged; the graveyard is not about the user's money, which is why it is shareable for losers too. |
| No history before June | Unchanged; first-traded dates show the late start honestly. |

Same-day deaths read "gone the same day you bought in". Two tokens with the same symbol (28K has two TARD mints)
show the last 4 characters of the mint after the symbol.

### Slide 5: What if

| Question | Answer |
|---|---|
| One thing | "I sold WIF 4 days before it went 3.4x." Or, with no such sale: "SOL fell 13% on my watch, and I still came out $303 ahead of it." |
| Long-tail angle | Counterfactuals priced from the token's own daily history after the sale, with a $100 volume guard so a thin print never becomes a fake 10x (D-013). The SOL card answers the question every trader asks: was trading worth it versus just holding SOL? |
| Screenshot | With a priced sell-then-climb: largest element "4 days", then "before WIF rose 3.4x", the sale price and the peak, both dated. Without one: largest element "$303 ahead of SOL" (or "behind"). The SOL card is always the second card when both exist. |
| Provenance | Sell-then-climb: "Highest daily close in the 30 days after you sold. CoinGecko daily prices." SOL: "SOL/USD daily prices from CoinGecko" (D-018, `coins/solana/market_chart/range`). |
| 3 trades | Usually no qualifying sale; SOL card alone. With no priced buy at all: skip the slide. |
| 2,000 trades | Up to 3 sell-then-climb cards, ordered by money left on the table, then the SOL card. |
| No dead tokens | Unchanged. |
| Only lost money | SOL card still shows. If SOL also fell and the gap is under $25 or 5% of the result: "You and SOL had the same year: both about $230 down" (FKey: -$238 vs -$226), instead of "behind by $12". |
| No history before June | SOL is compared from the wallet's first activity, so a late start is fine. Tokens with no price history show "No price history for this one" and stay out of the numbers. |

Only "missed" outcomes show (D-014: partial windows never render as outcomes). Tokens sold in the last 30 days get
"too recent to judge" and no number.

### Slide 6: How you compare

| Question | Answer |
|---|---|
| One thing | "Out of 1,000 wallets they sampled, I tried more tokens than 35 of every 100, and they show how." |
| Long-tail angle | A real percentile with the sample on the slide: size, collection date, how wallets were picked (from active Solana trading pools), metric. Rivals label theirs "just for fun". |
| Screenshot | Largest element: "Top 12%" when the best metric is top 25% or better. Otherwise the hero is the positive reading of the same number: "More than 35 of every 100". Four bars (trades, volume, profit, tokens tried) under it; the sample line always visible: "1,000 active wallets sampled Dec 8 from Solana trading pools". |
| Provenance | "Sample: wallets from CoinGecko pool trades (`/onchain/networks/solana/pools/{pool}/trades`), measured the same way as yours." Profit bar notes "trades visible to CoinGecko". |
| 3 trades | Skip (under 5 swaps, `MIN_SWAPS_FOR_RANK`). |
| 2,000 trades | Usually a top rank on trades or volume; that becomes the card's headline. |
| No dead tokens | Unchanged. |
| Only lost money | Never rank on profit as the headline when it is the worst bar; pick the best bar (already the rule) and keep the profit bar visible in the row. |
| No history before June | Unchanged; the drawer notes the sample covers the same window. |
| Placeholder sample | Never shown outside development (D-014). The baked demo reports must be re-baked with the real sample before the video. |

### Slide 7: Your card (closing plus share)

| Question | Answer |
|---|---|
| One thing | "Here's my year in one line, ready to post." |
| Long-tail angle | The headline sentence is the best moment from slides 3 to 6, chosen from real events, not a persona from a pool. The moment picker lets the user swap it for the graveyard or what-if line. |
| Screenshot | The card itself (1200x630, the image X will unfurl). Largest element: the best-moment sentence. Under it at most 3 chips: trades, dead tokens, rank (when Top 25% or better). Short address, "2026 so far", "Powered by CoinGecko API" plus logo inside the image. |
| Provenance | Inside the image: the percentile chip carries "of N sampled wallets". Drawer: "A summary of the slides before it, same sources. Estimates for fun, not financial or tax advice." |
| Headline priority (proposed) | 1. Best moment (warm, Rule 2). 2. Graveyard cross-reference line or "3 of 6 tokens I touched are dead". 3. Percentile, only at Top 25% or better. 4. What-if multiple. 5. Trade count. Today `lib/card/model.ts` puts percentile first, which would headline "Top 80%". |
| 3 trades | Best moment if any; else "3 trades in 2026 so far". No rank chip. |
| 2,000 trades | Best moment; chips "2K trades", "12 dead tokens", "Top 4%". |
| No dead tokens | No dead chip; the third chip is the top token. |
| Only lost money | Never a loss figure as the headline (Rule 3 applies only when a win exists, so extend it: no loss amount headlines the card at all). Graveyard line or SOL tie line leads. A dollar result chip is off by default for a negative result (open question 2). |
| No history before June | Unchanged. |
| Actions | Primary: "Share on X". Then copy link, download image, "Mint it (optional)" only when connected (devnet, labelled test mint), "See another wallet". |

### Share page for a visitor (`/s/[shareId]`)

| Question | Answer |
|---|---|
| One thing | "This is a friend's Solana year. I can see mine in a minute, no wallet needed." |
| Long-tail angle | The card already carries a long-tail line (graveyard or what-if), so the unfurl alone sells the product. |
| Screenshot | Already the screenshot: the OG image is what the X timeline shows. Largest element on the page: the card image, then one primary button "See your year", which opens the landing with the paste field focused. |
| Provenance | "Powered by CoinGecko API" plus logo under the card; the short address only. |
| Cases | Unknown or expired id: the generic card ("A Solana year in review") and the same button, HTTP 200 so previews never break. Sharing off (no Redis): the user saw "download only" earlier; visitors never land here. |

## 5. Provenance lines (one per slide, on the slide)

| Slide | Line shown on the slide | Backing |
|---|---|---|
| 1 | Trades from the Solana chain. Prices and token history from CoinGecko. | Helius `getTransactionsForAddress` plus Parsed Events (D-006, D-009); CoinGecko onchain OHLCV |
| 2 | Dollar amounts: CoinGecko daily prices on the day you traded. | `/onchain/networks/solana/tokens/{mint}/ohlcv/day`; SOL via `coins/solana/market_chart/range` |
| 3 | Profit on what you sold, at the average price you paid. CoinGecko daily prices. | moving-average cost basis, onchain OHLCV day close |
| 4 | Dead = no day with $100 of trading since that date. CoinGecko daily volume. | OHLCV day with inactive pools, `DEATH_VOLUME_USD` 100, `DEATH_SILENCE_DAYS` 30 |
| 5 | Highest daily close in the 30 days after you sold. SOL/USD daily prices from CoinGecko. | OHLCV day plus D-013 volume guard; `market_chart/range` (D-018) |
| 6 | {N} wallets sampled on {date} from Solana trading pools, measured like yours. | `/onchain/networks/solana/pools/{pool}/trades` sample artifact |
| 7 | Inside the image: "Powered by CoinGecko API" plus logo. | D-015 |

Optional, judge-facing: the slide 7 drawer can say "This report used {N} CoinGecko API calls" from the job
diagnostics (D-018 wording, never "credits"). No new data needed; omit when the count is not available.

## 6. For the consumer judge

**What they remember 48 hours later.**
1. "It showed me tokens that died, with the day they died, and my best trade was one of them."
2. "It told me whether I beat just holding SOL."
3. "The ranking showed its sample. It wasn't a made-up 'top 1%'."

**The three strongest interesting moments (from the real data).**
1. The graveyard cross-reference: "You got out of TARD 3.6x up. It stopped trading that same day." (28K, real.)
2. Same-day deaths: "3 of the 6 tokens you touched were gone the same day you bought in." (FKey, real.)
3. The SOL scoreboard on a down year: "SOL fell 13% on your watch, and you still came out $303 ahead of it." (28K, real; see the formula caveat in the decisions list before this number ships.)

A real "sold 4 days before a 3.4x" moment does not exist in our real data yet. The baked showcase set should add
one real wallet that has it (pick from the percentile sample, which is existing data; no new source).

**First 10 seconds of the demo video.** Open cold on slide 4 of a real wallet, the cross-reference line large on
screen and spoken: "This wallet sold TARD 3.6 times up. TARD stopped trading the same day." Then the caption "Your
Solana year, with the tokens that died" and cut to the landing, paste, deck. No logo intro, no "first Wrapped".

## 7. Decisions for the orchestrator (found while writing, not cube questions)

1. **Synthetic example wallet.** `components/slides/LandingForm.tsx:64` links "Try the demo" to
   `DEMO_HREF`, the synthetic `DemoWaLLet…` report with invented tokens and numbers. Point it at a real baked
   wallet; keep the synthetic deck for tests and `?demo=1` in development only.
2. **SOL comparison formula differs from D-018.** `lib/report/stages/assemble.ts:165` computes
   `boughtUsd × (SOL now / SOL on the first event day − 1)` over all buys; D-018 says per buy paid in SOL, from the
   buy day to the sell day (or now while held). With turnover, the implemented number grows with every re-buy of the
   same dollars. Fix before slide 5 shows a dollar gap.
3. **Card headline order.** `lib/card/model.ts:186-189` makes percentile the headline whenever shown. Proposed
   order in slide 7 above.
4. **Fallback punchlines on empty data.** FKey renders "A good trade is a good trade." with no win; Rule 4 says
   suppress. With the merged slide 3 this disappears, but the engine should not emit a line for an absent section.
5. **"0 days" copy.** FKey's graveyard punchline reads "lasted just 0 days". Durations of 0 read "the same day".
6. **Doc updates if this order is adopted.** `slides.md` §1 and §2, `slides-copy.md` order and label table (and
   `tests/lib/slides/copy-doc.test.ts`, which pins the labels), punchline pools for the merged slides, and D-014's
   "12 slides" wording. The zero-activity 3-screen deck stays.
7. **Graveyard cap in copy.** When more than 25 tokens were touched, slide 4 says "of the 25 we checked", not
   "of 140", since only the top 25 are judged.
8. **Optional, if cheap:** the graveyard stage computes an "own share of the death-day volume" flag
   (`OWN_SHARE_FLAG`) that is not in the report. "You were half of its trading on its last day" would be the
   strongest graveyard line we could write. It needs a report field, not a new source.

## 8. Open questions for cube (VISION cannot answer these)

1. **Showcase wallets.** Can the landing example and the demo video use your own wallet(s), and is it fine to show
   a stranger's public wallet (short address only) if yours has no graveyard or what-if moment? (Finish map 7b
   item 3 asks for the addresses.)
2. **Dollar amounts on the share card.** Default to showing the profit or loss figure, or hide amounts by default
   with a toggle to show them? The landscape research suggests hiding amounts lowers the cost of sharing;
   the graveyard and what-if lines work without them.
3. **Tone.** Keep one gentle voice everywhere (current Rule 5), or allow a slightly sharper roast on the graveyard
   and what-if slides, where the joke is about the token and not the person?
4. **Deck length.** This spec cuts 12 slides to 7 for a full wallet. Do you want a longer deck for heavy wallets
   (for example, a separate freebies slide when airdrops are worth $100 or more), or is 7 the ceiling?
