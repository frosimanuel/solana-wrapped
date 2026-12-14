# Submission draft: Solana Wrapped

Status: v2, 2026-12-14. Section 0 is the paste-ready text for the form. Sections 1 to 5 are the v1 drafts of
2026-12-02, kept for their sources and checklist; where they differ from section 0, section 0 wins.
Entry: Long Tail, a CoinGecko API Hackathon on Solana (CoinGecko API x Superteam Earn), Consumer Apps track.
Deadline: Dec 15 23:59 UTC (20:59 in Buenos Aires).

## 0. Paste-ready text (v2, 2026-12-14)

Every claim below matches the README and the live app (build b59e4e7) as of Dec 14. No tags to strip,
no em dashes, no emoji. The real form fields are behind the Earn login, so map these onto whatever it asks.

**Project name**

```
Solana Wrapped
```

**Track:** Consumer Apps (Long Tail: Consumer Apps with CoinGecko Data)

**One-liner** (119 characters)

```
A year in review for any Solana wallet: best and worst trades, the tokens that died, and a friend to beat head to head.
```

**Description** (285 words, the default limit is 300)

```
Solana Wrapped is a year in review for any Solana wallet. Paste an address, or connect a wallet, and your 2026 plays as a short deck of slides instead of a table. No account, no payment.

You see your trades and active days, your best and toughest trade, whether you beat just holding SOL, and the long tail most tools skip: the small tokens you traded that stopped trading, with the last day each one had real volume. When your year has one, a slide replays the sale you regret, like selling five days before a token went 12x. The deck ends on your type and a share card.

Then it gets social. Head to head puts two wallets side by side for eight rounds, with an award for each round's winner, a roast for the other side ("Biggest Fumble"), and a share image of the score. Every deck ends with "Challenge a friend". You can also keep your card: one tap mints it as a Metaplex Core asset on Solana devnet, signed by your own wallet. The app never holds a key.

Every number can be checked. Each slide has a note that names the data source, the rule and the dates, and an approximate figure says so.

CoinGecko drives the data: onchain daily OHLCV for every token you traded, including long-tail mints with no coin page; the date each dead token stopped trading; token info and pump.fun graduation; current prices of what you hold; and SOL's whole year from market_chart/range. Helius supplies the transaction list. Why both is measured in docs/research/why-both.md.

Try it: open the link and press an example wallet, or watch the sample match on /vs. Built from Dec 1 2026.
```

**Links**

| Field | Value |
|---|---|
| Live app | https://solana-wrapped-rosy.vercel.app |
| GitHub repo | https://github.com/frosimanuel/solana-wrapped (must be public before submitting) |
| Demo video | VIDEO_URL (unlisted YouTube, Loom or X, under 3:00; script in `docs/plans/demo-video-v4.md`) |
| Sample match | https://solana-wrapped-rosy.vercel.app/vs/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND |
| Example wallet | https://solana-wrapped-rosy.vercel.app/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ |

**If the form asks "How is CoinGecko used" or "How is Solana used"**, point to the README sections of the same
names; both are current as of Dec 14.

**Before pressing Submit**

1. The repo is public and the README opens signed out.
2. The video plays signed out and VIDEO_URL is replaced in the form and in the README's "Demo video" section.
3. Nothing in the text claims a rank or percentile (the slide is hidden) or a mainnet mint (devnet only).
4. The submitting account belongs to the person who owns the entry.

## How to read this file

- Every claim carries a tag: **(true today)** means checked in `docs/research/judge-review.md` (2026-12-02) or in the
  code and fixtures named there; **(by Dec N)** means a build or fix that is planned, with its date. The judge
  sees the finished text on Dec 15, so each "by" tag must be re-checked on Dec 14 (checklist below). If a
  "by" claim is not true on Dec 14, delete the sentence. Do not soften it into something vague.
- Tags are for us. Strip them before pasting into the form:

  ```bash
  sed -E 's/ \((true today|by Dec [0-9]+)\)//g' draft.txt
  ```

- Word and character counts below are of the stripped text (checked with `wc`).
- `CONTEXT.md` does not list the Earn form fields, and `docs/research/attribution-and-submission.md` says the
  real form is behind a login (UNVERIFIED). What the listing says to submit is: a live app link, a public repo,
  a video up to 3 minutes (YouTube, Loom or X, viewable by anyone with the link), a README with setup,
  `.env.example`, "How Coingecko API is used", "How Solana is used" and two to four screenshots. No length
  limits are stated anywhere, so the defaults apply: one-liner under 120 characters, description under 300 words.
  Cube opens the form once, copies the real field names and limits into section 1, and we re-fit if they differ.
- Words never used: "first Wrapped", the name of the music app, superlatives like "best" or "only" about the
  product. Soken Wrapped exists (`CONTEXT.md:55`); we pitch depth, not priority.

## 1. The form, field by field

| Field | Draft answer | Limit | Status |
|---|---|---|---|
| Project name | Solana Wrapped | none given | final |
| One-liner | Variant B (section 2) | under 120 characters (default) | chosen, see below |
| Description | Variant 2A for the form (consumer judge reads it first); 2B goes in the repo and the video description | under 300 words (default) | chosen, see below |
| Track | Consumer Apps (Long Tail: Consumer Apps with CoinGecko Data) | pick one | final |
| Live app | https://solana-wrapped-rosy.vercel.app (open alias only; D-022 bans per-deployment URLs) | URL | final, checklist item 1 |
| GitHub repo | https://github.com/frosimanuel/solana-wrapped (public, MIT) | URL | final, checklist item 1 |
| Demo video | Captions-only cut recorded, not uploaded (`docs/media/demo/final/solana-wrapped-demo.mp4`, 2:24, gitignored). Unlisted YouTube; under 3:00 | URL | file ready on build 51f0d91 (fallback, re-shoot planned after v2); waiting on cube for upload and URL, see section 5 |
| X handle | TBD cube | handle | waiting on cube |
| Video description (YouTube) | The 100-word blurb in `docs/plans/demo-video.md` section 10, plus the three links | none | reuse as is |
| Screenshots (2 to 4) | Chosen from `docs/media/screens/` (for example `deck-slide-1-mihao-1280.png`, `deck-slide-5-mihao-1280.png`) and `docs/media/cards/`; the README lane (lane 8) picks and embeds the final set after the freeze. The names `slide-intro.png`, `slide-graveyard.png`, `slide-what-if.png` and `share-card.png` do not exist | 2 to 4 | by Dec 12 (taken after the re-skin) |
| Anything else (docs, deck) | `docs/research/why-both.md`, linked from the description and README | none | true today |

Chosen one-liner: **Variant B**. It names the product action in plain words, carries the long-tail hook, and
every clause is backed by the code today (the dates and the source note).

Chosen description: **2A**, trimmed to the limit. 2B is the paste for the CoinGecko API team (the repo
`docs/` front page, the YouTube description's second paragraph and the X thread).

## 2. Variants

### 2.1 One-liner, two variants (under 120 characters each)

| Id | Text (with tags) | Characters (stripped) |
|---|---|---|
| A | Paste any Solana wallet and get your 2026 as a short story, with the dead tokens and the day each one died (true today). | 107 |
| B | A year in review for any Solana wallet: your best and worst trades, and the tokens that died, with the date (true today). | 108 |

Notes. There is no one-liner C. The percentile slide is hidden (D-036: the sample is under `MIN_SAMPLE_SIZE`, 100
wallets, after the dust rule), so no variant and no sentence in this file claims a rank. A rank claim returns only if
the sample reaches 100 wallets and production shows the slide. Live since `83ec36b` (2026-12-02, honesty check 1b passes on all three baked wallets); re-check on Dec 14. A is the fallback if B reads too dry on the form.

Counts are from a script on the stripped text; re-run on the final strings and keep each at or under 119.

### 2.2 Description 2A: for the consumer judge (240 words, limit 300)

Draft with tags:

```
Solana Wrapped is a year in review for any Solana wallet (true today). Paste an address, or connect a wallet we only read, and you get a short story of your 2026 instead of a table (true today). No account, no signature, no payment (true today).

You see how many trades you made, your best and toughest trade, and whether you beat just holding SOL (by Dec 11). The part we care about is the long tail. Most wallets hold small tokens that nobody tracks and that often die within days. We show which of yours stopped trading and the real last day each one traded (true today). When your year has one, we also show the sale you regret: the token you sold, and how high it went afterward (by Dec 11). Each slide ends with one line you can screenshot, and the last slide is a share card with the CoinGecko attribution on it (by Dec 11).

You can check every number. Each slide has a note that names the data source, the rule used and the dates (true today). Where a number is only approximate, for example a daily price instead of the exact swap price, the note says so (true today).

Prices and token history come from the CoinGecko API (true today). Helius lists the wallet's transactions (true today). Want to try it? Open the link, press "See an example wallet" to see a real wallet's year, or paste your own address (by Dec 3).

It is a new project, started on Dec 1 2026 (true today). The README shows how to run it end to end (by Dec 14).
```

Stripped: 240 words (counted).

### 2.3 Description 2B: for the CoinGecko API team (209 words, limit 300)

Draft with tags:

```
Solana Wrapped turns a wallet's 2026 into a short deck, and every price and every token death date in it comes from the CoinGecko API (true today). Trade counts, active days and fees come from Helius. We built it to see how far the onchain endpoints can carry a consumer product.

What CoinGecko drives: the daily USD price of every token the wallet traded, from onchain OHLCV, including long-tail mints with no coin page (true today); the SOL price for the whole year in one market_chart/range call (true today); token info and pump.fun graduation dates (true today); and each dead token's death date, defined as the last day candle with volume at or above $100 (true today). A report cost 17, 32 and 133 CoinGecko calls on the three baked wallets (`calls.coingecko` in `fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.meta.json`, `28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.meta.json` and `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.meta.json`) (true today). Calls are cached by token and day (true today).

Where it fell short, we measured it. Wallet trades missed 22 of 55 pump.fun swaps on one wallet and 1 of 15 on another (true today). So Helius builds the trade list and CoinGecko prices it (true today). The write-up has 11 ranked requests; four have payload sketches and the top one has a measured saving (34 of 49 calls, `docs/research/why-both.md` section 5) (true today). A script that diffs the two providers on any wallet exists (`pnpm compare:coverage <wallet>`, `scripts/compare-coverage.ts`) (true today).

Every slide and card carries "Powered by CoinGecko API" with the logo, linked (by Dec 11). Every number has a provenance drawer: endpoint, cost-basis method, window (true today).

Read it: docs/research/why-both.md in the repo.
```

Stripped: 207 words (counted).

## 3. "Why both CoinGecko and Helius" paragraph (80 words, for the description)

Source: `docs/research/why-both.md` sections 2 and 4. All figures are measured there.

With tags:

```
Why both providers: CoinGecko prices everything, Helius lists everything (true today). On two wallets we compared, CoinGecko's wallet trades caught 33 of 55 pump.fun swaps and 14 of 15, and report buy amounts without fees (true today). Helius listed every swap CoinGecko had, with wallet-side amounts (true today). Helius has no price history at all (true today). So Helius builds the trade list, CoinGecko supplies every price and death date, and our write-up lists 11 ranked requests to CoinGecko; request 2, complete wallet trades, is the one that would let CoinGecko build the trade list alone (opinion, `docs/research/why-both.md` section 5) (true today).
```

Stripped: 74 words (counted).

Honesty notes on this paragraph:
- It says "in our probes" and "on one wallet", as `why-both.md` does. It does not say CoinGecko "misses pump.fun" (D-009 correction on record).
- The 17, 32 and 133 call counts are single bakes of three wallets (the baked metas named in 2B). The 34 of 49 saving is from two cold runs, 17 + 32 (`docs/research/measurements/2026-12-02-run-l18-by-stage.jsonl`); the 133-call wallet is not in it.
- The paragraph is the only place the form should name Helius; the one-liner stays CoinGecko-first.

## 4. Checklist for Dec 14

Run in order, with a clean browser profile (a private window) and no logged-in Vercel, GitHub or YouTube session.

1. Links, in a private window, on desktop and on a phone off Wi-Fi:
   - [ ] https://solana-wrapped-rosy.vercel.app opens in under 3 s, no login wall, no Vercel preview banner.
   - [ ] "See an example wallet" opens a real baked wallet (`/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, mihao, D-033), not the `DemoWaLLet` report.
   - [ ] https://github.com/frosimanuel/solana-wrapped opens, is public, shows the last commit, the MIT licence and the README.
   - [ ] The video URL opens (see 2).
   - [ ] The X post (or profile) opens and links the live app and the video.
   - [ ] Every link inside the README and the form text opens (no localhost, no per-deployment Vercel URL).
2. Video:
   - File: `docs/media/demo/final/solana-wrapped-demo.mp4` (local, gitignored), H.264 High, yuv420p, 1920x1080, 30 fps, faststart, 144.0 s, about 2.7 MB. Burned-in captions, no voice. Shot on production build 51f0d91 (cream plate behind the CoinGecko lockup on ink). Left for cube: review it, optional voiceover, upload, paste the URL here. Re-shoot on the v2 build if the motion spec lands.
   - [ ] Unlisted (not private), plays signed out, captions or a burned-in subtitle track present.
   - [ ] Runtime under 3:00 on the player, not just in the editor.
   - [ ] No key, no `.env`, no terminal with a secret visible (frame-by-frame scan of the demo and the setup shots).
   - [ ] Every number spoken matches the number sheet in `docs/plans/demo-video.md` and the live app.
3. README fresh clone, in an empty directory with no `node_modules`, `.env` or `data/cache`:
   - [ ] `git clone`, `pnpm install`, `cp .env.example .env`, add the two keys, `pnpm dev`; paste an address; a report loads.
   - [ ] Demo mode with no keys works as the README says.
   - [ ] The Helius step works for a judge: the README says which tier is enough (judge-review gap 7; Free tier unconfirmed).
   - [ ] `pnpm typecheck` and `pnpm test` pass, reported separately with the `pwd` and branch of the same command.
   - [ ] No `TODO(...)` markers left in README (judge-review gap 9), four to five screenshots present, video URL in place.
4. Secret scan of the final commit:
   - [ ] `git log -p --all` and the working tree contain no CoinGecko (`CG-`) or Helius key shape and no Upstash token.
   - [ ] Only `.env.example` is tracked, with names only.
   - [ ] The deployed bundle has no key (view-source and network tab on the live app).
   - [ ] The key budget breaker and the demo-wallet exemption are configured in Vercel (D-014), with the judging-week reserve.
5. Attribution on every slide that shows data:
   - [ ] "Powered by CoinGecko API" plus the logo, linked, on landing, every slide, the share card, the OG image, the share page and the README (D-015; text from `lib/content/attribution.ts`).
   - [ ] The footer on the six-slide deck and on the empty and error states that show data.
6. Claims audit, re-run against `docs/research/judge-review.md` section 3 (each row must now read "true" on production):
   - [ ] Run `scripts/check-prod-honesty.sh` against production (`failed checks: 0`; the `DemoWaLLet` count must print 0). It checks that no visible percentile is a placeholder, not that a sample is large enough.
   - [ ] "what you missed and what you dodged": mihao shows a real sell-then-climb (what-if slide, D-033, D-037). Re-check on the submitted commit, or cut the sentence from the description and the README.
   - [ ] No sentence in the form, README or video claims a rank or percentile while the slide is hidden (D-036). If the sample reaches 100 wallets and the slide is live, add the claim back with the sample size and date from the slide.
   - [ ] "Dodged" is described correctly (a sale followed by a price fall), in the README and anywhere else it appears.
   - [ ] "Nothing is stored" appears nowhere (reports are kept 7 days, share links 90 days, D-014).
   - [ ] "?demo=1 renders the synthetic dev fixture, only outside production" matches `lib/slides/demo.ts`; production never shows it.
   - [ ] "does not spend credits again" reads "API calls" (D-018).
   - [ ] "Connect a wallet ... Phantom and others" was tested with Phantom by Dec 5; still open on Dec 2 (`docs/WAITING-ON-CUBE.md`); if not tested, the sentence is cut.
   - [ ] Every "(by Dec N)" tag in this file is true or its sentence is deleted.
   - [ ] Every number in the video and the form matches the re-baked fixture (the D-021 formula). For `28K7...` the beat-SOL figure is now about $268 (`metrics.pnl.vsSolUsd` in `fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json`), not $303.
7. Form:
   - [ ] Paste the stripped text only; no tags, no em dashes, no emoji.
   - [ ] Submit, then open the submission page signed out if Earn allows it, and save a screenshot of the confirmation.
   - [ ] Dec 15 stays a buffer; no new feature after the Dec 11 freeze, only fixes that change a claim.

## 5. Things only cube can fill (move to `docs/WAITING-ON-CUBE.md`)

1. **X handle** for the form and the build-in-public posts (draft says "TBD cube"). Also confirm the account will tag @coingecko_api and @superteam (`CONTEXT.md:116`).
2. **Team members and owner.** The rules require "a real person must own the entry" (`CONTEXT.md:27`, UNVERIFIED in the fetched listing). Confirm the owner's name as the form wants it, and whether a solo entry needs anything else.
3. **Demo video URL** (Dec 13). Cube records the voiceover or approves a synthetic one; picks YouTube unlisted, Loom or X, and confirms Earn accepts it (demo-video open point 6).
4. **Prize wallet or payout details** if the form asks. USDC cash goes to a wallet or through Earn's own flow; not known until the form is open. Nothing here is filled by an agent.
5. **CoinGecko account email** for the API-plan winners' private form (needed within 14 days of Dec 22 if we place).
6. **The real form field list and limits.** Open the Earn submission form once while signed in, paste the field names and any character limits into section 1, so the defaults here can be replaced.
7. **Demo wallet permission.** `28K7...RV8K` and the lead example mihao (`5FZf...ftiJ`, D-033) are strangers' public wallets from our probes, shown as short addresses only. Cube confirms that is acceptable, or supplies their own wallet (demo-video open point 3, screens.md open question 1).
8. **Helius tier statement** in the README: cube states which Helius plan they run and whether a judge can use a Free key (judge-review gap 7).
9. **The Dec 10 cNFT go or no-go.** The draft says nothing about cNFT. If cube decides "go", add one sentence to 2A and the "How Solana is used" tag line; the cNFT spike recommends cutting it (judge-review section 6).
10. **AWS go** for topping up the percentile sample (D-036 hides the slide until 100 real wallets remain). Without it, no rank claim appears anywhere.
11. **Anything personal in the text** (a first-person line, a thank-you, a hashtag). The drafts contain none.
