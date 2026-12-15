# Demo video, v5 (2026-12-14)

Replaces v4 (`demo-video-v4.md`) for the final cut. Positioning: **"Not another 2026 Wrapped."** The deck is the door; the
receipt file, its public schema and "your books" are the utility. v3 (`demo-video.md`) is still the reference for the
capture recipe (CDP headless Chrome, section 7, and `docs/research/video-rehearsal.md`), but **not for numbers**: its
number table is from 2026-12-02 and is stale ($65K moved, 2 dead tokens, +$8,959 vs SOL). Every figure below was
re-read on 2026-12-14 from the committed fixture.

- **Runtime: 2:44.** Hard ceiling 2:50. Hackathon limit 3:00.
- **Wallet:** mihao `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, window **2026-01-01 to 2026-11-13** (history cut
  at 5,000 transactions). It is a baked wallet, so production serves the committed fixture with no expiry.
- **Not in this video:** rank or percentile (sample of 59, screen hidden), the devnet mint, head to head, any mocked
  state, anything the running app does not show. The model answer is **pre-recorded** on the owner's machine; the
  app never calls a model, and the video says so.
- **Voice:** Spanish (rioplatense, cube's). **Captions:** English, burned in, for every line. Judges read English
  and may watch muted (section 6).

The brief named `/home/dev/reports/elevator-pitch.md` and `/home/dev/reports/wave-one.md`; neither exists on disk
(the receipt-core and receipt-surface sessions hit the same gap). This plan is built from v4, PRs #6 and #7, and the
`ledger/v1` brief.

## 0. What is live, and what each shot depends on

**Update 2026-12-15 (production at `main` 1e69eb0):** every surface below answers 200, books included. **Shots
13–15 are CUT** anyway: on mihao, and on all four baked wallets, the books table shows a dash for bought, sold, PnL
and held (the saved report keeps only headline tokens and swap counts), so shot 13's line "what you bought, what you
sold, the profit" would narrate numbers the app does not display. Record without them (2:16, section 3, "[BOOKS]
missing"). The table below is the 2026-12-14 state, kept for the record.

Checked on 2026-12-14 against `https://solana-wrapped-rosy.vercel.app` (HTTP status of each path):

| Surface | Where it comes from | State on 2026-12-14 | Shots |
|---|---|---|---|
| Landing, paste mode, deck `/w/5FZf…ftiJ` | `main` | **Live** (200) | 1, 2 |
| `GET /api/receipt/<address>?format=md\|json` | PR #7 (`receipt/surface`), stacked on PR #6 (`receipt/core`) | **Not live** (404). Both PRs open, green, unmerged | 3–9 |
| Receipt page `/w/<address>/receipt` | **no branch yet** | **Not live** (404). No owner found | 3 |
| `/schema/receipt.v1.json`, `/llms.txt` | PR #7 | **Not live** (404) | 10, 11 |
| README "How CoinGecko API is used" | `main` (PR #7 adds "Take it with you") | **Live** on GitHub | 12 |
| Books `/w/<address>/books` | `ledger/v1` (worktree exists, **0 commits** at time of writing) | **Not live** (404) | 13–15 |

Marked in the shot table as **[LIVE]**, **[#7]** (needs PRs #6 + #7 merged and the deployment Ready), **[RECEIPT-PAGE]**
or **[BOOKS]**. If a dependency is not in production when recording starts, use the fallback in section 3; never
record a surface from a local server or a preview URL as if it were production.

## 1. Shot table

`P` = phone viewport 375 x 812 at 2x, composed into the 1920 x 1080 canvas. `D` = desktop 1920 x 1080. `R` = the
owner's own screen recording (not the app). `T` = title card made in the editor. Caption = the English line, burned in.

| # | Start | s | Screen | On screen (real data only) | Voiceover: ES / *EN caption* | Asset / capture | Dep. |
|---|---|---|---|---|---|---|---|
| 1 | 0:00 | 5 | D. Landing | Paste `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ`, press "Show my year". | "Pegás cualquier dirección de Solana. Sin registro." <br>*Paste any Solana address. No sign-up.* | CDP pass D, landing, typed paste | LIVE |
| 2 | 0:05 | 3 | P. Deck, three 1 s cuts | (a) In numbers: **$68,315** moved in trades. (b) What if: **$9,672** left behind by selling too early. (c) Card: "The One That Got Away", **+$4,552**. | "Y sí: parece otro Wrapped." <br>*And yes, it looks like another Wrapped.* | CDP pass P, reduced motion on, last settled frame of each screen | LIVE |
| 3 | 0:08 | 10 | D. Receipt page top | Header: wallet, "Window: 2026-01-01 to 2026-11-13", "Coverage: 5,000 transactions read, 60 of 161 tokens priced. History cut on 2026-11-13." Press download `.md`, then `.json` (file names `receipt-5FZf-ftiJ.md`, `.json`). | "El deck es la puerta. Lo que te llevás es un archivo: uno para leer, otro para programas." <br>*The deck is the door. What you keep is a file: one to read, one for programs.* | CDP pass D on `/w/5FZf…ftiJ/receipt` | RECEIPT-PAGE, #7 |
| 4 | 0:18 | 12 | D. Receipt, section "What if · `what-if`" | Hero "**$9,672**: left behind by selling too early", then the Method line naming CoinGecko `onchain/networks/solana/tokens/{mint}/ohlcv/day`. | "Las mismas pantallas, en texto. Lo que dejaste en la mesa, y de dónde sale: precios diarios de CoinGecko." <br>*The same screens, as text. What you left on the table, and where it comes from: CoinGecko daily prices.* | Same take as 3, scrolled | #7 |
| 5 | 0:30 | 10 | D. Receipt, "Amounts" table | Highlight row `extras.counterfactuals[41].missedUsd` · mihao · 2026-11-10 · **$9,671.54**; the next two rows (12.20 times, 5 days) stay visible. | "Cada número lleva el nombre de su campo. Nada se calcula al descargar." <br>*Every number carries the name of its field. Nothing is computed when you download it.* | Same take, scrolled; highlight box added in the editor | #7 |
| 6 | 0:40 | 10 | D. Receipt, "What this receipt does not cover" | The limit lines `truncated` (5,000 transactions) and `pricingBudgetHit` (60 of 161 tokens). | "Y dice lo que no cubre: corta en 5.000 transacciones; 60 de 161 tokens con precio." <br>*And it says what it doesn't cover: cut at 5,000 transactions; 60 of 161 tokens priced.* | Same take, scrolled to the end | #7 |
| 7 | 0:50 | 8 | R. Owner's model chat | `receipt-5FZf-ftiJ.md` attached; the prompt pasted. First line visible: "Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing." | "Se lo doy a un modelo mío. La app nunca llama a un modelo." <br>*I give it to my own model. The app never calls a model.* + on-screen tag: "Pre-recorded. The app never calls a model." | Owner's screen recording (section 4, shot 7) | #7 (for the file) |
| 8 | 0:58 | 24 | R. Model answer | Answer to question 1 ("What did I miss by selling too early, and what did I win?") streaming, sped up to fit. Field names in backticks visible next to each number. | "La instrucción es una sola: respondé solo desde el recibo, citá el campo de cada número, y si falta algo, decilo." *(breath)* "Le pregunto qué me perdí por vender temprano. Responde con números, y cada uno con su campo." <br>*One instruction: answer only from the receipt, cite the field for every number, and if something's missing, say so. I ask what I missed by selling too early. It answers with numbers, each with its field.* | Same recording; speed ramp in the editor, never cut mid-sentence of the answer | #7 |
| 9 | 1:22 | 10 | Split: answer left, receipt right | One sentence of the answer citing a field (target: `extras.counterfactuals[41].missedUsd` = $9,671.54) next to that row in `receipt.md`. | "Lo verifico contra el archivo: mismo campo, mismo número." <br>*I check it against the file: same field, same number.* | Editor composite of shots 5 and 8 | #7 |
| 10 | 1:32 | 12 | D. `/schema/receipt.v1.json` | `"title": "Solana Wrapped receipt v1"` and the root `description` ("Every field is copied from the finished report… anything that removes or changes the meaning of a field ships as version 2 at a new schema URL."). | "El formato es público: JSON Schema versionado, cada campo descrito. Si un campo cambia de sentido, es versión 2 en otra URL." <br>*The format is public: a versioned JSON Schema, every field described. If a field changes meaning, it's version 2 at a new URL.* | CDP pass D, browser JSON viewer, pretty-print on | #7 |
| 11 | 1:44 | 6 | D. `/llms.txt` | Section "How to answer questions from a receipt", the verbatim instruction. | "Y un llms.txt para agentes." <br>*And an llms.txt for agents.* | CDP pass D | #7 |
| 12 | 1:50 | 10 | D. GitHub README, "How CoinGecko API is used" | The endpoint table, `ohlcv/day` row first; the line "CoinGecko is the source of every price and every token death date." | "CoinGecko es el núcleo: el precio de cada día y el día en que murió cada token." <br>*CoinGecko is the core: every day's price, and the day each token died.* | Browser, github.com, logged out | LIVE |
| 13 | 2:00 | 10 | D. Books `/w/5FZf…ftiJ/books` | The token table, columns TOKEN · bought · sold · PnL · held · swaps · last day · status. MIHAO row in view (swaps **50**). | "Y tus libros: una fila por token. Lo que compraste, lo que vendiste, la ganancia, lo que todavía tenés." <br>*And your books: one row per token. What you bought, what you sold, the profit, what you still hold.* | CDP pass D | BOOKS |
| 14 | 2:10 | 12 | D. Books, keyboard | Press `s` to cycle the sort, `/` and type `dood` (or sort by status) so a dead token shows. The status column marks the tokens that stopped trading. | "Costo promedio móvil. Lo ordenás, lo filtrás. Los tokens que dejaron de operar, marcados." <br>*Moving-average cost basis. Sort it, filter it. The tokens that stopped trading, marked.* | Same take | BOOKS |
| 15 | 2:22 | 6 | D. Books footer | The coverage line and `lastSyncedAt`. | "Abajo, siempre: qué cubre y cuándo se actualizó." <br>*At the bottom, always: what it covers and when it was last synced.* | Same take, scrolled to the end | BOOKS |
| 16 | 2:28 | 6 | T. Positioning | White on black: **"Not another 2026 Wrapped."** | "No es otro Wrapped de 2026." <br>*Not another 2026 Wrapped.* | Title card | — |
| 17 | 2:34 | 10 | T. End card | `solana-wrapped-rosy.vercel.app`, `github.com/frosimanuel/solana-wrapped`, "Powered by CoinGecko API" lockup (`public/brand/coingecko-api-lockup.svg`). | "Es tu año, en un archivo que te llevás. Probá con tu billetera." <br>*It's your year, in a file you keep. Try your own wallet.* | Title card | — |

Total 164 s = **2:44**. Order of the argument: door (1–2) → the file (3–6) → the prompt answered by the owner's model,
citing fields (7–9) → the public format (10–12) → the books (13–15) → the positioning line (16–17).

## 2. Every number, and where it is verified

All from `fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json` (identical on `main` e5910c8 and on
`receipt/surface` d5f8012). The receipt column is what `buildReceipt` + `toMarkdown` print for that fixture
(`lib/receipt/build.ts`, `lib/receipt/markdown.ts`, PR #6), rendered offline on 2026-12-14 with zero provider calls.
Gate: `pnpm check:receipt` (PR #6, `lib/receipt/honesty.ts`) fails if any number in `receipt.md` is not a Report value.
The deck side is pinned by `tests/lib/slides/deck-real.test.ts` (screen order) and printed by
`lib/slides/view-model.ts`.

| Shot | Shown or said | Field | Value in the fixture |
|---|---|---|---|
| 2a | $68,315 moved | `extras.totals.volumeUsd` | 68315.48 |
| 2b, 4 | $9,672 left behind | `extras.counterfactuals[41].missedUsd` | 9671.54 |
| 2b, 5 | sold Nov 10, 5 days, 12x | `extras.counterfactuals[41].soldAt`, `.daysBetween`, `.multiple` | 2026-11-10, 5, 12.196 |
| 2c | +$4,552 result | `extras.pnlTotalUsd` (= `extras.solStory.yourResultUsd`) | 4552.10 |
| 2c | The One That Got Away | view model `persona.data.archetype.title` | "The One That Got Away" |
| 3 | window 2026-01-01 to 2026-11-13 | receipt `window`; `coverage.windowEnd` | 2026-11-13 |
| 3, 6 | 5,000 transactions | `coverage.transactions`, `coverage.truncated` | 5000, true |
| 3, 6 | 60 of 161 tokens priced | `coverage.tokensPriced`, `coverage.tokensRequested`, `coverage.pricingBudgetHit` | 60, 161, true |
| 13 | MIHAO 50 swaps | `extras.topTokens[0].swaps` | 50 |
| 14 | tokens that stopped trading | `extras.graveyardDetails[0..3]` (CHIMP, DOOD, PLTR, MANDO); deck "4 of 25" | 4 |

The VO speaks only 5,000, 60 and 161. Everything else is on screen, printed by the app or by the receipt.
The model's answer (shots 8–9) is checked number by number against this receipt before the take is used
(section 4, shot 8). Expected fields a correct answer to question 1 cites, for that check:
`extras.sellStats.missedTotalUsd` $32,526.12, `extras.counterfactuals[41].missedUsd` $9,671.54,
`extras.win.profitUsd` $5,666.07 (`extras.win.multiple` 13.87), `extras.sellStats.savedTotalUsd` $12,843.56.

## 3. Cut order and fallbacks

**If it runs long** (cut in this order, stop as soon as it fits):

| Step | Cut | Saves | Runtime after |
|---|---|---|---|
| 1 | Shot 11 (`llms.txt`) | 6 s | 2:38 |
| 2 | Shot 9 split to 5 s (keep the composite, drop the VO line, keep the caption) | 5 s | 2:33 |
| 3 | Shot 6 (limits) to 6 s: keep the two lines, VO only "Y dice lo que no cubre." | 4 s | 2:29 |
| 4 | Shot 15 (books footer) | 6 s | 2:23 |
| 5 | Shot 16 merged into 17 (positioning line becomes the end card's headline) | 6 s | 2:17 |

Keep shot 12 (CoinGecko README) to the end: it is the CoinGecko judges' proof that their API is the core.

**If a surface is not in production when recording starts:**

- **[BOOKS] missing** (most likely; `ledger/v1` had no commits at writing time): drop shots 13–15 (−28 s → **2:16**).
  The close (16–17) follows shot 12 directly. Do not show the books from a preview URL or behind a flag.
- **[RECEIPT-PAGE] missing, [#7] live:** replace shot 3 with a terminal take, same 10 s, same VO:
  `curl -OJ https://solana-wrapped-rosy.vercel.app/api/receipt/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ` then
  `curl -OJ "…?format=json"`, then `ls receipt-5FZf-ftiJ.*`. Shots 4–6 are then the downloaded `receipt.md` opened in a
  markdown preview (the file the app served, unchanged). Caption shot 3: "Download from the live app."
- **[#7] missing** (endpoint, schema and `llms.txt` all 404): shots 3–11 cannot be recorded honestly. Fall back to v4
  without its mint (v4 shots 1–9 and 11–13, about 2:05), with v4's own checklist. Fix v4 shot 5 first: it says "Two of
  its top tokens stopped trading"; the fixture and the deck now say **4 of 25**. Do not narrate a receipt the judge
  cannot download.

## 4. Recording checklist (tick per shot)

**Before any take**

- [ ] `git status -sb` on `main` shows nothing ahead, and the Vercel deployment for that hash is Ready.
- [ ] `curl -s -o /dev/null -w '%{http_code}'` returns 200 for `/w/5FZf…ftiJ`, `/api/receipt/5FZf…ftiJ`,
      `/schema/receipt.v1.json`, `/llms.txt`, `/w/5FZf…ftiJ/receipt`, `/w/5FZf…ftiJ/books`. Any non-200 → section 3.
- [ ] Download `receipt-5FZf-ftiJ.md` from production; `cmp` it against the file used in the model recording. Must be
      byte-identical (the endpoint is byte-stable per PR #7).
- [ ] Browser profile: clean, no extensions, no bookmarks bar, no notifications, zoom 100%, light/dark as the app
      defaults. Never a `localhost`, preview or `vercel.app/_…` URL in the address bar.
- [ ] Nowhere on screen in any shot: a rank or percentile, the devnet mint or "Keep it on-chain", head to head, a
      connected wallet balance, `.env`, an API key, a terminal history line with a key.

| # | Viewport | Scroll / state | Must be visible | Must not appear | ✓ |
|---|---|---|---|---|---|
| 1 | D 1920 x 1080 | Landing top, empty field | Address field, "Show my year", CoinGecko attribution | A connected wallet, a cookie or toast banner | [ ] |
| 2 | P 375 x 812 @2x, `prefers-reduced-motion: reduce` | Each screen after its number settles | $68,315 · $9,672 · The One That Got Away + +$4,552, CoinGecko attribution on each | A half-counted number, the rank screen, the mint block | [ ] |
| 3 | D | Page top | Wallet, window line, coverage line, both download buttons | A 404, `RECEIPT_EXPIRED`, the browser's download bar covering the header | [ ] |
| 4 | D | Section `what-if` at mid-frame | "$9,672: left behind by selling too early", the Method line with `ohlcv/day` | Partial table rows cut at the fold edge (re-frame) | [ ] |
| 5 | D | Amounts table, row `extras.counterfactuals[41]` at mid-frame | Field name, MIHAO, 2026-11-10, $9,671.54, the two rows below | — | [ ] |
| 6 | D | End of file | `truncated` and `pricingBudgetHit` lines with 5,000 and 60 of 161 | — | [ ] |
| 7 | R, owner's screen | Chat empty, then attachment + prompt | The file name `receipt-5FZf-ftiJ.md`, the first instruction line in full | The model vendor's account name, email, other chats in a sidebar | [ ] |
| 8 | R | Answer streaming | At least three numbers each followed by a field name in backticks | **Any number in the answer that is not in the receipt, or a field path that does not exist → discard the take and re-run** | [ ] |
| 9 | Composite | — | The same field path and the same value on both sides | A mismatch of even one cent | [ ] |
| 10 | D | JSON top | `title`, root `description` with "version 2 at a new schema URL" | Raw minified JSON on one line (turn pretty-print on) | [ ] |
| 11 | D | Top of `llms.txt` to the instruction | The instruction, verbatim | — | [ ] |
| 12 | D | README scrolled to "How CoinGecko API is used" | The heading, the first sentence, the endpoint table | A GitHub login avatar, an unmerged-branch banner | [ ] |
| 13 | D | Table top | All eight column headers, MIHAO row with swaps 50, CoinGecko attribution | Horizontal page scroll, a loading skeleton | [ ] |
| 14 | D | After `s` and `/` | The sort indicator changing, a dead-token row with its status | An empty filter result | [ ] |
| 15 | D | Page bottom | Coverage line and `lastSyncedAt` | — | [ ] |
| 16–17 | Title cards | — | Exact line "Not another 2026 Wrapped.", live URL, repo URL, CoinGecko lockup (official SVG, not redrawn) | Any number | [ ] |

**Shot 8, the model take.** Paste the output of `buildPrompt(receipt)` (`lib/receipt/prompt.ts`: the instruction,
the six questions, then the receipt) or, if the receipt page offers a "copy prompt" button, that text. Any model the
owner runs is fine; name it in the on-screen tag if the vendor UI shows it anyway. Record the whole answer, then use
the question-1 part. Before keeping the take, list every number in it and find each one in `receipt-5FZf-ftiJ.md` by
the field it cites. One miss discards the take: the video's claim is that it cites fields correctly.

## 5. Voiceover notes

- **Pace:** about 2.3 spoken words per second (numbers counted as spoken words). At that pace every line fits its
  shot, most with 1.5 s or more of air; shots 2 and 11 are tight, read them briskly. Record each
  line as its own clip, so a cut in section 3 never cuts a sentence.
- **Breathe** at: the end of shot 2 (the turn from "another Wrapped" to "the door"), between the two sentences of
  shot 8, before shot 13 ("Y tus libros"), and a full second of silence before shot 16.
- **Numbers in Spanish:** "cinco mil transacciones", "sesenta de ciento sesenta y uno". Dollar figures ($9,672,
  $9,671.54) are never read aloud; they are on screen.
- **On-screen text only, never spoken:** field paths (`extras.counterfactuals[41].missedUsd`), file names, URLs,
  the schema's JSON, "Pre-recorded. The app never calls a model.", "Download from the live app." (fallback), the
  end-card URLs.
- **Tone:** shots 1–2 light, almost dismissive; 3–9 plain and slow, this is the claim; 16 flat, one breath.
- **No voice?** The captions carry everything (section 6); the runtime does not change.

## 6. Muted-viewing sanity

- English captions burned in for every VO line (the English rendering in section 1), bottom third, at least 40 px at
  1080p, white on a 60% black box. Judges read English; the voice is Spanish, so the captions are the script.
- Every claim also has its evidence on screen in the same shot: $9,672 (shots 2, 4), the field name (5, 9), the
  limits (6), "never calls a model" (7, as a tag), version 2 policy (10), CoinGecko endpoints (4, 12), the books
  columns (13). Test: watch the final cut muted end to end; any claim you cannot see on screen gets a caption or goes.
- CoinGecko attribution is visible in every shot that shows app data (it is on every deck screen, the receipt header
  and footer, and must be on the books page), and on the end card.
- Export: 1920 x 1080, H.264, 30 fps; upload unlisted, check the captions survived the platform's re-encode on a phone.
