# Demo video, v5 (corrected 2026-12-15)

Replaces v4 (`demo-video-v4.md`) for the final cut. Positioning: **"Not another 2026 Wrapped."** The deck is the door; the
receipt file and its public schema are the utility. v3 (`demo-video.md`) is still the reference for the capture recipe
(CDP headless Chrome, section 7, and `docs/research/video-rehearsal.md`), but **not for numbers**: its number table is
from 2026-12-02 and is stale ($65K moved, 2 dead tokens, +$8,959 vs SOL).

**Corrected 2026-12-15** after the judge simulation (`/home/dev/reports/judge-simulation-v2.md`, action 1):
- The graveyard is **3 of 25: PLTR, CHIMP, MANDO**. DOOD is not dead for this wallet (D-090: it sold DOOD after its
  candle death date). Never name DOOD as dead, on screen, in a caption or aloud.
- The consumer deck now gets **37 s** (shots 2a–2d: in numbers, the what-if, the graveyard, the card) instead of about
  3 s. The receipt → model → schema arc follows it unchanged.
- **English captions are the primary track** (section 6): one line per shot, burned in, so a muted take works for
  judges who read English. The Spanish voiceover is optional.
- Every figure below was re-read on 2026-12-15 from production (`main` fd86b2f, Vercel Ready):
  `/api/receipt/5FZf…ftiJ?format=json` for the receipt, and `/api/report/5FZf…ftiJ` rendered through
  `toSlideViewModel` (`lib/slides/view-model.ts`) for the deck.

> **Rule for the take:** if a number on screen differs from this script, trust the app and change the caption.
> Never re-take a screen to make it match the script.

- **Runtime: 2:38.** Hard ceiling 2:50. Hackathon limit 3:00.
- **Wallet:** mihao `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, window **2026-01-01 to 2026-11-13** (history cut
  at 5,000 transactions). It is a baked wallet, so production serves the committed fixture with no expiry.
- **Not in this video:** rank or percentile (sample of 59, screen hidden), the devnet mint, head to head, "your
  books" (shots 13–15, CUT), any mocked state, anything the running app does not show. The model answer is
  **pre-recorded** on the owner's machine; the app never calls a model, and the video says so.
- **Captions:** English, burned in, one line per shot (section 6). **Voice (optional):** Spanish (rioplatense,
  cube's). With no voice, the runtime does not change.

## 0. What is live, and what each shot depends on

Checked on 2026-12-15 against `https://solana-wrapped-rosy.vercel.app` at `main` fd86b2f: every surface below
answers 200 (landing, deck, receipt page, `/api/receipt`, `/schema/receipt.v1.json`, `/llms.txt`, books, `/autopsy`).

**Shots 13–15 stay CUT.** On mihao, and on all four baked wallets, the books table shows a dash for bought, sold, PnL
and held (the saved report keeps only headline tokens and swap counts), so shot 13's line "what you bought, what you
sold, the profit" would narrate numbers the app does not display. They are kept in the table below, struck out, for
the record only.

Never record a surface from a local server or a preview URL as if it were production.

## 1. Shot table

`P` = phone viewport 375 x 812 at 2x, composed into the 1920 x 1080 canvas. `D` = desktop 1920 x 1080. `R` = the
owner's own screen recording (not the app). `T` = title card made in the editor. The caption for each shot is in
section 6; the VO column is the optional Spanish line.

| # | Start | s | Screen | On screen (real data only) | Voiceover (optional, ES) | Asset / capture |
|---|---|---|---|---|---|---|
| 1 | 0:00 | 5 | D. Landing | Paste `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, press "Show my year". | "Pegás cualquier dirección de Solana. Sin registro." | CDP pass D, landing, typed paste |
| 2a | 0:05 | 6 | P. Deck, "In numbers" | Hero **$68,315** "moved in trades"; **640** trades. | "Arranca como cualquier Wrapped: tu año, en pantallas." | CDP pass P, reduced motion on, last settled frame |
| 2b | 0:11 | 12 | P. Deck, "What if?" | Hero **$9,672** "left behind by selling too early". Sentence: "Even your best trade kept running after one sale: you sold $864 of MIHAO on November 10, 5 days before it rose another 12x." Rows: MIHAO Nov 10 **12x** $9,672 · Nov 9 38x $6,835 · Nov 7 37x $3,689. Source line naming CoinGecko daily prices. | "Lo que duele: vendiste parte de MIHAO el diez de noviembre, cinco días antes de que subiera doce veces. Precios diarios de CoinGecko." | Same pass; hold on the hero 3 s, then the sentence, then the rows |
| 2c | 0:23 | 10 | P. Deck, "The token graveyard" | Hero **3 of 25** "stopped trading, of your 25 most traded". Stones: **PLTR** (first traded March 4, last active September 10, dead after 190 days), **CHIMP** (May 5, October 1, 149 days), **MANDO** (November 2, November 4, 2 days). | "El cementerio: tres de tus veinticinco tokens más operados dejaron de operar. Cada uno con el día en que murió." | Same pass; all three stones in frame |
| 2d | 0:33 | 9 | P. Deck, "Your card" | "You sold part of MIHAO 5 days before it went 12x. That left $9,672 behind." · "The One That Got Away" · "Result to Nov 13, sold plus still held" **+$4,552** · chips "640 trades", "3 dead tokens" · `5FZf...ftiJ` · "Jan 1 to Nov 13" · "Powered by CoinGecko API". | "Una tarjeta para compartir. Y sí: parece otro Wrapped." | Same pass; settled card, no share sheet open |
| 3 | 0:42 | 10 | D. Receipt page top | Header: wallet, "Window: 2026-01-01 to 2026-11-13", coverage line (5,000 transactions read, 60 of 161 tokens priced, history cut on 2026-11-13). Press download `.md`, then `.json` (`receipt-5FZf-ftiJ.md`, `.json`). | "El deck es la puerta. Lo que te llevás es un archivo: uno para leer, otro para programas." | CDP pass D on `/w/5FZf…ftiJ/receipt` |
| 4 | 0:52 | 10 | D. Receipt, section "What if · `what-if`" | Hero "**$9,672**: left behind by selling too early", then the Method line naming CoinGecko `onchain/networks/solana/tokens/{mint}/ohlcv/day`. | "Las mismas pantallas, en texto. Y de dónde sale cada número: precios diarios de CoinGecko." | Same take as 3, scrolled |
| 5 | 1:02 | 10 | D. Receipt, "Amounts" table | Highlight row `extras.counterfactuals[41].missedUsd` · mihao · 2026-11-10 · **$9,671.54**; the next two rows (12.20 times, 5 days) stay visible. | "Cada número lleva el nombre de su campo. Nada se calcula al descargar." | Same take, scrolled; highlight box added in the editor |
| 6 | 1:12 | 8 | D. Receipt, "What this receipt does not cover" | The limit lines `truncated` (5,000 transactions) and `pricingBudgetHit` (60 of 161 tokens). | "Y dice lo que no cubre: cinco mil transacciones, sesenta de ciento sesenta y un tokens con precio." | Same take, scrolled to the end |
| 7 | 1:20 | 8 | R. Owner's model chat | `receipt-5FZf-ftiJ.md` attached; the prompt pasted. First line visible: "Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing." On-screen tag: "Pre-recorded. The app never calls a model." | "Se lo doy a un modelo mío. La app nunca llama a un modelo." | Owner's screen recording (section 4, shot 8) |
| 8 | 1:28 | 22 | R. Model answer | Answer to question 1 ("What did I miss by selling too early, and what did I win?") streaming, sped up to fit. Field names in backticks next to each number. | "La instrucción es una sola: respondé solo desde el recibo, citá el campo de cada número, y si falta algo, decilo. Le pregunto qué me perdí por vender temprano." | Same recording; speed ramp in the editor, never cut mid-sentence of the answer |
| 9 | 1:50 | 8 | Split: answer left, receipt right | One sentence of the answer citing a field (target: `extras.counterfactuals[41].missedUsd` = $9,671.54) next to that row in `receipt.md`. | "Lo verifico contra el archivo: mismo campo, mismo número." | Editor composite of shots 5 and 8 |
| 10 | 1:58 | 10 | D. `/schema/receipt.v1.json` | `"title": "Solana Wrapped receipt v1"` and the root `description` ("…anything that removes or changes the meaning of a field ships as version 2 at a new schema URL."). | "El formato es público: JSON Schema versionado. Si un campo cambia de sentido, es versión 2 en otra URL." | CDP pass D, browser JSON viewer, pretty-print on |
| 11 | 2:08 | 6 | D. `/llms.txt` | Section "How to answer questions from a receipt", the verbatim instruction. | "Y un llms.txt para agentes." | CDP pass D |
| 12 | 2:14 | 10 | D. GitHub README, "How CoinGecko API is used" | The endpoint table, `ohlcv/day` row first; the line "CoinGecko is the source of every price and every token death date." | "CoinGecko es el núcleo: el precio de cada día y el día en que murió cada token." | Browser, github.com, logged out |
| ~~13~~ | — | 0 | **CUT.** D. Books `/w/5FZf…ftiJ/books` | ~~Token table, MIHAO row (swaps 50).~~ The bought, sold, PnL and held columns are dashes. | — | — |
| ~~14~~ | — | 0 | **CUT.** D. Books, keyboard | ~~Press `s` to cycle the sort, `/` and type `mando`, so a dead token shows.~~ The dead tokens would be **PLTR, CHIMP, MANDO (3 of 25)**; never DOOD. | — | — |
| ~~15~~ | — | 0 | **CUT.** D. Books footer | ~~Coverage line and `lastSyncedAt`.~~ | — | — |
| 16 | 2:24 | 5 | T. Positioning | White on black: **"Not another 2026 Wrapped."** | "No es otro Wrapped de 2026." | Title card |
| 17 | 2:29 | 9 | T. End card | `solana-wrapped-rosy.vercel.app`, `github.com/frosimanuel/solana-wrapped`, "Powered by CoinGecko API" lockup (`public/brand/coingecko-api-lockup.svg`). | "Es tu año, en un archivo que te llevás. Probá con tu billetera." | Title card |

Total 158 s = **2:38** (deck 2a–2d: 37 s). Order of the argument: paste (1) → the deck a consumer would screenshot
(2a–2d) → the file (3–6) → the prompt answered by the owner's model, citing fields (7–9) → the public format and
CoinGecko as the core (10–12) → the positioning line (16–17).

### Timer sheet (for recording)

Start a stopwatch at the first frame. Move on at each mark.

```
0:00  1   Landing, paste, "Show my year"
0:05  2a  Deck: In numbers ($68,315)
0:11  2b  Deck: What if? ($9,672, MIHAO, 12x)          hold the hero 3 s
0:23  2c  Deck: Graveyard (3 of 25: PLTR, CHIMP, MANDO)
0:33  2d  Deck: Card (+$4,552, "3 dead tokens")
0:42  3   Receipt page top, download .md then .json
0:52  4   Receipt: What if section, Method line
1:02  5   Receipt: Amounts row counterfactuals[41]
1:12  6   Receipt: limits (5,000; 60 of 161)
1:20  7   Model chat: file + prompt
1:28  8   Model answer (speed ramp)
1:50  9   Split: answer vs receipt row
1:58  10  /schema/receipt.v1.json
2:08  11  /llms.txt
2:14  12  GitHub README, How CoinGecko API is used
2:24  16  "Not another 2026 Wrapped."
2:29  17  End card
2:38  end
```

## 2. Every number, and where it is verified

Read on 2026-12-15 from production at `main` fd86b2f. "Receipt" =
`https://solana-wrapped-rosy.vercel.app/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ?format=json`.
"Deck" = `/api/report/5FZf…ftiJ` from production rendered through `toSlideViewModel`, which is what `/w/5FZf…ftiJ`
draws. The production deck is pinned by `tests/lib/slides/deck-real.test.ts`; the receipt by `pnpm check:receipt`.

| Shot | Shown | Field | Value on production |
|---|---|---|---|
| 2a | $68,315 moved | `extras.totals.volumeUsd` | 68315.48 |
| 2a, 2d | 640 trades | `sections[0].tradeCount` | 640 |
| 2b, 2d, 4 | $9,672 left behind | `extras.counterfactuals[41].missedUsd` | 9671.54 |
| 2b, 2d, 5 | sold Nov 10, 5 days, 12x | `extras.counterfactuals[41]` row date, `.daysBetween`, `.multiple` | 2026-11-10, 5, 12.196 |
| 2b | sold $864 of MIHAO | deck `what-if.items[0].soldFor` | "$864" |
| 2b | Nov 9 38x $6,835 · Nov 7 37x $3,689 | deck `what-if.items[1..2]` (receipt `extras.counterfactuals[35].missedUsd` 6834.79) | as shown |
| 2c | 3 of 25 | deck `graveyard.hero`; receipt section `graveyard` hero | "3 of 25" |
| 2c | PLTR, dead after 190 days, last active Sep 10 | `extras.graveyardDetails[1].livedDays` | 190, 2026-09-10 |
| 2c | CHIMP, dead after 149 days, last active Oct 1 | `extras.graveyardDetails[0].livedDays` | 149, 2026-10-01 |
| 2c | MANDO, dead after 2 days, last active Nov 4 | `extras.graveyardDetails[2].livedDays` | 2, 2026-11-04 |
| 2d | +$4,552 result | `extras.pnlTotalUsd` | 4552.10 |
| 2d | The One That Got Away | deck `card.archetype.title` | "The One That Got Away" |
| 2d | 3 dead tokens | deck `card.chips[dead]` | "3 dead tokens" |
| 3 | window 2026-01-01 to 2026-11-13 | receipt `window` | from 2026-01-01, to 2026-11-13 |
| 3, 6 | 5,000 transactions | `coverage.transactions`, `coverage.truncated` | 5000, true |
| 3, 6 | 60 of 161 tokens priced | `coverage.tokensPriced`, `coverage.tokensRequested`, `coverage.pricingBudgetHit` | 60, 161, true |

The deck shows the stones as PLTR, CHIMP, MANDO; the receipt lists `graveyardDetails` as CHIMP, PLTR,
MANDO. Same three tokens. DOOD appears in the receipt only as a sale made before a fall
(`extras.counterfactuals[2].savedUsd`, $3,299.08), never as a dead token.

The VO speaks only 5,000, 60, 161, "doce veces" and "tres de veinticinco". Dollar figures are on screen, never read.
The model's answer (shots 8–9) is checked number by number against this receipt before the take is used
(section 4, shot 8). Fields a correct answer to question 1 cites: `extras.sellStats.missedTotalUsd` $32,526.12,
`extras.counterfactuals[41].missedUsd` $9,671.54, `extras.win.profitUsd` $5,666.07 (`extras.win.multiple` 13.87),
`extras.sellStats.savedTotalUsd` $12,843.56.

## 3. Cut order and fallbacks

**If it runs long** (cut in this order, stop as soon as it fits). Never cut the deck below 30 s.

| Step | Cut | Saves | Runtime after |
|---|---|---|---|
| 1 | Shot 11 (`llms.txt`) | 6 s | 2:32 |
| 2 | Shot 9 split to 5 s (keep the composite and its caption) | 3 s | 2:29 |
| 3 | Shot 6 (limits) to 6 s | 2 s | 2:27 |
| 4 | Shot 16 merged into 17 (positioning line becomes the end card's headline) | 5 s | 2:22 |
| 5 | Shot 2a to 3 s | 3 s | 2:19 |

Keep shot 12 (CoinGecko README) to the end: it is the CoinGecko judges' proof that their API is the core.

**If a surface fails on production when recording starts** (all were 200 on 2026-12-15):

- **Receipt page missing, `/api/receipt` live:** replace shot 3 with a terminal take, same 10 s:
  `curl -OJ https://solana-wrapped-rosy.vercel.app/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ` then
  `curl -OJ "…?format=json"`, then `ls receipt-5FZf-ftiJ.*`. Shots 4–6 are then the downloaded `receipt.md` opened in a
  markdown preview (the file the app served, unchanged). Caption shot 3: "Downloaded from the live app."
- **`/api/receipt`, schema and `llms.txt` all failing:** shots 3–11 cannot be recorded honestly. Record the deck
  (1, 2a–2d, about 40 s) plus `/autopsy` and the end card, captions only. Do not narrate a receipt the judge cannot
  download.

## 4. Recording checklist (tick per shot)

**Before any take**

- [ ] `git status -sb` on `main` shows nothing ahead, and the Vercel deployment for that hash is Ready.
- [ ] `curl -s -o /dev/null -w '%{http_code}'` returns 200 for `/w/5FZf…ftiJ`, `/api/receipt/5FZf…ftiJ`,
      `/schema/receipt.v1.json`, `/llms.txt`, `/w/5FZf…ftiJ/receipt`. Any non-200 → section 3.
- [ ] Download `receipt-5FZf-ftiJ.md` from production; `cmp` it against the file used in the model recording. Must be
      byte-identical (the endpoint is byte-stable per PR #7).
- [ ] Browser profile: clean, no extensions, no bookmarks bar, no notifications, zoom 100%, light/dark as the app
      defaults. Never a `localhost`, preview or `vercel.app/_…` URL in the address bar.
- [ ] Nowhere on screen in any shot: a rank or percentile, the devnet mint or "Keep it on-chain", head to head, the
      books page, a connected wallet balance, `.env`, an API key, a terminal history line with a key.

| # | Viewport | Scroll / state | Must be visible | Must not appear | ✓ |
|---|---|---|---|---|---|
| 1 | D 1920 x 1080 | Landing top, empty field | Address field, "Show my year", CoinGecko attribution | A connected wallet, a cookie or toast banner | [ ] |
| 2a | P 375 x 812 @2x, `prefers-reduced-motion: reduce` | After the number settles | $68,315, 640 trades, CoinGecko attribution | A half-counted number | [ ] |
| 2b | P | What-if screen, settled | $9,672, the MIHAO sentence with $864, November 10, 12x; CoinGecko attribution | A half-counted number | [ ] |
| 2c | P | Graveyard screen, all stones in frame | "3 of 25", PLTR, CHIMP, MANDO with their dates; CoinGecko attribution | **DOOD**, "4 of 25" (either one → stop, the deploy is wrong) | [ ] |
| 2d | P | Card, settled | +$4,552, The One That Got Away, "3 dead tokens", "Powered by CoinGecko API" | The rank screen, the mint block, an open share sheet | [ ] |
| 3 | D | Page top | Wallet, window line, coverage line, both download buttons | A 404, `RECEIPT_EXPIRED`, the browser's download bar covering the header | [ ] |
| 4 | D | Section `what-if` at mid-frame | "$9,672: left behind by selling too early", the Method line with `ohlcv/day` | Partial table rows cut at the fold edge (re-frame) | [ ] |
| 5 | D | Amounts table, row `extras.counterfactuals[41]` at mid-frame | Field name, mihao, 2026-11-10, $9,671.54, the two rows below | — | [ ] |
| 6 | D | End of file | `truncated` and `pricingBudgetHit` lines with 5,000 and 60 of 161 | — | [ ] |
| 7 | R, owner's screen | Chat empty, then attachment + prompt | The file name `receipt-5FZf-ftiJ.md`, the first instruction line in full | The model vendor's account name, email, other chats in a sidebar | [ ] |
| 8 | R | Answer streaming | At least three numbers each followed by a field name in backticks | **Any number in the answer that is not in the receipt, or a field path that does not exist → discard the take and re-run** | [ ] |
| 9 | Composite | — | The same field path and the same value on both sides | A mismatch of even one cent | [ ] |
| 10 | D | JSON top | `title`, root `description` with "version 2 at a new schema URL" | Raw minified JSON on one line (turn pretty-print on) | [ ] |
| 11 | D | Top of `llms.txt` to the instruction | The instruction, verbatim | — | [ ] |
| 12 | D | README scrolled to "How CoinGecko API is used" | The heading, the first sentence, the endpoint table | A GitHub login avatar, an unmerged-branch banner | [ ] |
| 16–17 | Title cards | — | Exact line "Not another 2026 Wrapped.", live URL, repo URL, CoinGecko lockup (official SVG, not redrawn) | Any number | [ ] |

**Shot 8, the model take.** Paste the output of `buildPrompt(receipt)` (`lib/receipt/prompt.ts`: the instruction,
the six questions, then the receipt) or, if the receipt page offers a "copy prompt" button, that text. Any model the
owner runs is fine; name it in the on-screen tag if the vendor UI shows it anyway. Record the whole answer, then use
the question-1 part. Before keeping the take, list every number in it and find each one in `receipt-5FZf-ftiJ.md` by
the field it cites. One miss discards the take: the video's claim is that it cites fields correctly.

## 5. Voiceover notes (optional track)

- The captions carry the video; record the voice only if there is time. A muted, captions-only cut is a complete
  submission.
- **Pace:** about 2.3 spoken words per second. Every line fits its shot; 2b and 6 are tight, read them briskly.
  Record each line as its own clip, so a cut in section 3 never cuts a sentence.
- **Breathe** at the end of 2d (the turn from "another Wrapped" to "the door") and a full second before shot 16.
- **Numbers in Spanish:** "cinco mil transacciones", "sesenta de ciento sesenta y un tokens", "doce veces", "tres de
  veinticinco". Dollar figures are never read aloud; they are on screen.
- **Tone:** 1–2d light and quick, this is the fun part; 3–9 plain and slow, this is the claim; 16 flat, one breath.

## 6. English caption track (primary) and muted-viewing sanity

One line per shot, burned in, bottom third, at least 40 px at 1080p, white on a 60% black box. Show each line for the
whole shot. The caption states what the screen proves; if the screen shows a different number, the caption changes,
not the screen.

| # | In | Out | Caption |
|---|---|---|---|
| 1 | 0:00 | 0:05 | Paste any Solana address. No sign-up. |
| 2a | 0:05 | 0:11 | Your 2026 on Solana: $68,315 moved in 640 trades. |
| 2b | 0:11 | 0:23 | You sold MIHAO 5 days before it went 12x: $9,672 left on the table. |
| 2c | 0:23 | 0:33 | The graveyard: 3 of your 25 most traded tokens stopped trading, each with its last day. |
| 2d | 0:33 | 0:42 | One card to share. And yes, it looks like another Wrapped. |
| 3 | 0:42 | 0:52 | The deck is the door. What you keep is a file: one to read, one for programs. |
| 4 | 0:52 | 1:02 | The same screens as text, priced with CoinGecko daily prices. |
| 5 | 1:02 | 1:12 | Every number carries the name of its field. |
| 6 | 1:12 | 1:20 | It says what it doesn't cover: cut at 5,000 transactions, 60 of 161 tokens priced. |
| 7 | 1:20 | 1:28 | I give the file to my own model. The app never calls a model. |
| 8 | 1:28 | 1:50 | One rule: answer only from the receipt and cite the field for every number. |
| 9 | 1:50 | 1:58 | Checked against the file: same field, same number. |
| 10 | 1:58 | 2:08 | The format is public: a versioned JSON Schema. |
| 11 | 2:08 | 2:14 | And an llms.txt that tells AI agents how to read it. |
| 12 | 2:14 | 2:24 | CoinGecko is the core: every day's price, and the day each token died. |
| 16 | 2:24 | 2:29 | Not another 2026 Wrapped. |
| 17 | 2:29 | 2:38 | Your year, in a file you keep. Try your own wallet. |

- Every claim also has its evidence on screen in the same shot: $9,672 (2b, 2d, 4), 3 of 25 and the three names (2c),
  the field name (5, 9), the limits (6), "never calls a model" (7, as a tag), version 2 policy (10), CoinGecko
  endpoints (4, 12). Test: watch the final cut muted end to end; any claim you cannot see on screen gets a caption
  or goes.
- CoinGecko attribution is visible in every shot that shows app data (it is on every deck screen, the receipt header
  and footer) and on the end card.
- Export: 1920 x 1080, H.264, 30 fps; upload unlisted, check the captions survived the platform's re-encode on a phone.
