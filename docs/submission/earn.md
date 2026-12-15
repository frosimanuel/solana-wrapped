# Superteam Earn submission: Solana Wrapped

Copy for the Earn form, Long Tail: a CoinGecko API Hackathon on Solana, Consumer Apps track. Deadline
**2026-12-15 23:59 UTC**. Every claim below was checked on the live app on 2026-12-15 (production at the deploy of
`main` 1e69eb0). If a line here stops being true in the app, delete it from the form; do not soften it.

The form's real field names and character limits are not recorded yet (`docs/WAITING-ON-CUBE.md`, "Open the Earn
submit form once"). Paste by meaning, and use the short version when a field is tight.

## 1. Title

1. **Solana Wrapped: your 2026, with receipts** (recommended). It names the product and the thing that sets it
   apart, and it is the line on the landing ("Your year, with receipts").
2. Solana Wrapped: the sale that still stings
3. Solana Wrapped: not another Wrapped

Why the first: a judge who has seen five Wrapped entries needs the difference in the title. "With receipts" is
both the joke and the feature (a downloadable file where each number names its source).

## 2. One-line pitch

Paste any Solana address and get your 2026 as a short deck: the sale that cost you, the tokens that stopped trading
and the day they did, priced day by day with CoinGecko, and yours to download as a receipt that names the source of
every number.

## 3. Description (60 words, for the listing)

Paste any Solana wallet and see your 2026 as a short deck: trades, your busiest day, best and toughest trade, the
tokens that stopped trading and the last day each had real volume, and any sale you made too early. Every dollar is
a CoinGecko daily price. Download the whole year as a receipt file that names each number's source.

## 4. Longer description (if the form has a free-text field)

**What it is.** A year in review for any Solana wallet, calendar 2026 in UTC. Paste an address (read-only, no
sign-up) or press "Connect wallet". The deck picks only the screens your data can honestly fill.

**Try this first.** The example wallet mihao (`5FZf…ftiJ`) opens instantly, with no keys and no wait:
https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ

It opens on a real sale: this wallet sold $864 of MIHAO on November 10, five days before it rose another 12x, and
that left **$9,672** behind. Then 640 trades and $68,315 moved, its busiest day (94 trades on November 1), SOL's
year, the best trade (14x on MIHAO), a graveyard where 3 of its 25 most traded tokens stopped trading (PLTR, CHIMP
and MANDO), each with a date, and a share card. The report covers January 1 to November 13 because this wallet passes our 5,000-transaction
cap, and the first data screen says so.

**What makes it more than a Wrapped.**
- **The receipt.** Every finished report downloads as one file, Markdown for people and JSON for programs:
  `/api/receipt/<address>?format=md|json`, or the receipt page `/w/<address>/receipt` (also in Spanish,
  `?lang=es`). Every amount names the report field it came from, each screen names its method and endpoint, and the
  file ends with what it could not see (here: the 5,000-transaction cap, 60 of 161 tokens priced). The JSON follows
  a published, versioned schema (`/schema/receipt.v1.json`), and `/llms.txt` tells an AI agent how to read it.
- **Head to head.** Two wallets, eight rounds, same rules and same prices:
  https://solana-wrapped-rosy.vercel.app/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND
- **The Autopsy** (`/autopsy`). When tokens stopped trading, by one stated rule: the last day with at least $100 of
  volume in CoinGecko's daily candles, once 30 quiet days follow. 12 tokens, found through our 4 demo wallets and
  saved CoinGecko candles, with the data as JSON and its schema. It says plainly that it is far too small to say how
  often Solana tokens die.

**How CoinGecko is used.** CoinGecko is the source of every price and every death date: token OHLCV by day for the
price on each trade day, the 30 days after a sale and the last day with real volume; token info for names and
pump.fun graduation; on-chain simple price for what you still hold; `coins/solana/market_chart/range` for SOL's
year. Each slide carries "Powered by CoinGecko API" and a Method drawer naming its endpoint, window and cost-basis
method (moving average).

**How Solana is used.** Paste any Solana address, read-only, or connect a wallet through Wallet Standard
(`@solana/kit`). The wallet's 2026 transactions are read from Solana mainnet through Helius; CoinGecko prices them.
Why both APIs, with measured coverage, is in `docs/research/why-both.md`.

**Honest limits.** Daily prices, not swap prices. Busy wallets end at 5,000 transactions, oldest first. No rank is
shown: our wallet sample (59) is below the 100 we require. A new wallet takes about a minute (47 s in our check).

## 5. What is new since Dec 1 (required by the rules)

Solana Wrapped is a new project, not an existing one with a feature added. All of it was built during the build
window:

- The first commit is dated **2026-12-01** ("Initialize Solana Wrapped: docs, agents, CoinGecko tooling and
  research"); every commit on `main` is dated inside the window and visible on GitHub.
- Nothing was carried over from earlier projects. The one thing taken from another project on the same machine is
  the list of library versions (decision D-007), chosen because that set installs cleanly. No code came with it.
- Built in the window, and live: the deck and its screens (what-if sale, graveyard with death dates, best and
  toughest trade, SOL's year, your type, share card), the downloadable receipt with its versioned JSON Schema and
  `llms.txt`, the receipt page in English and Spanish, head to head, the Autopsy, the books page (swap counts and
  dead tokens per token), the four baked demo wallets that open with no keys, and the README that runs it from a
  fresh clone.

## 6. Track, tags, links

- **Track:** Consumer Apps (Long Tail: a CoinGecko API Hackathon on Solana).
- **Tags:** Solana, CoinGecko API, consumer, year in review, Wrapped, memecoins, pump.fun, on-chain data,
  Next.js.
- **Live app:** https://solana-wrapped-rosy.vercel.app
- **Example wallet (opens instantly):** https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ
- **Receipt page:** https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt
- **Head to head:** https://solana-wrapped-rosy.vercel.app/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND
- **The Autopsy:** https://solana-wrapped-rosy.vercel.app/autopsy
- **Repo (public, MIT):** https://github.com/frosimanuel/solana-wrapped
- **Demo video:** `<VIDEO LINK, unlisted, under 3:00>` (fill before submitting; the README's `**Demo:** <link>` line takes the same link)
- **File format:** receipt JSON Schema https://solana-wrapped-rosy.vercel.app/schema/receipt.v1.json, spec
  https://github.com/frosimanuel/solana-wrapped/blob/main/docs/specs/receipt-v1.md, agent notes
  https://solana-wrapped-rosy.vercel.app/llms.txt. Token deaths: https://solana-wrapped-rosy.vercel.app/data/token-deaths.v1.json
  and its schema `/data/token-deaths.v1.schema.json`.

## 7. Not claimed, on purpose

These exist in the code or the docs but are not shown working in the live app, so they stay out of the form:

- **A rank or percentile.** The screen is hidden (sample of 59, floor 100). The GitHub repo description no longer
  mentions it (changed 2026-12-15, checklist item 8).
- **"Your books" with buys, sells and profit per token.** `/w/<address>/books` is live, but on all four baked wallets
  those columns are dashes (the saved reports keep only headline tokens and swap counts). Do not show it as a
  ledger, in the form or the video.
- **The devnet mint.** Built and unit-tested, never recorded end to end on devnet. Claim it only after a recorded
  mint with an Explorer link.
- **mihao against holding SOL.** `/vs` shows a "+$9,533 against holding SOL" round for mihao, while mihao's receipt
  leaves that comparison out (its trades stop on November 13, the comparison is valued on December 4). Do not quote
  that number.

## 8. Pre-submit checklist

Run in this order. Each item has a check you can see.

1. **Video uploaded, unlisted link works.** Under 3:00. The link opens logged out, in a private window, and on a
   phone; the burned-in English captions survived the platform's re-encode.
2. **The video shows only what the live app shows.** Drop shots 13–15 of `docs/plans/demo-video-v5.md` ("your
   books": the mihao table is all dashes) and do not quote mihao's vs-SOL round. The graveyard is PLTR, CHIMP and
   MANDO, 3 of 25; never name DOOD as dead (risk 3). Every number on screen matches this file.
3. **README up to date on `main` and deployed.** The `**Demo:** <link>` line at the top of the README filled with
   the video link, `git status -sb` shows nothing ahead, and the Vercel deployment for that hash is Ready.
4. **README runs clean from a fresh clone, with no keys.** `git clone`, `pnpm install`, `cp .env.example .env`,
   `pnpm dev`; the four baked wallets, their receipts, `/vs`, `/autopsy` and `/w/<mihao>/books` answer 200.
   Done on 2026-12-15 at 845b32b on Node 22.23.5 (the README says 24; 22 also works).
5. **Honesty suite green on the final deploy.** `pnpm smoke:prod`, `pnpm check:prod-honesty` and
   `pnpm check:receipt`, each exit 0, with the `pwd`, branch and commit of the same run.
6. **Demo wallets answer on production with no provider calls.** `/w/<address>` and
   `/api/receipt/<address>?format=json` for all four baked wallets (5FZf, FKey, 28K7, HfzG), plus the sample match on
   `/vs`.
7. **No key anywhere.** `bash scripts/secret-scan.sh` clean on the submitted commit; `git ls-files .env` prints
   nothing; `.env.example` holds names only.
8. **Repo metadata matches the app.** Done 2026-12-15: the GitHub description no longer says "real percentile"; it
   now reads "Not another 2026 Wrapped: a year in review for any Solana wallet, with receipts. Every dollar priced
   with the CoinGecko API, the whole year as a file any AI can read. Long Tail hackathon, Consumer Apps." Check with
   `gh repo view frosimanuel/solana-wrapped --json description`. The homepage URL is already set.
9. **A wallet the app has never seen still works, and so does Connect.** Paste one new address on production and
   reach its deck (47 s in today's check), and confirm the CoinGecko daily breaker has headroom for judging week.
   Press "Connect wallet" with Phantom on desktop and see the address appear; if it fails, keep "paste" as the only
   way in the form.
10. **Form submitted with a buffer.** Fields pasted from sections 1–6 of this file, limits checked, submitted by
    20:00 UTC (four hours before the deadline), confirmation page screenshotted into `docs/media/`.

## 9. Risk list: five things that could cost us the win

Ranked by how likely each is to cost points, times how many points. Each has a mitigation that fits in 15 minutes.

1. **No demo video on deadline day.** The video is half of the design criterion, and a missing link reads as an
   unfinished entry next to forty that have one. *Mitigation (15 min):* if the v5 cut is not done by 18:00 UTC,
   record one 2-minute screen take of the live app instead: landing, paste mihao, five deck screens, the receipt
   page, the schema, `/autopsy`. Captions only, no voice. Upload unlisted and put the link in the README and the form.
   Replace it later only if the rules allow edits.
2. **A claim the judge can contradict in the app.** One remains: `/vs` shows a vs-SOL figure for mihao that mihao's own receipt
   declines to give. A third, the v5 video narrating "what you bought, what you sold, the profit" over a books table
   of dashes, is cut: shots 13–15 are marked CUT in `docs/plans/demo-video-v5.md`. The rules disqualify fabricated
   results, and a judge who finds one stops trusting the rest. *Mitigation (15 min):* run the `gh repo edit` in
   checklist item 8 (done 2026-12-15: the description no longer promises a percentile), record without shots 13–15,
   and submit only the claims in this file.
3. **The graveyard disowned one of its own dead tokens.** mihao's graveyard screen and share card listed DOOD as dead
   (CoinGecko death date May 3), yet mihao sold about $3,300 of it on May 5, and `/autopsy` leaves DOOD out for
   exactly that reason ("traded by a demo wallet after its death date"). The graveyard is our most CoinGecko-specific
   feature, and a CoinGecko judge is the one most likely to cross-check it. *Fixed and live (D-090, PR #23, `main`
   fd86b2f, Vercel Ready; checked on production 2026-12-15):* the deck applies the Autopsy's exclusion, so mihao's
   graveyard reads 3 of 25 (PLTR, CHIMP, MANDO), the card says "3 dead tokens", and the receipt has no graveyard row
   for DOOD; the README's "Honesty and provenance" says so. Name PLTR, CHIMP and MANDO in the video and the form,
   never DOOD.
4. **A judge pastes their own busy wallet and gets a short or empty year.** The 5,000-transaction cap reads oldest
   first. A busy wallet ends early: in today's check, a wallet active this month came back as "January 1 to
   March 16" with no swaps. A tripped daily breaker would stop new wallets entirely. *Mitigation (15 min):* lead the
   form and the README with the four baked wallets (instant, no keys); confirm on production that the breaker has
   room for the week; keep the first-screen line "Covers January 1 to …" that already explains the cut.
5. **A judge cannot find the best surfaces.** `/w/<address>/receipt`, `/autopsy` and the books page are not linked
   from the landing. New wallets need two keys, and a free Helius key is untested. *Mitigation (done):* the README's
   first 60 lines now hold the live link, the demo line, the four no-key wallets with what each shows, a table of
   every surface (deck, receipt page, books, receipt download, schema, `llms.txt`, head to head, `/autopsy`) and the
   three run commands.
