# Punchline catalog

Status: draft v1, 2026-12-01. Written by a subagent; the orchestrator reviews before it goes into code.
Source of the rules: `docs/plans/2026-12-01-mvp-plan.md` section 3 stage 5 (templates in code, no LLM at request time,
a punchline whose input is "not counted" or unpriced is suppressed, not softened). Product rules: `CLAUDE.md`.

How to read this file: every entry is one template. The engine picks, per slide, the eligible template with the highest
`priority`; ties go to the larger magnitude (the first metric named in `when`); templates with no magnitude tie-break
by a hash of the wallet address, so the same wallet always gets the same line. If nothing matches, a fallback renders.

## Placeholders and formats

| Placeholder | Meaning | Format |
|---|---|---|
| `{period}` | the report window | `2026` once the year is over, `2026 so far` until Dec 31 |
| `{swaps}` | number of trades | `1,284`; from 10,000 up `12.4K` |
| `{tokens}` | distinct tokens traded | `37` |
| `{topToken}`, `{token}` | token symbol (filled by the engine, never written in a template) | `SYMBOL`, max 12 chars, truncated with `...` |
| `{volume}` | total dollars traded | `$842`, `$1.2K`, `$3.4M` (under $10 keeps cents: `$4.20`) |
| `{busiestDate}` | date of the busiest day (UTC) | `March 14` |
| `{busiestSwaps}` | trades on that day | `63` |
| `{profit}`, `{loss}`, `{missed}`, `{avoided}`, `{airdropValue}`, `{fees}`, `{tips}`, `{vsSol}` | dollar amounts, always positive; the template supplies the sign in words | same as `{volume}` |
| `{multiple}` | price multiple | `3.4x`; from 10 up `12x` |
| `{daysEarly}`, `{days}`, `{holdDays}`, `{shortLife}`, `{longLife}`, `{gapDays}`, `{longestStreak}` | durations | `1 day`, `4 days`, `3 weeks` from 21 days up, `5 months` from 90 days up |
| `{saleDate}`, `{buyDate}`, `{deathDate}` | calendar dates | `March 14` (year added only when not {period}) |
| `{dropPct}`, `{nightPct}`, `{weekendPct}` | percentages | `62%`, whole numbers |
| `{topPct}` | "top X%" rank, rounded to a whole number, minimum 1 (same rounding as the slide) | `10` (template writes "top {topPct}%") |
| `{rank}` | the slide's rank phrase for the same number | `Top 3%`, `Ahead of 74%`, `Ahead of under 1%` |
| `{metricLabel}` | which percentile metric won | `number of trades`, `trading volume`, `profit`, `tokens tried` |
| `{sampleSize}` | wallets in the percentile sample | `1,000` |
| `{deadCount}`, `{touched}` | dead tokens, tokens ever held | `6`, `9` |
| `{activeDays}` | days with at least one trade | `87` |
| `{airdropCount}` | free tokens received (after the dust filter) | `14` |
| `{feesSol}` | network fees in SOL | `0.42 SOL` |
| `{failed}` | failed transactions that still paid a fee | `12` |
| `{graduated}` | tokens that started on pump.fun and moved to the open market | `4` |
| `{pumpswapTokens}` | distinct tokens traded on pump.fun's own exchange (pumpswap) | `11` |

First use of unavoidable terms is explained inside the sentence (pump.fun is "a meme-coin launch site"; "network fees"
are "the small charge Solana takes per transaction" in the slide sub-line, see `slides-copy.md`).

Metric names in `when` follow the plan's stage 4 metrics (`totals.*`, `pnl.*`, `win.*`, `loss.*`, `counterfactual.*`,
`graveyard.*`, `percentile.*`, `streaks.*`, `airdrops.*`, `fees.*`). `pnl.totalUsd` = realized plus unrealized.
`pnl.vsSolUsd` = wallet result minus "same buys put into SOL that day". `streaks.nightShare` and `weekendShare` use UTC.
A template whose placeholders cannot all be filled (unpriced, "not counted") is dropped from the candidate list.

## Templates (69)

Priority 1 = generic, 2 = notable, 3 = rare or headline. Tone: roast (light teasing), warm, neutral.

### totals

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| totals-zero-1 | no trades at all | `totals.swaps == 0` | No trades in {period}. Your wallet spent the year being very calm. | 3 | warm |
| totals-zero-2 | no trades at all | `totals.swaps == 0` | We looked everywhere and found zero trades. Honestly, that is a strategy. | 3 | warm |
| totals-zero-3 | no trades at all | `totals.swaps == 0` | A quiet {period}. Come back after your first trade, or try an example wallet. | 3 | neutral |
| totals-one-trade | exactly one trade | `totals.swaps == 1` | One trade. One token. Zero chances to overthink it. | 3 | warm |
| totals-tiny-volume | a few trades, under $100 moved | `totals.swaps >= 2 && totals.volumeUsd < 100` | {swaps} trades adding up to {volume}. Small steps, small stakes, good sleep. | 2 | warm |
| totals-huge-volume | over $1M moved | `totals.volumeUsd >= 1000000` | You moved {volume}. That is a lot of trading for one year. | 3 | roast |
| totals-busiest-day | one day with 30+ trades | `busiest.swaps >= 30` | On {busiestDate} you made {busiestSwaps} trades in a single day. We hope you ate lunch. | 2 | roast |
| totals-graduated | 3+ tokens graduated from pump.fun | `pumpfun.graduatedCount >= 3` | {graduated} of your tokens grew up on pump.fun, a meme-coin launch site. You like them young. | 2 | warm |
| totals-pumpswap-era | 10+ tokens traded on pumpswap | `pumpswap.tokenCount >= 10` | {pumpswapTokens} tokens from pump.fun's own exchange. You do not wait for a token to get famous. | 2 | roast |

### pnl

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| pnl-big-profit | ahead by $10K+ | `pnl.totalUsd >= 10000` | Ahead by about {profit} in {period}. That counts what you still hold, so it can move. | 3 | warm |
| pnl-profit | ahead by $25 to $10K | `pnl.totalUsd >= 25 && pnl.totalUsd < 10000` | You are ahead by about {profit}. Not a bad year to be here. | 2 | warm |
| pnl-break-even | within $25 of zero, 5+ trades | `abs(pnl.totalUsd) < 25 && totals.swaps >= 5` | {swaps} trades and the scoreboard says zero. Finishing dead even takes effort. | 2 | roast |
| pnl-loss | behind by $25 to $10K | `pnl.totalUsd <= -25 && pnl.totalUsd > -10000` | Behind by about {loss} on paper. Think of it as tuition, with better stories than school. | 2 | warm |
| pnl-big-loss | behind by $10K+ | `pnl.totalUsd <= -10000` | The year cost about {loss} on paper. Plenty of wallets can say the same. | 3 | warm |
| pnl-unrealized | most of the result is not sold yet | `pnl.unrealizedShare >= 0.6 && abs(pnl.totalUsd) >= 100` | Most of this number is still on paper. It keeps moving until you sell. | 2 | neutral |
| pnl-beat-sol | trades beat holding SOL by $100+ | `pnl.vsSolUsd >= 100` | You beat plain old SOL by about {vsSol}. Your trading earned its keep. | 2 | warm |
| pnl-lost-to-sol | holding SOL would have won by $100+ | `pnl.vsSolUsd <= -100` | Keeping that SOL until each sale would have left you {vsSol} better off. | 2 | roast |

### biggest-win

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| win-big-multiple | best trade grew 10x or more | `win.multiple >= 10` | {multiple} on a single token. You caught a big one. | 3 | warm |
| win-big-usd | best trade made $5K+ | `win.usd >= 5000` | Your best trade made {profit}. Go ahead and screenshot it. | 3 | warm |
| win-quick | in and out within a day, $50+ | `win.usd >= 50 && win.holdDays <= 1` | In and out in under a day, and {profit} richer. Quick hands. | 2 | warm |

### biggest-loss

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| loss-big | toughest trade cost $5K+ | `loss.usd >= 5000` | Your toughest trade cost {loss}. Everyone on this chain has one like it. | 3 | warm |
| loss-small | toughest trade cost under $100 | `loss.exists && loss.usd < 100` | Your worst trade cost just {loss}. That is a very polite worst. | 2 | roast |
| loss-none | no losing trade, 5+ trades | `!loss.exists && totals.swaps >= 5` | No losing trade found. Either very good or very lucky. We will not ask. | 3 | roast |

### counterfactual

Sell-before-the-pump (you sold, it climbed) and the mirror (you bought, it fell). Window is 30 days after the trade.

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| cf-medium | missed $500 to $5K | `counterfactual.missedUsd >= 500 && counterfactual.missedUsd < 5000` | You sold {token} on {saleDate}. {daysEarly} later it hit {multiple}: about {missed} missed. | 2 | roast |
| cf-big | missed $5K+ | `counterfactual.missedUsd >= 5000` | {token} climbed after you sold on {saleDate}: about {missed} left behind. | 3 | warm |
| cf-early | missed $1K+ and peak within a week | `counterfactual.missedUsd >= 1000 && counterfactual.daysEarly <= 7` | You sold {token} {daysEarly} before its peak. You could almost see it from there. | 3 | roast |
| cf-multiple | it rose 10x or more after the sale | `counterfactual.multiple >= 10` | After you sold, {token} went up {multiple}. We checked twice. | 3 | roast |
| cf-near-peak | sold within 2 days of the top | `counterfactual.sellToPeakDays <= 2 && counterfactual.sellToPeakDays >= 0 && counterfactual.sellMultipleOfPeak >= 0.9` | You sold {token} within {days} of its highest price. That is perfect timing. Frame it. | 2 | warm |
| cf-dump-mirror | bought, then fell 50%+ in 30 days | `counterfactual.dumpPct >= 50` | You bought {token} on {buyDate}. Within a month it was down {dropPct}. | 2 | roast |
| cf-dodged | sold before a 50%+ drop, avoided $500+ | `counterfactual.avoidedUsd >= 500 && counterfactual.postSaleDropPct >= 50` | You sold {token} on {saleDate}, then it fell {dropPct}. You dodged about {avoided}. | 2 | warm |
| cf-none | sold tokens we could price, none climbed meaningfully | `counterfactual.sellCount >= 1 && counterfactual.missedUsd < 50` | No "if only I had waited" moments for you. Your timing was clean. | 1 | warm |

### graveyard

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| gy-zero | held 3+ tokens, none dead | `graveyard.touched >= 3 && graveyard.deadCount == 0` | Every token you held is still trading. The graveyard stays empty this year. | 2 | warm |
| gy-one | exactly one dead token | `graveyard.deadCount == 1` | One token in the graveyard: {token}, last active on {deathDate}. A moment of silence. | 2 | warm |
| gy-many | 5+ dead tokens | `graveyard.deadCount >= 5` | {deadCount} tokens you held have stopped trading. Small tokens are hard on everyone. | 2 | warm |
| gy-all-dead | every token touched is dead, 3+ | `graveyard.deadShare == 1 && graveyard.touched >= 3` | Every token you held has since gone quiet. Most meme coins fade. That is the game. | 3 | roast |
| gy-quick | one stopped trading under a week after your first trade of it | `graveyard.shortestLifeDays <= 7` | One token stopped trading {shortLife} after your first trade. Short, bright, memorable. | 2 | roast |
| gy-longest | a dead token kept trading 6+ months after your first trade of it | `graveyard.longestLifeDays >= 180` | One dead token kept trading {longLife} after your first trade. Gone, but not forgotten. | 1 | neutral |

### percentile

"Among active wallets we sampled." Never says the user is bad; the bottom half is framed as being here for the vibes.

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| pct-top1 | top 1% on the best metric | `percentile.bestTopPct <= 1` | Top {topPct}% of {sampleSize} wallets we sampled for {metricLabel}. A very good year. | 3 | warm |
| pct-top1-roast | top 1%, teasing | `percentile.bestTopPct <= 1` | {rank} of the {sampleSize} wallets we sampled, for {metricLabel}. Please stay humble in the group chat. | 3 | roast |
| pct-top10 | top 10% | `percentile.bestTopPct <= 10` | Top {topPct}% for {metricLabel} among {sampleSize} active wallets we sampled. Respect. | 2 | warm |
| pct-top10-roast | top 10%, teasing | `percentile.bestTopPct <= 10` | {rank} for {metricLabel} among the {sampleSize} wallets we sampled. Not the very top, but you can see it from there. | 2 | roast |
| pct-top25 | top 10% to 25% | `percentile.bestTopPct > 10 && percentile.bestTopPct <= 25` | {rank} for {metricLabel} among the {sampleSize} wallets we sampled. Comfortably ahead of the crowd. | 2 | warm |
| pct-top25-roast | top 10% to 25%, teasing | `percentile.bestTopPct > 10 && percentile.bestTopPct <= 25` | {rank} for {metricLabel} among the {sampleSize} wallets we sampled. The podium is close enough to wave at. | 2 | roast |
| pct-upper | ahead of 60% to 75% | `percentile.bestTopPct > 25 && percentile.bestTopPct < 40` | {rank} of the {sampleSize} wallets we sampled, for {metricLabel}. Plenty of company behind you. | 2 | warm |
| pct-upper-roast | ahead of 60% to 75%, teasing | `percentile.bestTopPct > 25 && percentile.bestTopPct < 40` | {rank} of the {sampleSize} wallets we sampled, for {metricLabel}. Comfortably above the middle, politely below the spotlight. | 2 | roast |
| pct-median | middle of the pack | `percentile.bestTopPct >= 40 && percentile.bestTopPct <= 60` | Right in the middle for {metricLabel} among the {sampleSize} wallets we sampled. Perfectly average is rarer than it sounds. | 2 | roast |
| pct-median-warm | middle of the pack, kind | `percentile.bestTopPct >= 40 && percentile.bestTopPct <= 60` | Near the middle for {metricLabel} among the {sampleSize} wallets we sampled. A steady hand. | 2 | warm |
| pct-lower-mid | ahead of 25% to 40% | `percentile.bestTopPct > 60 && percentile.bestTopPct < 75` | {rank} of the {sampleSize} wallets we sampled, for {metricLabel}. Room to climb, and a good view while you do. | 2 | warm |
| pct-lower-mid-roast | ahead of 25% to 40%, teasing | `percentile.bestTopPct > 60 && percentile.bestTopPct < 75` | {rank} of the {sampleSize} wallets we sampled, for {metricLabel}. A little below the middle, a lot above giving up. | 2 | roast |
| pct-bottom | lower half on every metric | `percentile.bestTopPct >= 75` | Lower half for {metricLabel} among {sampleSize} wallets we sampled. Here for the vibes. | 2 | warm |
| pct-bottom-roast | lower half, teasing | `percentile.bestTopPct >= 75` | A quiet corner of the board for {metricLabel} among the {sampleSize} wallets we sampled. Very peaceful down here. | 2 | roast |
| pct-curious | top 10% for tokens tried | `percentile.tokens.topPct <= 10` | You tried more tokens than almost everyone among the {sampleSize} wallets we sampled. Curious by nature. | 2 | warm |

Rank wording: `{rank}` is the slide's own phrase for the same number (`rankText` in `lib/slides/copy.ts`): "Top X%" up to 25,
"Ahead of N%" beyond, so a line and its slide never disagree. Bands by `percentile.bestTopPct`: up to 1, up to 10,
10 to 25, 25 to 40, 40 to 60, 60 to 75, 75 and over; each has one warm and one non-warm line so tone alternation
(Rule 1) always has a candidate. The `percentile` fallbacks below are the neutral last resort, and render only when a real
rank exists.

### streaks

Times use UTC, the world clock, so "night" may be a different hour where you live. The copy says so.

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| st-long | traded 14+ days in a row | `streaks.longestDays >= 14` | {longestStreak} in a row with at least one trade. Rest days are allowed, you know. | 3 | roast |
| st-night | 40%+ of trades between 00:00 and 05:00 UTC | `streaks.nightShare >= 0.4` | {nightPct}% of your trades landed between midnight and 5 am UTC. Night owl energy. | 2 | roast |
| st-few-days | all trading in 5 days or fewer | `totals.activeDays <= 5 && totals.swaps >= 5` | All your trading fit into {activeDays} days. Short bursts, big energy. | 2 | warm |
| st-comeback | a quiet gap of 60+ days, then back | `streaks.longestGapDays >= 60 && streaks.returnedAfterGap` | You went quiet for {gapDays}, then came back. We respect a comeback. | 2 | warm |
| st-steady | traded on 100+ different days | `totals.activeDays >= 100` | You showed up on {activeDays} different days. That is commitment. | 2 | warm |

### airdrops

Airdrops are valued at the price when they landed. Dust below the engine's USD floor never counts.

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| air-zero | no free tokens | `airdrops.count == 0` | No free tokens landed in your wallet this year. Nobody sent you gifts yet. | 1 | warm |
| air-some | 1+ free tokens, under $1K | `airdrops.count >= 1 && airdrops.valueUsd < 1000` | {airdropCount} free tokens showed up, worth about {airdropValue} when they arrived. | 1 | neutral |
| air-big | $1K+ of free tokens | `airdrops.valueUsd >= 1000` | About {airdropValue} in free tokens landed in your wallet, priced the day they arrived. | 3 | warm |
| air-many-small | 10+ free tokens, under $100 total | `airdrops.count >= 10 && airdrops.valueUsd < 100` | {airdropCount} free tokens worth {airdropValue} together. Mostly confetti. | 2 | roast |

### sol-fees

Network fees are the small charge Solana takes for each transaction. Tips are extra payments that move a trade to the front of the line.

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| fee-low | under $10 in fees | `fees.usd < 10` | Only {fees} in network fees all year. You are thrifty. | 1 | warm |
| fee-high | $200+ in fees | `fees.usd >= 200` | {fees} in network fees ({feesSol}). That is a nice dinner, paid in tiny pieces. | 2 | roast |
| fee-failed | 20+ failed transactions that still paid | `fees.failedCount >= 20` | {failed} of your transactions failed and still paid a fee. The chain takes its cut either way. | 2 | roast |
| fee-tips | $50+ of tips to go first | `fees.tipsUsd >= 50` | {tips} went to tips that move your trade to the front of the line. Speed costs money. | 2 | roast |

### closing

| id | when (words) | when (expr) | text | pri | tone |
|---|---|---|---|---|---|
| close-best-win | a best trade of $100+ | `win.usd >= 100` | Your best moment: {profit} on a single trade. Take a bow. | 3 | warm |
| close-year-green | ahead for the year | `pnl.totalUsd > 0` | You are ahead in {period}. Thanks for taking us along for the ride. | 2 | warm |
| close-year-red | behind for the year | `pnl.totalUsd < 0` | {period} was a rough one on paper, and you are still here. That is the whole game. | 2 | warm |
| close-quiet | no trades | `totals.swaps == 0` | A quiet year is a clean slate. See you in the next one. | 3 | warm |

## Safe neutral fallbacks (66, six per slide)

Rendered only when no template above matches. They use no data placeholders except `{period}`, so they can never be
wrong or unpriced. The engine takes the first one whose index matches `hash(address) mod 6`, so a wallet always sees the same line.

| id | slide | text |
|---|---|---|
| fb-totals-1 | totals | Here is how your {period} looked, in plain numbers. |
| fb-totals-2 | totals | Every trade you made, counted and priced. |
| fb-totals-3 | totals | The big picture first, the stories next. |
| fb-totals-4 | totals | Your wallet kept a diary this year. We read it. |
| fb-totals-5 | totals | Numbers do not lie, but they do like to show off. |
| fb-totals-6 | totals | One year, one wallet, a lot of activity on chain. |
| fb-pnl-1 | pnl | This is an estimate of how your trades did, not an exact account. |
| fb-pnl-2 | pnl | Profit or loss, counted the simple way. The method is one tap away. |
| fb-pnl-3 | pnl | Prices move every day, so this number is a snapshot. |
| fb-pnl-4 | pnl | The scoreboard for {period}, with the math shown. |
| fb-pnl-5 | pnl | Wins, losses and everything still unsold, added up. |
| fb-pnl-6 | pnl | Not tax advice, not financial advice, just a fun look back. |
| fb-biggest-win-1 | biggest-win | Your best trade of {period}. |
| fb-biggest-win-2 | biggest-win | The one you would tell friends about. |
| fb-biggest-win-3 | biggest-win | Every year has a highlight. This was yours. |
| fb-biggest-win-4 | biggest-win | A good trade is a good trade. |
| fb-biggest-win-5 | biggest-win | Your top moment, picked by the numbers. |
| fb-biggest-win-6 | biggest-win | Nicely done, whatever the size. |
| fb-biggest-loss-1 | biggest-loss | Your toughest trade of {period}, no judgment. |
| fb-biggest-loss-2 | biggest-loss | Every trader has one. This is yours. |
| fb-biggest-loss-3 | biggest-loss | The one that taught you something. |
| fb-biggest-loss-4 | biggest-loss | Hindsight is free. The lesson was not. |
| fb-biggest-loss-5 | biggest-loss | A rough one, and then you kept going. |
| fb-biggest-loss-6 | biggest-loss | Part of the game, and now part of the story. |
| fb-counterfactual-1 | counterfactual | A look at what happened after you sold. |
| fb-counterfactual-2 | counterfactual | Hindsight is perfect, so go easy on yourself. |
| fb-counterfactual-3 | counterfactual | "What if" moments, checked against real price history. |
| fb-counterfactual-4 | counterfactual | Nobody sells the top. We checked how close you came. |
| fb-counterfactual-5 | counterfactual | Time travel is not allowed, but looking is. |
| fb-counterfactual-6 | counterfactual | Some of these sting, some are funny. Both are fair. |
| fb-graveyard-1 | graveyard | A look at tokens you held that stopped trading. |
| fb-graveyard-2 | graveyard | Most meme tokens fade. This is the honest record. |
| fb-graveyard-3 | graveyard | Each one has a last day. We found it. |
| fb-graveyard-4 | graveyard | Rest in peace to the tokens that did not make it. |
| fb-graveyard-5 | graveyard | Every cemetery has a story. Here is yours. |
| fb-graveyard-6 | graveyard | Tokens come and go. The memories stay. |
| fb-percentile-1 | percentile | How you compare with other active wallets we sampled. |
| fb-percentile-2 | percentile | A friendly ranking, with the sample and method shown. |
| fb-percentile-3 | percentile | Not a contest, but a fun one. |
| fb-percentile-4 | percentile | Ranked against a real group of wallets, not a guess. |
| fb-percentile-5 | percentile | Where you sit in the crowd. |
| fb-percentile-6 | percentile | Your spot on the map of Solana traders. |
| fb-streaks-1 | streaks | When and how often you showed up. |
| fb-streaks-2 | streaks | Your trading rhythm for {period}. |
| fb-streaks-3 | streaks | Some people sprint, some people stroll. |
| fb-streaks-4 | streaks | Your calendar, in trades. |
| fb-streaks-5 | streaks | Habits show up in the data. |
| fb-streaks-6 | streaks | The days that mattered, counted. |
| fb-airdrops-1 | airdrops | Free tokens that arrived in your wallet. |
| fb-airdrops-2 | airdrops | Gifts from the chain, valued on the day they landed. |
| fb-airdrops-3 | airdrops | Free is the best price. |
| fb-airdrops-4 | airdrops | What landed without you asking. |
| fb-airdrops-5 | airdrops | A look at tokens you did not buy. |
| fb-airdrops-6 | airdrops | Surprise deliveries, counted. |
| fb-sol-fees-1 | sol-fees | What the network charged you to trade in {period}. |
| fb-sol-fees-2 | sol-fees | Every transaction pays a tiny fee. Here is the total. |
| fb-sol-fees-3 | sol-fees | The cost of doing business on Solana. |
| fb-sol-fees-4 | sol-fees | Small fees add up. We added them. |
| fb-sol-fees-5 | sol-fees | Fees paid in SOL, shown in dollars too. |
| fb-sol-fees-6 | sol-fees | The toll for every trip. |
| fb-closing-1 | closing | That is your {period} on Solana. |
| fb-closing-2 | closing | Thanks for taking a look back with us. |
| fb-closing-3 | closing | One year down. On to the next. |
| fb-closing-4 | closing | The numbers are in. The stories are yours. |
| fb-closing-5 | closing | A year of trades, wrapped up. |
| fb-closing-6 | closing | Share it or keep it. Both are good. |

Slides without their own pool: `intro` and `share-card` have no punchline of their own (the card reuses the best one);
`busiest-day` draws from `totals-busiest-day` and `streaks`; `sol-story` draws from the `pnl-*-sol` templates and uses
`fb-pnl-*` when none match; `airdrops-and-fees` shows the `airdrops` and `sol-fees` pools side by side.

## Rules

1. **Tone alternation.** No two punchlines on consecutive slides share a tone. The engine builds the deck in order; if the
   top eligible template for slide N has the same tone as slide N-1, it takes the highest-priority eligible template of
   a different tone. If none exists, the slide takes a neutral fallback. Neutral never counts as a clash with neutral
   when the earlier neutral was itself a fallback.
2. **Share card best moment.** The card uses the wallet's single best moment by default: the eligible template with
   tone `warm` and the highest priority among `win-*`, `pnl-big-profit`, `pnl-profit`, `cf-near-peak`, `cf-dodged`,
   `pct-top1`, `pct-top10`, `st-long`, `air-big`, `close-best-win`. The user can pick any other slide's punchline
   instead, from a short list of the slides' punchlines.
3. **Win bigger than loss.** A loss punchline (`loss-*`, `pnl-loss`, `pnl-big-loss`, `cf-medium`, `cf-big`, `cf-early`,
   `cf-multiple`, `cf-dump-mirror`, `close-year-red`) is never the headline of the share card when a win exists, and if
   the card carries a second line, a loss figure shown on it is never larger than the win figure. If it would be, the
   loss line is dropped, not shrunk.
4. **Suppress, never soften.** A template whose inputs are unpriced or "not counted" is removed from the candidate list.
   We do not rewrite it into vaguer wording.
5. **Roasts stay gentle.** Roast templates tease the situation, never the person. No profanity, no slurs, no shaming of a
   loss, no "you should have". Nothing reads as financial advice: no "buy", "hold", "sell next time", no predictions.
6. **No token names in templates.** Token names are always the placeholders `{token}` or `{topToken}`. The same goes for
   any dollar amount, date or count.
7. **Plain language.** Money is always "profit", "loss" or "ahead/behind", never jargon. Any term a judge would have to
   look up is explained once in the same sentence or the slide sub-line.
8. **Determinism.** Same wallet, same data, same lines. Ties on priority and magnitude fall to `hash(address)`.
9. **Provenance.** Every rendered punchline carries a drawer entry naming the metric id, the numbers it used and the
   source (see `slides-copy.md` for the drawer wording).
10. **UTC in words.** Any template about time of day or weekday says "UTC, the world clock" at least once on the slide.
11. **Zero-activity wallets** get totals-zero-*, close-quiet and the fallbacks; every other slide is skipped, not shown empty.
12. **No punchline contradicts its slide.** `cf-none` (the "No if-only-I-had-waited moments" line) is not eligible when `pnl.vsSolUsd < 0`,
    because the same slide then shows that holding SOL would have earned more. Without a SOL comparison it stays eligible. `counterfactual.sellCount` counts only sales we could price (`priced: true`), so a wallet whose sales all lack price history never gets "your timing was clean".
13. **No repeated sale.** On the What if slide, a counterfactual punchline that names the token and restates the sale the hero already shows (same token, same sale) is dropped. Punchlines that do not name a sale (`cf-none`, the SOL lines) stay. Other slides and the card are unchanged.
