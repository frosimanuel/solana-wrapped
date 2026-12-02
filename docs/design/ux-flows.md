# Solana Wrapped: UX flows, states, input, gestures, accessibility, share

Status: spec for builders, written 2026-12-01. Mobile first at 375 px wide, then desktop. Plain language.
Scope: behavior and copy. Visual system stays in `docs/design/slides.md`.

## 0. How to read this doc

Authority order: `docs/VISION.md` > `docs/DECISIONS.md` > `docs/content/slides-copy.md` > code > `docs/design/slides.md` (layout and look only).
Every "Now:" line describes current behavior and cites `file:line`. Every "Spec:" line is what builders must make true.
Where code and slides.md disagree, a "Winner:" line says which wins and why. Line numbers are from the working tree on 2026-12-01 and drift; the file name is the stable part.

Rules that apply everywhere:
- One primary action per screen. Secondary actions are text links, never filled buttons.
- Product copy never says "credits". The API-call count is "N CoinGecko API calls" (D-018).
- Gain and loss are never shown by color alone: `▲ +` / `▼ -` plus the words Realized / Unrealized.
- Attribution lockup ("Powered by" + CoinGecko API logo, one link, constant in `lib/content/attribution.ts`) is on every slide, every card, every error screen and the share page (D-015).
- No sentence in the product may claim "nothing is stored" (see risk R5). Allowed claim: "Public on-chain data only. We keep your share card, nothing else."

## 1. Flow map (words)

### 1.1 The whole journey in ten lines

1. Landing `/`: one input, one primary button "Show my year", then wallet buttons under "or connect a wallet" (one per detected wallet, named as the wallet names itself), and the link "See an example wallet".
2. Paste an address (or connect a wallet) and submit; the browser goes to `/w/<address>`.
3. The page first asks for a finished report from cache (`GET /api/report/<address>`); a hit skips loading entirely.
4. On a miss: `POST /api/report/start` returns a job id, then `POST /api/report/<id>/step` repeats until done (six stages).
5. Loading screen shows five plain-language lines, a progress bar and the live counts the server really reports.
6. `GET /api/report/<id>` returns the report and the deck opens at slide 1 (tap, swipe, keys; no autoplay).
7. The last slide is the share card with one Share action; the closing slide before it summarizes.
8. Share creates `/s/<shareId>` (90 days), then uses the device's best path: native share sheet, else copy link, plus image download.
9. A visitor opens `/s/<shareId>`: sees the card as text and image preview, one primary action "Make yours" to `/`, one secondary "See a demo".
10. Any failure lands on one of thirteen error screens (section 3.3), each with a single recovery action.

### 1.2 Landing
- Now: `app/page.tsx` renders `components/landing/Landing.tsx`. h1 "Your Solana" + "year." (`Landing.tsx:26-29`), paragraph "Paste any wallet and see its 2026, including the tokens that died on it." (`Landing.tsx:31`), `LandingForm`, and footer (`Landing.tsx:38-41`): `Attribution` plus "Public on-chain data. Not financial advice." Form (`components/slides/LandingForm.tsx:36-66`): label "Solana wallet", input with placeholder "Paste any address", filled button "Show my year", then `ConnectButton`, then "No wallet at hand?" and the link "See an example wallet".
- Now: there is no Paste button. The input takes the browser's normal paste (Ctrl+V or long-press). The landing page does not read the clipboard (no `readText` call in `components/`, `lib/` or `app/`, checked 2026-12-02).
- Spec: keep. Focus order: input, Show my year, wallet buttons (if any), See an example wallet, attribution link.
- Spec: Show my year is the only filled button. Wallet buttons and "See an example wallet" are text (`WORD` in `ConnectButton.tsx:11`, `LandingForm.tsx:63`). No hero with two buttons (VISION front-end method).

### 1.3 Loading
- Cache fast path first: `GET /api/report/<address>` (`lib/slides/report-client.ts:151-158`). A hit shows the deck with no loading screen.
- Job: start, then step calls back to back with no fixed interval. Wait between steps is the server's `retryAfterMs` (250 ms repeat of the same stage, 1500 ms when another call holds the lease), else 1500 ms if the next stage did not change, else 0 (`report-client.ts:45-48, 200-205`).
- Durations (from `docs/research/deploy.md:41-50`): cached wallet answers in 0.2 to 0.35 s per call. A small wallet (35 tx) took 6 steps of 0.37 to 4.19 s each. A full Helius page of 1,000 transactions is about 1 s (CLAUDE.md). Copy promises "up to a minute" (`LOADING_NOTE`, `lib/slides/copy.ts:111-112`). History cap is 5,000 transactions, oldest first (D-013).
- Per-step visibility, what the user sees:

| Server stage | Line highlighted | Text (from `LOADING_LINES`, `copy.ts:103-109`) | Count shown |
|---|---|---|---|
| classify, fetch-events | 1 | "Reading your transactions from the Solana chain... (found {N} so far)" | transactions |
| normalize, price | 2 | "Pricing {N} tokens with CoinGecko's daily history..." | tokens |
| metrics | 3 | "Checking which tokens survived..." | none |
| (none) | 4 | "Comparing you with {N} wallets..." | wallets in the sample |
| render | 5 | "Writing your punchlines..." | none |

- Now: `STAGE_LINE` maps metrics to line index 2 and render to 4, so line 4 ("Comparing you") is never the active line (`ReportRunner.tsx:15-22`). That line is also left out of the list unless the sample is real (`hasRealSample`, `states.tsx:95`; `COMPARE_LINE_INDEX = 3`, `states.tsx:28`), so a placeholder sample shows four lines. Winner: code. Never invent a number: show `{N}` only when `progress.counts` carries it (`report-client.ts:98-115`), otherwise drop the parenthesis.
- Now: each line has a text marker in an `aria-hidden` span (`components/slides/states.tsx:86, 109-112`): done = "✓", active = "→" plus a short drawn rule under its text (`states.tsx:114`), pending = no marker and dimmed text. The active line has `aria-current="step"` (`states.tsx:105`). The loading screen has no icons and no spinner.
- Decided: text markers only. `docs/design/style.md` bans icons and loaders that do not reflect a real step, so no spinner or waiting dot is added. A pending line still must not rely on color alone (WCAG 1.4.1): its position under the active line and the missing marker carry the state.
- Slow notice: after 25 steps (`DEFAULT_SLOW_AFTER`) show `SLOW_NOTE`. Slides.md wants elapsed seconds after 20 s. Winner: code (attempt count is deterministic and testable); add no timer.
- Stall: after 90 steps (`DEFAULT_MAX_ATTEMPTS`) the `slow` error screen with "Keep waiting" resumes the same job id (`ReportRunner.tsx:71-76, 117-120`).
- Refresh or Back during loading: Now: the job id lives only in a ref (`ReportRunner.tsx:46`), so a refresh starts a new job. Spec: store `{address, jobId}` in `sessionStorage` (wrapped in try/catch) and resume it; ignore a stored id older than 24 h (`JOB_TTL`).
- Leaving the page: Spec: no confirm dialog. The job continues server-side for its 65 s lease and the next visit hits the cache once done.

### 1.4 Slides
- Deck: 11 slides for a normal wallet; 3 for zero activity (intro, "nothing happened" totals, closing; D-014). Order and copy: `docs/content/slides-copy.md`.
- Now: tap zones are 35% left (previous) and 65% right (next) (`StoryShell.tsx`, `tap-prev` and `tap-next`). Brief said left third. Winner: 35/65 as built and as in slides.md; it is close to the brief and gives a bigger thumb target on the right. Keep.
- Swipe: horizontal only, `touchend` based. Distance at least 48 px, or speed at least 0.3 px/ms with at least 16 px and 20 ms (`StoryShell.tsx` constants). Spec: keep. Vertical movement larger than horizontal never changes the slide (so a slide with scrolling content stays scrollable).
- Keyboard (window level): ArrowRight, Space, Enter = next (ignored when the focused element is a link or button); ArrowLeft = previous; Home, End = first and last; `i` = toggle "How we computed this" drawer. Spec: add Escape = close the drawer, and when no drawer is open Escape moves focus to the Exit control (below).
- Progress indicator: `<ol aria-label="Progress">` of 44 px buttons with a 4 px bar, "Slide N of M: title", `aria-current="step"`. Now: fill is `i <= index`, so current and seen look the same. Winner: slides.md (current brighter). Spec: seen = 60% text color, current = full text color plus 6 px height, unseen = 20%.
- Back: previous slide; on slide 1 the left tap and ArrowLeft do nothing (no wrap).
- Skip to end: Now: only dots, End key and the share slide. Spec: a text control "Skip to end" is not added (it undermines the deck); the End key and the dots stay. Decision rationale: judge may be in a hurry, and the dots already give a one-tap path.
- Exit: Now: none (no close, no wordmark). Winner: slides.md (top bar with wordmark and close). Spec: top-left wordmark link "Solana Wrapped" is the exit to `/`, 44 px tall; no confirm dialog. On the report page the ConnectChip moves into the top bar's right side so nothing is fixed on top of the dots (`ReportRunner.tsx:130-132` and the `top-2` demo chip both overlap the dots now).
- Autoplay: none. Recommendation held: hold-to-pause is unnecessary because nothing auto-advances (D-017 / slides.md section 1).
- Format: story format (one idea per full-height frame), not a scroll page. Body content that overflows the 375 x 640 viewport scrolls vertically inside the frame. Now: content has `pointer-events-none` with only `a` and `button` re-enabled, which probably blocks touch scroll of an `overflow-y-auto` body (`StoryShell.tsx`). Spec: remove `pointer-events-none` from the scroll container; put the tap zones in a layer that does not cover the scrolling body's pointer scrolling (use `touch-action: pan-y` on the body and decide tap vs scroll by movement under 10 px).
- Safe areas: Now: none. Spec: shell padding `padding-top: max(12px, env(safe-area-inset-top))`, `padding-bottom: max(12px, env(safe-area-inset-bottom))`, left and right `env(safe-area-inset-*)`; `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` (no viewport export exists in `app/` today, grep 2026-12-01). Frame height `100dvh`, never `100vh`.
- Desktop: 9:16 frame centered, chevron buttons outside the frame, keyboard as above (`StoryShell.tsx`). Keep. At 1024 px and up the side area carries nothing else (no card grids).

### 1.5 Final card and share
- Last slide "Your share card": shows the card (HTML model of `lib/card/model.ts`) and `ShareActions`.
- Spec for the card slide, top to bottom: card image preview (an `<img>` of `/s/<id>/opengraph-image` once the link exists; before that the HTML card), primary button "Share", under it two text links "Copy link" and "Download image", then attribution.
- Share sequence: tap Share, button reads "Making your link...", `POST /api/share` with the job id returns `{shareId}`.
  1. If `navigator.canShare` and `navigator.share` exist (iOS Safari, Android Chrome): open the native sheet with `{title, text, url}`. On iOS Safari and Android Chrome add the PNG as `files` when `navigator.canShare({files})` is true. If the user cancels (`AbortError`), do nothing and keep the button as "Share".
  2. Else (desktop): copy the link to the clipboard and show "Link copied." for 4 s, with the X link visible.
  3. If clipboard write fails: show a read-only input with the link, selected on focus, text "Copy this link to share your card." (as built).
- Now: only the clipboard path exists, there is no Web Share, no X intent, no preview image, no way to copy again (`components/slides/ShareActions.tsx`). Winner: this spec; slides.md already wants a preview.
- Copy-link button states: idle "Copy link", working "Copying...", copied "Link copied." (aria-live polite, reverts after 4 s, re-clickable), failed "Copy failed. Select the link below." with the readonly input.
- Download: Now the Download link is `<a href="/s/<id>/opengraph-image" download="solana-wrapped.png">` and renders only in the `ready` phase, so when sharing is off (`CACHE_UNAVAILABLE`) the notice promises a download that is not there. Spec: when sharing is off, render the card as an `<img>` generated without a share id (client-side from the report, or the same route with the job id) and keep Download. If that is not buildable before Dec 15, change `SHARING_OFF_NOTICE` to "Sharing is off right now, so there is no link to copy." and drop the download promise.
- iOS Safari: `download` attribute on a cross-route image often opens the image instead of saving. Spec: when the user agent is iOS Safari (or `navigator.share` with files fails), the Download link opens the image in the same sheet with the hint "Touch and hold the image, then tap Save to Photos." The card preview `<img>` must not have `-webkit-touch-callout: none` or `user-select: none`, so long-press works.
- Android Chrome: native share with file works; Download link saves to Downloads.
- Desktop: Share button copies the link; Download saves the PNG; X link opens a new tab.
- X intent: `https://x.com/intent/post?text=<text>&url=<shareUrl>` (the older `https://twitter.com/intent/tweet` also redirects; unverified which one is stable, builder confirms by opening both once). Text is built from the card model, at most 200 characters, never contains "Spotify" or "first". Template: `{bestMoment sentence, up to 100 chars} Check your Solana year.` Example: "I sold WIF 4 days before a 10x. Check your Solana year." The URL is passed separately so it does not count in the 200.
- Demo mode: Now: no share at all (`app/w/[address]/page.tsx` passes no `getJobId`, so `ShareActions` returns null). Spec: in demo mode the card slide shows the card and a primary button "Make yours" to `/`, plus "Download image" using a bundled static PNG of the demo card. This closes risk R1.

### 1.6 Visitor opens a share link (`/s/<shareId>`)
- Now: server-rendered article (label, headline, lines, token chips, `handle · year`), one "Make yours" link to `/`, attribution (`app/s/[shareId]/page.tsx`). Metadata title "<handle>'s Solana year, wrapped", `summary_large_image`.
- Spec additions: below the card, one sentence "Paste any Solana address to see your own." (no second button). A text link "See a demo" to `DEMO_HREF`. Primary stays "Make yours".
- Not found: Now "We could not find that card / The link may be old or mistyped. Nothing was stored about you." Fix the second sentence (false: the report is cached 7 days and the share payload 90 days). New copy: "The link may be old or mistyped. Share links stay up for 90 days." Action: "Make yours".
- Privacy: `SharePayload` keeps the full address server-side for 90 days (`lib/api/share-card.ts`); the page and image show only `Hq48…cR3e`. State this in the README and in the share slide drawer ("We keep the card and the wallet address behind it for 90 days"). Open question Q3.
- OG image: 1200 x 630 PNG, nodejs runtime, 1.24 s, 70 KB measured (`docs/research/deploy.md`). Content: headline stat (priority: percentile "Top N%" if at least 5 swaps and not placeholder, then counterfactual multiple, then swap count, then graveyard count, then "No swaps yet"), up to 3 lines, up to 3 dead-token chips, `Hq48…cR3e · 2026 so far`, attribution lockup. Alt text: "Solana Wrapped card for Hq48…cR3e: <headline> <label>. Powered by CoinGecko API." (`lib/card/model.ts`). Cache: `public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800`; fallback card returns 200 with `max-age=60` (`lib/card/respond.tsx`). Spec: a fallback card must not be shown as if it were the user's card: it carries "Solana Wrapped" and the line "Check your Solana year" with no numbers.
- Story variant 1080 x 1920 (slides.md section 4): not built; remains an open question (Q4).

### 1.7 Connect wallet path
- Now: `ConnectButton` lists Wallet Standard wallets with `standard:connect` and a `solana:*` chain; read-only, address only (`components/wallet/WalletProvider.tsx`). With wallets it shows the line "or connect a wallet" and one text button per wallet, named as the wallet names itself (`ConnectButton.tsx:87-93`).
- Back is safe: navigation happens only in the click handler after `connect()` resolves, never from an effect (`ConnectButton.tsx:129-138`). If a wallet is already connected when landing mounts, the row reads "Connected: Hq48...cR3e" with the text links "View your report" and "Disconnect" (`ConnectButton.tsx:42-50`), not an automatic jump.
- No wallet, desktop: "No wallet found" plus the link "Get Phantom" (`ConnectButton.tsx:77-80`).
- No wallet, phone (user agent matches Android, iPhone, iPad or iPod): "No wallet in this browser. Paste an address above, or open this page in" followed by the links "Phantom" and "Solflare" (`ConnectButton.tsx:63-70`). Each opens the current page in the wallet's in-app browser: `https://phantom.com/ul/browse/<encoded page url>?ref=<encoded origin>` and `https://solflare.com/ul/v1/browse/<encoded page url>?ref=<encoded origin>` (`lib/solana/wallet/deeplinks.ts:11-17`, formats read from the wallets' docs on 2026-12-01). Not yet tried on a real phone: that is a manual check (section 10). Paste stays the primary path (VISION).
- Wallet shares no account: "The wallet did not share an account." (`WalletProvider.tsx:103`). Connect throws: "Could not connect. Try again or paste an address instead." (`WalletProvider.tsx:112`).
- Test network: when the account lists only `solana:devnet` or `solana:testnet` (`isTestNetworkOnly`, `deeplinks.ts:25-30`), the page does not navigate (`ConnectButton.tsx:135`) and shows "Your year in review reads mainnet only. This wallet is on a test network." (`ConnectButton.tsx:53`).
- Chip size: `min-h-11` (44 px) (`ConnectChip.tsx:8`).

## 2. Screens and ownership

Landing `/`; Report `/w/<address>` (loading, error, deck); Demo `/w/<DEMO_ADDRESS>?demo=1`; Share page `/s/<id>`; image `/s/<id>/opengraph-image`; drawer "How we computed this" (Sheet, right, all widths; code wins over slides.md's bottom drawer, decision recorded in `ProvenanceDrawer.tsx`).

## 3. State tables

### 3.1 Landing

| State | What the screen shows | Exact copy | The one action |
|---|---|---|---|
| Idle | Input, buttons | "Paste any address" placeholder | Show my year |
| Typing, invalid (after blur or submit) | Inline error under input, `role="alert"`, meta-size text under the rule, no icon | see 4.1 | Fix the input (focus stays in it) |
| No wallet | see 1.7 | | Paste address |
| Example wallet | Link under the connect control (`LandingForm.tsx:61-66`) to mihao, `EXAMPLE_WALLET_ADDRESS` (`lib/slides/demo.ts:15`, D-033) | "See an example wallet" | Open the example wallet |
| Rate-limited, budget exhausted, too large | Surface on the report screen, not on landing (the check happens in `start`) | | |

### 3.2 Report screen states (loading and deck)

| State | What the screen shows | Exact copy | The one action |
|---|---|---|---|
| Idle / cached | Deck opens at slide 1 | Intro headline from `copy.ts` | Tap or swipe |
| Loading | Title, short address, five lines, progress bar, `LOADING_NOTE` | "Busy wallets can take up to a minute. Your report is kept 7 days, a share link 90 days. No wallet connection is stored." (`copy.ts:111-112`) | none (wait) |
| Partial data (top tokens only priced) | Notice on totals slide only | `PARTIAL_NOTICE`: "We priced the top {N} tokens. Smaller ones are left out of the dollar numbers." | Next slide |
| Truncated history | Notice on totals slide | `TRUNCATED_NOTICE`: "This report covers Jan 1 to {date} only, because the wallet has a very long history." | Next slide |
| Empty (no 2026 activity) | 3-slide deck; totals slide is the empty state | Intro `empty`: "No trades found for this wallet in 2026. Try another address, or come back after your first trade." | Try an example wallet (the single action; Now the `no-activity` ErrorCase is never produced, `report-client.ts:50-63`, so builders wire the report's zero-activity flag to this deck, not to an error screen) |
| Fallback mode (no Helius key) | Banner on totals slide | `FALLBACK_BANNER`: "Some meme-coin trades from launch sites may be missing, so this report can be a little incomplete." Now `coverage.fallbackMode` is hardcoded false (`lib/report/stages/assemble.ts:171`) and a missing key throws `MissingApiKeyError` that ends as "unknown" (`lib/clients/helius.ts:201-202`). Spec: catch it in `fetch-events`, set `fallbackMode: true`, continue with CoinGecko wallet trades. | Next slide |
| Sharing off | Share slide shows the notice | `SHARING_OFF_NOTICE` | Download image |
| Demo mode | Chip "Demo data, not a real wallet" moved into the top bar; full deck from `demo-report.json`, no network | | Make yours |
| Connected | Chip "View your wallet's report (Hq48...cR3e)" or "your wallet" | | none (chip is a link, not a button) |

### 3.3 Error codes and screens

All error screens are `role="alert"`, show h1 "Your Solana year, wrapped", the address in mono (when known), title, body, one button, attribution. Copy is `ERROR_COPY` (`lib/slides/copy.ts:140-211`) unless noted.

| API code (`lib/api/errors.ts:23-46`, plus job-state codes) | HTTP | Client case (`report-client.ts:50-63`) | Title | Body | Single action |
|---|---|---|---|---|---|
| INVALID_ADDRESS | 400 | invalid-address | That does not look like a wallet | Solana wallet addresses are 32 to 44 letters and numbers. Check for a missing character. | Try again (back to `/`) |
| INVALID_INPUT | 400 | invalid-address | same | same | Try again |
| NOT_A_WALLET_TOKEN_ACCOUNT | 422 | not-a-wallet | That is a token or app, not a wallet | That address belongs to a token or an app, not a wallet. Paste the wallet that holds it. | Try again |
| NOT_A_WALLET_PROGRAM | 422 | not-a-wallet | same | same | Try again |
| JOB_NOT_FOUND | 404 | job-expired | That report has expired | Reports are only kept for a short while. Start it again and it will be ready in about a minute. | Start again |
| REPORT_NOT_READY | 409 | not-ready | Almost there | That report is not finished yet. Give it a moment and check again. | Check again |
| RATE_LIMITED | 429 | rate-limit | Too many reports from your connection | see below | see below |
| BUDGET_EXHAUSTED | 429 | budget-exhausted | We hit today's data limit | New wallets are paused until tomorrow so we stay inside our data plan. Saved reports and the example wallet still work. | Try an example wallet |
| WALLET_TOO_LARGE | 422 | wallet-too-large | This wallet is too busy for us | This wallet has more activity than we can process right now. Your address is fine. Try the example wallet to see how a report looks. | Try an example wallet |
| CACHE_UNAVAILABLE | 503 | busy | The service is busy right now | Too many people are using it at once. Your address is fine. Try again in a minute. | Try again |
| JOBS_UNAVAILABLE | 503 | jobs-off | New reports are off on this demo | New reports are switched off here. The example wallet is ready to view. | Try an example wallet |
| INTERNAL_ERROR | 500 | unknown | Something went wrong on our side | We could not finish your report. Your address is fine. Try again in a minute. | Try again |
| STAGE_FAILED, REPORT_INVALID (job state, `lib/report/job.ts:153-159, 189`; not in `ApiErrorCode`) | n/a | unknown (default) | same | same | Try again |
| NETWORK (client only, `report-client.ts:66`) | n/a | offline | No connection | You seem to be offline. Check your connection. | Try again |
| SHARE_NOT_FOUND | 404 | not on the report screen; share page "not found" (1.6) | | | Make yours |
| (missing Helius key) | n/a | not an error; fallback mode (3.2) | | | |

Fixes required in the copy:
- `unknown` body: done in code. The shipped body is "We could not finish your report. Your address is fine. Try again in a minute." (`copy.ts:208`). It no longer says "nothing was stored".
- `job-expired` body "kept for a short while" is fine; say "for a day" only if Q2 confirms.
- RATE_LIMITED, as built: the title is "Too many reports from your connection" (`lib/slides/copy.ts:156-160`). The wait is the Retry-After header, or `RATE_LIMIT_DEFAULT_WAIT_SECONDS` = 60 when the header is missing (`components/slides/states.tsx:35-40`). The limit is a fixed hourly window (defaults 10 starts and 120 steps per hour per IP, `lib/report/constants.ts:36-37`; `Retry-After` can be about 60 minutes). When the wait is 90 s or less (`RATE_LIMIT_COUNTDOWN_MAX_SECONDS`, `copy.ts:214`), the button is disabled and reads "Retry in {N}s" (`RATE_LIMIT_RETRY_LABEL`, `copy.ts:224`) until the countdown reaches zero, then reads "Try again"; it resumes the same job (`ReportRunner.tsx:117-119`). A secondary outline button "Try an example wallet" sits beside it (`states.tsx:165, 175-179`). When the wait is longer than 90 s, the body is `RATE_LIMIT_LONG_COPY` ("You have used this connection's reports for the hour. You can try again in about {minutes} minutes."), there is no countdown, and the one button is "Try an example wallet" (`copy.ts:217-221`; `ReportRunner.tsx:105-107`). No enabled retry is offered that would fail straight away.
- Demo wallets are exempt from the limiter and the breaker (`app/api/report/start/route.ts`), so the demo action never fails for these reasons.
- `no-activity` and `missing-key` ErrorCases are dead code; delete them or wire them as in 3.2.

### 3.4 Share states

| State | Shows | Copy | Action |
|---|---|---|---|
| Idle | Card, Share primary | "Share" | Share |
| Working | Button disabled | "Making your link..." | none |
| Copied | Toast in place | "Link copied." | Share again (still enabled) |
| Clipboard failed | Read-only input | "Copy this link to share your card." | Select and copy |
| Error | Inline | "We could not make a link just now. Try again in a moment." | Share |
| Sharing off | Notice | `SHARING_OFF_NOTICE` | Download image |
| Demo | Card, no link | | Make yours |
| Share page not found | see 1.6 | | Make yours |

## 4. Input handling

### 4.1 Address validation feedback
Now: validation only on submit; errors in `role="alert"` with `text-loss` (`LandingForm.tsx:20-31, 52-56`). Rules from `lib/solana/address.ts`: empty, EVM (`0x` + 40 hex), invalid base58 (`isAddress`).

Spec (validate on blur and on submit, never per keystroke; trim whitespace and a trailing newline on paste):

| Input | Message | Source |
|---|---|---|
| Empty | "Paste a Solana wallet address." | `address.ts` |
| Starts with `0x` and 42 chars | "That looks like an Ethereum address. Paste a Solana address." | `address.ts` |
| Contains characters outside base58 (`0`, `O`, `I`, `l`, symbols) | "That is not a valid Solana address. Solana addresses use letters and numbers, without 0, O, I or l." | new |
| Shorter than 32 or longer than 44 | "That is not a valid Solana address. It should be 32 to 44 characters; this one has {n}." | new |
| Valid base58 and length but fails `isAddress` | "That is not a valid Solana address." | `address.ts` |
| Looks like a URL or contains spaces inside | "Paste only the address, without a link or spaces." | new |
| `.sol` name | "Names like name.sol are not supported yet. Paste the address." | new (open question Q5 if we want to support it) |
| System accounts (`1111...`, token program, etc.) | Passes client validation; server returns NOT_A_WALLET_* later. Spec: block the well-known list client-side with "That is a system address, not a wallet." | new |

Error presentation: meta-size text under the rule, no icon, associated with the input via `aria-describedby`, `aria-invalid="true"` on the input, focus stays in the input (`components/ui/input.tsx:28-31`, `LandingForm.tsx:47-53`).

### 4.2 Paste from clipboard
- Now: no Paste button and no clipboard read on the landing page. The input takes the browser's normal paste (Ctrl+V, long-press). `navigator.clipboard` is used only by `components/slides/ShareActions.tsx:30`, to copy the share link.
- Spec: none for the landing input. A Paste button would be a new decision for the orchestrator; if one is added, it must not read the clipboard on page load.

### 4.3 Connect wallet and devnet
See 1.7.

## 5. Gestures and layout summary (375 px)

| Item | Spec |
|---|---|
| Tap zones | Left 35% previous, right 65% next, full height of the frame minus footer controls |
| Swipe | Horizontal at least 48 px, or at least 0.3 px/ms with at least 16 px and 20 ms; vertical dominant never advances |
| Hold | No pause; no autoplay |
| Keyboard | Right, Space, Enter next; Left previous; Home, End; `i` drawer; Escape closes drawer |
| Footer | Attribution (logo plus text, linked) left, Info button right (44 px), above the home bar inset |
| Top bar | Wordmark/exit left, progress dots across the top, chip right |
| Safe areas | `viewport-fit=cover` and `env(safe-area-inset-*)` on the shell |
| Min width | Layout checked at 360 x 640 and at 200% text zoom (content scrolls, never clips) |

Now: the footer has an empty placeholder `<span data-slot="attribution-logo">` next to the `Attribution` text (`StoryShell.tsx`); fill it with the logo or delete it.

## 6. Accessibility

- Focus order per slide: top bar (wordmark, chip), progress dots, slide content links and buttons, Info button, footer attribution, chevrons (desktop). Visible focus: global `:focus-visible` outline 2 px, offset 2 px (`app/globals.css:105-140`); keep and check against the dark frame.
- Targets: 44 x 44 px minimum for dots (met), Info (met), chip (not met; fix), "Show my year" and error button `min-h-12` (met).
- Contrast: text 12.7:1 on bg, text-2 `#A3A3BA` on `#0B0B14` is 7.93:1 (AA and AAA). Gain `#38BDF8`, loss `#FB923C`, grave `#B4A99A` are used for large numbers and always with glyph and word. Non-text contrast for the dots (WCAG 1.4.11): unseen dots at 20% opacity fail; raise to a 3:1 outline or use a 3:1 track.
- Screen reader sentence for every number slide: `HeroNumber` renders a visible `aria-hidden` value plus an `sr-only` sentence (`a11yLabel`). Rule: every slide's sentence names the metric, the value, the unit and the period, e.g. "Your best trade: a realized gain of 1,240 dollars on WIF, in 2026." Builders add a unit test that fails when a number slide has no `sr-only` text.
- Live region: "Slide N of M: title" is announced on change (`StoryShell.tsx`). Loading state is `role="status"` `aria-live="polite"`; errors are `role="alert"`.
- Reduced motion: `.enter` stagger only under `prefers-reduced-motion: no-preference` (`globals.css`). Built: under `prefers-reduced-motion: reduce` every CSS animation and transition stops (`app/globals.css:168-177`), so the progress bar and the drawn rule under the active loading line land in their end state. There is no spinner.
- Attribution lockup: link name is the full phrase ("Powered by CoinGecko API", `AttributionLink.tsx`, aria-label from `ATTRIBUTION_TEXT`), logo at least 16 px high, text at least 12 px in text-2, on every slide, error screen, share page and card image.
- Language and zoom: `<html lang="en">` (`app/layout.tsx`); no `user-scalable=no`.

## 7. Where code and slides.md disagree (decisions)

| Topic | Code | slides.md | Winner |
|---|---|---|---|
| Tap zones | 35/65 | 35/65 | agree; brief's "left third" not used |
| Drawer | Sheet at all widths | Drawer on mobile | code (no vaul, decided in `ProvenanceDrawer.tsx`) |
| Info trigger | Footer | Top right | code position, but moved into the top bar when it is built |
| Top bar, wordmark, close | none | yes | slides.md |
| Loading stage markers | text "✓" done, "→" active, none pending (`states.tsx:86`) | check, spinner, waiting dot | code (style.md bans icons and loaders that do not reflect a real step) |
| Slow indicator | attempts (25) | seconds (20) | code |
| Current vs seen dot | same | current brighter | slides.md |
| Zero-activity screen with 3 example buttons | single "nothing" slide, 3-slide deck | 3 example buttons | code deck (D-014) plus one action "Try an example wallet" |
| Share card preview | none | image | slides.md |
| `bestMoment` in payload | present | "absent" | code (slides.md outdated) |

## 8. Top five UX risks for a judge trying a random wallet

R1. Demo and share dead end. `?demo=1` has no share, and Download disappears when sharing is off while the notice promises it. A judge who only tries the demo never sees the share flow. Fix: 1.5 demo and sharing-off specs.
R2. Random wallet hits a wall with weak recovery. A rate limit shows a disabled "Retry in {N}s" countdown when the wait is 90 s or less (60 s when the server sends no Retry-After header), and a longer wait gets the minutes and only the "Try an example wallet" action, so no retry is offered that would fail straight away (3.3). Budget exhausted and too-large lead to the example wallet. A refresh starts a new job, because the job id is kept only in a ref (`ReportRunner.tsx:46`); the `sessionStorage` resume in 1.3 is not built (no `sessionStorage` use in `app/`, `components/` or `lib/`, checked 2026-12-02). Open: that resume, and whether a 60 s default fits an hourly window.
R3. Connect wallet: closed in code. Navigation happens only on the click (Back works), phones get the Phantom and Solflare in-app links, and a test-network wallet gets a notice (1.7). What remains is a manual check of both deep links on a real phone (section 10).
R4. Mobile deck mechanics. Chips overlap the progress dots, no exit, no safe-area padding (notch and home bar), and `pointer-events-none` likely blocks scrolling of long slides at 360 x 640 or large text. Fix: 1.4.
R5. Trust copy that is false or vague. "Nothing is stored while we wait", "nothing was stored" and "Nothing was stored about you" contradict the 24 h job, 7 day report and 90 day share retention (and the full address kept in the share payload); a missing Helius key shows a generic error instead of an incomplete-but-working report. Fix: copy changes in 3.2, 3.3, 1.6, and the fallback wiring.

## 9. Open questions for cube (only what VISION cannot decide)

Q1. Mobile wallet deep links: do we ship "Open in Phantom/Solflare" (formats unverified), or paste only? Default if no answer: paste only, no links.
Q2. Retention wording: may product copy say reports are kept "for a day" (job) and share cards "for 90 days"? Default: say 90 days for cards only.
Q3. Full address stored in the share payload for 90 days: keep, or store only the short handle plus a hash? Default: keep and disclose.
Q4. Build the 1080 x 1920 story variant of the card before Dec 15, or leave it out? Default: leave out.
Q5. Support `.sol` names? Default: no, with the message in 4.1.
Q6. Is a "Skip to end" text control wanted for time-pressed judges, against the "no shortcuts" feel of the deck? Default: no; dots and End key only.

## 10. Test hooks builders must add

- Unit: address validation table in 4.1 (one case per row); error-case mapping per row of 3.3; countdown rule for `Retry-After` 30, 90 and 3600.
- Component: Share states in 3.4 with mocked `navigator.share`, `navigator.clipboard`; deck keyboard map; tap zone boundary at 35%.
- Axe check on landing, loading, error, one number slide, share page at 375 px.
- Manual on real devices: iOS Safari long-press save, Android Chrome share sheet with file, notch and home bar insets, 200% text zoom.
