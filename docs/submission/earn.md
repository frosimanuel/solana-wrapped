# Superteam Earn submission: Solwrap

Copy for the Earn form, Long Tail: a CoinGecko API Hackathon on Solana, Consumer Apps track. Deadline
**2026-12-15 23:59 UTC**. Wave 3 (2026-12-15): every claim below was checked on production
(https://solwrap.chaosorder.dev, `main` a678c18), except two wave 4 pages that ship with this release: the export page
`/w/<address>/export` with its CSV and "Download everything" (lane export) and `/why` (lane why-page). Check both
answer 200 on the final deploy before pasting. If
a line here stops being true in the app, delete it from the form; do not soften it.

The form's real field names and character limits are not recorded yet (`docs/WAITING-ON-CUBE.md`, "Open the Earn
submit form once"). Paste by meaning, and use the short version when a field is tight.

Positioning (cube, wave 4, 2026-12-15 20:58 UTC, `/home/dev/briefs/w4-position.md`): everyone is building a 2026
Wrapped; we are not. **Solwrap is the data layer under a Solana wallet's trading year: Helius × CoinGecko, joined, and
yours to take out.** Order everywhere: the kicker "Not another 2026 Wrapped.", the headline "Your Solana trades,
priced. All of it yours.", the join (Helius for what the wallet did, CoinGecko for what it was worth), then what you
take out. The deck, and its finding (the sale that cost the most), is the proof, not the pitch.

## 1. Title

1. **Solwrap: not another 2026 Wrapped. Your Solana trades, priced, and yours to take.** (recommended)
2. Solwrap: your Solana trades, priced. All of it yours.
3. Solwrap: not another 2026 Wrapped

## 2. One-line pitch

Not another 2026 Wrapped: Solwrap joins Helius (what a Solana wallet did) with the CoinGecko API (what each token was
worth every day, long tail included) and hands you the whole priced year to take anywhere.

## 3. Description (60 words, for the listing)

Not another 2026 Wrapped. Your Solana trades, priced, and yours. Helius shows what a wallet did; CoinGecko shows
what each token was worth every day, long tail included, and when it died. Joined: what your sales cost, every dead
token dated. Take it all out: receipt, ledger, CSV, schema, an MCP server any AI can query.

## 4. Longer description (if the form has a free-text field)

**Not another 2026 Wrapped. Your Solana trades, priced. All of it yours.** Everyone is building a 2026 Wrapped.
Solwrap is the data layer under a Solana wallet's trading year (calendar 2026, UTC). Paste an address or a `name.sns`
(read-only, no sign-up) or press "Connect wallet".

**Helius × CoinGecko, joined.** Helius tells us what the wallet did: every swap, token, amount and time. CoinGecko
tells us what each token was worth every day before and after, long-tail pump.fun coins included through its onchain
token and pool OHLCV, and the day each one died. Neither API alone can say what your sales cost you, how you did
against just holding SOL, or when your tokens died. Joined, they can.

**Take it all out.** The product is the data. One page per wallet, `/w/<address>/export`, lists every file with what
it holds, and "Download everything" bundles them in one zip:
- *Receipt* (Markdown or JSON): every number the deck states, next to its source endpoint, method and window, then
  what the report could not see.
- *Books*: a JSON ledger and a CSV. Per token: swaps, volume, first and last activity, death date. Per day: swaps and
  SOL's price. The year against just holding SOL. On the eight baked wallets the saved report kept counts and volume,
  not per-swap amounts, so neither file shows what was paid or profit per token.
- *A published schema* (https://solwrap.chaosorder.dev/schema/receipt.v1.json) and *llms.txt* (https://solwrap.chaosorder.dev/llms.txt) so any tool can read them.
- *An MCP server any AI can query*: `claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp`. Real, unedited Claude
  sessions about mihao's year: https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/ask

What Solwrap is and why it is not another Wrapped, on one page: https://solwrap.chaosorder.dev/why

**The proof: the deck.** The deck is one view of that data, and it still opens on the finding. The example wallet
mihao (`5FZf…ftiJ`) opens instantly, with no keys and no wait:
https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ

1. **The sale that cost it the most, with its chart.** After one quick guess, the deck shows that this wallet sold
   $864 of MIHAO on November 10, 5 days before it rose another 12x, and left **$9,672** behind. The chart under it is
   MIHAO's daily closes from the CoinGecko onchain API, from the sale to the peak on November 15.
2. **The tokens that died, with their dates.** 3 of its 25 most traded tokens stopped trading: PLTR (September 10,
   after 190 days), CHIMP (October 1, after 149) and MANDO (November 4, after 2).
3. **Head to head.** Two wallets, up to 8 rounds, same rules and same prices, with a score to send:
   https://solwrap.chaosorder.dev/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND

Then the rest of the year (640 trades, $68,315 moved, 94 trades on its busiest day, a 14x best trade), its type and
a share card that leads with the $9,672. The report covers January 1 to November 13 because this wallet passes our
5,000-transaction cap, and the deck says so. Seven more real wallets open the same way, among them a 2,677-trade year
that sold ZCAT 6 days before it went 1067x ($887,043 left behind).

**How CoinGecko is used: the long tail.** Most tokens in these wallets are pump.fun launches and short-lived meme
coins, often with no CoinGecko coin page. The app never needs one: every token is priced and dated by its mint from
CoinGecko's onchain OHLCV (daily candles), with the launch pool's candles for the days before a pump.fun token
graduated. That gives every trade's value, every sale looked at again, the What if chart (drawn only when its own
closes reproduce the stated peak and multiple, enforced by a test) and every graveyard death date (the last day
with $100 of volume). SOL's year is `coins/solana/market_chart/range`. Honest limits, shown in the app: a wallet
prices at most 60 tokens (mihao: 60 of 161), history stops at 5,000 transactions, prices are daily closes. Each
screen carries "Powered by CoinGecko API" and a Method drawer naming its endpoint, window and cost-basis method.

**How Solana is used.** Paste any address or `name.sns` (SNS read over plain RPC), or connect a wallet through
Wallet Standard (`@solana/kit`). The wallet's 2026 transactions are read from Solana mainnet through Helius, and
CoinGecko prices them. Why both APIs, with measured coverage, is in `docs/research/why-both.md`. Optional: mint your
card as a Metaplex Core asset on **devnet**, recorded end to end from the live site on 2026-12-15
(https://explorer.solana.com/address/HAgixuVgw4A7V55Aa3mVbVg4P361Ce2ULX2UNsydFzek?cluster=devnet).

**More from the same data.** Every view below reads the same joined year.
- *Ask any AI about it.* One command, `claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp`,
  connects Claude to a read-only MCP server. Ask why mihao's year stops on November 13 and the receipt it hands over
  answers with its field: "we stop reading a wallet at 5,000 transactions (`truncated`)". No MCP? Download the
  receipt and paste it into any assistant with a one-line prompt.
- *Duel a friend.* mihao against FKey ends 5 rounds to 1 (one round: $9,672 left on the table against $0), and
  the score goes out with "Send the duel" or on X.
- *The receipt, with every source.* `/w/<address>/receipt` (also in Spanish) puts each figure next to its source,
  method and window: the $9,672 is `extras.counterfactuals[41].missedUsd`, priced from CoinGecko onchain OHLCV. It
  ends with what the report could not see and the CoinGecko and Helius endpoints used, and downloads as Markdown or
  JSON with a versioned schema that `/llms.txt` explains to AI agents.
- *Your books.* `/w/<address>/books`: the most traded tokens (mihao: MIHAO, 50 swaps, $12,565 moved) and the
  graveyard with first-traded and death dates, with a JSON ledger to download.

The Autopsy (`/autopsy`) lists 12 tokens that stopped trading under one stated rule.

**Honest limits.** Daily prices, not swap prices. Busy wallets end at 5,000 transactions, oldest first. No rank is
shown: our wallet sample (59) is below the 100 we require.

## 4b. Judges' quick tour (five minutes, no keys)

0. **The data.** Open mihao's export page, https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/export: every file, what it holds, and
   "Download everything". Then skim https://solwrap.chaosorder.dev/why.
1. **The proof.** Open mihao's deck: https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ. Answer the quick guess; the next screen is the $9,672 sale with
   MIHAO's daily closes, then the graveyard (PLTR, CHIMP, MANDO, with dates). One tap moves on.
2. **Ask an AI about it.** Run `claude mcp add --transport http solana-wrapped https://solwrap.chaosorder.dev/api/mcp` and ask Claude
   "Why does 5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ's 2026 stop on November 13?" Or download
   https://solwrap.chaosorder.dev/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ and paste it into any assistant.
3. **Check a number.** The receipt page, https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt, shows where each figure came from.
4. **Duel.** https://solwrap.chaosorder.dev/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND (5 rounds to 1), or the heavyweights
   https://solwrap.chaosorder.dev/vs/6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe/3YNcxtK6X1yfRRtrvXNeUgit2dNLg3qziWn6ikSrBB3N (5 rounds to 2: a 167x best trade against 1.7x).
5. **The books.** https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/books, with the JSON ledger.
6. **Your own wallet.** Paste any address or `name.sns` on the landing. A wallet the app has never seen takes about a
   minute; "Surprise me" opens a sample wallet instantly.

## 5. What is new since Dec 1 (required by the rules)

Solwrap (repository `solana-wrapped`) is a new project, not an existing one with a feature added. All of it was built during the build
window:

- The first commit is dated **2026-12-01** ("Initialize Solana Wrapped: docs, agents, CoinGecko tooling and
  research"); every commit on `main` is dated inside the window and visible on GitHub.
- Nothing was carried over from earlier projects. The one thing taken from another project on the same machine is
  the list of library versions (decision D-007), chosen because that set installs cleanly. No code came with it.
- Built in the window, and live: the deck and its screens (what-if sale, graveyard with death dates, best and
  toughest trade, SOL's year, your type, share card), the downloadable receipt with its versioned JSON Schema and
  `llms.txt`, the receipt page in English and Spanish, head to head, the Autopsy, the books page (swap counts and
  dead tokens per token), the What if chart from daily closes, wallet names (`name.sns`), the devnet mint, the MCP
  server, the eight baked demo wallets that open with no keys, and the README that runs it from a fresh clone.

## 6. Track, tags, links

- **Track:** Consumer Apps (Long Tail: a CoinGecko API Hackathon on Solana).
- **Tags:** Solana, CoinGecko API, Helius, consumer, data export, MCP, memecoins, pump.fun, on-chain data,
  Next.js.
- **Live app:** https://solwrap.chaosorder.dev (also https://solana-wrapped-rosy.vercel.app)
- **Take it all out (example):** https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/export
- **Why it is not another Wrapped:** https://solwrap.chaosorder.dev/why
- **Example wallet (opens instantly):** https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ
- **Receipt page:** https://solwrap.chaosorder.dev/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/receipt
- **Head to head:** https://solwrap.chaosorder.dev/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND
- **The Autopsy:** https://solwrap.chaosorder.dev/autopsy
- **Repo (public, MIT):** https://github.com/frosimanuel/solana-wrapped
- **Demo video:** `<VIDEO LINK, unlisted, under 3:00>` (fill before submitting; the README's `**Demo:** <link>` line takes the same link)
- **File format:** receipt JSON Schema https://solwrap.chaosorder.dev/schema/receipt.v1.json, spec
  https://github.com/frosimanuel/solana-wrapped/blob/main/docs/specs/receipt-v1.md, agent notes
  https://solwrap.chaosorder.dev/llms.txt. Token deaths: https://solwrap.chaosorder.dev/data/token-deaths.v1.json
  and its schema `/data/token-deaths.v1.schema.json`.

## 7. Not claimed, on purpose

These exist in the code or the docs but are not shown working in the live app, so they stay out of the form:

- **A rank or percentile.** The screen is hidden (sample of 59, floor 100). The GitHub repo description no longer
  mentions it (changed 2026-12-15, checklist item 8).
- **"Your books" with buys, sells and profit per token.** `/w/<address>/books` is live and shows swap counts,
  volume and death dates, but on all eight baked wallets it says it cannot show what was paid, got back or held (the
  saved reports keep no per-swap price). Claim the counts, the graveyard and the ledger download, never profit per
  token.
- **The devnet mint on a real phone wallet.** Recorded end to end on devnet from the live site on 2026-12-15 (asset
  `HAgi…Fzek`), but the signer was a test Wallet Standard wallet in an automated browser. Say "devnet", never
  "mainnet", and do not claim it was signed in Phantom.
- **mihao against holding SOL.** mihao's receipt leaves that comparison out (its trades stop on November 13, the
  comparison is valued on December 4), and on production `/vs` now leaves the round out too for mihao against FKey.
  Do not quote a vs-SOL figure for mihao.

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
   `pnpm dev`; the eight baked wallets, their receipts, `/vs`, `/autopsy` and `/w/<mihao>/books` answer 200.
   Done on 2026-12-15 at 845b32b on Node 22.23.5 (the README says 24; 22 also works).
5. **Honesty suite green on the final deploy.** `pnpm smoke:prod`, `pnpm check:prod-honesty` and
   `pnpm check:receipt`, each exit 0, with the `pwd`, branch and commit of the same run.
6. **Demo wallets answer on production with no provider calls.** `/w/<address>` and
   `/api/receipt/<address>?format=json` for all eight baked wallets (5FZf, FKey, 28K7, HfzG, 6rq8, 3YNc, HEHu, 5anm), plus the sample match on
   `/vs`.
7. **No key anywhere.** `bash scripts/secret-scan.sh` clean on the submitted commit; `git ls-files .env` prints
   nothing; `.env.example` holds names only.
8. **Repo metadata matches the app.** Done 2026-12-15: the GitHub description no longer promises a percentile; it
   now reads (pass 2, leading with the finding) "Not another 2026 Wrapped. Find the sale that cost you the most, and every token you held that died, with the day it did. Any Solana wallet, every dollar priced with the CoinGecko API. Long Tail hackathon, Consumer Apps." Check with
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
   form and the README with the eight baked wallets (instant, no keys); confirm on production that the breaker has
   room for the week; keep the first-screen line "Covers January 1 to …" that already explains the cut.
5. **A judge cannot find the best surfaces.** `/w/<address>/receipt`, `/autopsy` and the books page are not linked
   from the landing. New wallets need two keys, and a free Helius key is untested. *Mitigation (done):* the README's
   first 60 lines now hold the live link, the demo line, the eight no-key wallets with what each shows, a table of
   every surface (deck, receipt page, books, receipt download, schema, `llms.txt`, head to head, `/autopsy`) and the
   three run commands.
