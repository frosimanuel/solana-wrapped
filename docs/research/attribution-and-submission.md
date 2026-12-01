# Attribution and submission requirements: quotes

Fetched Dec 1 2026 with WebFetch. Caveat that applies to every quote below: WebFetch returns text
processed by a small model with a hard limit of 125 characters per quote. These are therefore
fragment-level quotes from that tool's output, not a raw page dump. Anything longer than a fragment is
marked as paraphrase. No gap was filled from memory.

## URLs collected

| Item | URL | Source | Fetched |
|---|---|---|---|
| (a) Attribution guide | https://brand.coingecko.com/resources/attribution-guide | finish map section 8, N11 | OK, partial |
| (b) Builder Kit | https://faint-thicket-5vqq.here.now/ | CONTEXT.md line 39 | OK, partial |
| (c) Earn listing | https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data | CONTEXT.md line 12 | OK |
| (c2) Hackathon hub | https://superteam.fun/earn/hackathon/long-tail | CONTEXT.md line 8 | OK, mostly empty |
| (d) CoinGecko API terms | none linked in CONTEXT.md or the finish map | n/a | NOT FETCHED, UNVERIFIED |

## 1. Attribution wording (attribution guide)

The page rendered (not JS-empty). Section "Crypto Price & Market Data (CoinGecko)":

- Text options offered: "Data provided by [Coingecko](https://www.coingecko.com)" and
  "Powered by [Coingecko API](https://www.coingecko.com/en/api/)".
- Logo (paraphrase, tool's words): include the CoinGecko logo, hyperlinked to coingecko.com or
  coingecko.com/en/api; download it from the Brand Kit, not the sample images.
- Label next to the logo (paraphrase): add "Data powered by" or "Price data provided by".

Section "On-Chain Data (GeckoTerminal)": options "On-chain data provided by
[GeckoTerminal](https://www.geckoterminal.com)" and "Powered by [Coingecko API](https://www.coingecko.com/en/api/)";
logo links to geckoterminal.com or coingecko.com/en/api; label "On-chain data powered by" or
"On-chain data provided by". Our data is onchain DEX data (GeckoTerminal endpoints), so this section may apply
to the OHLCV and wallet trade numbers.

Placement: "Ensure that the attribution is placed in a visible location, close to where the data is displayed."

Link and UTM (paraphrase): optional `?utm_source=[projectname]&utm_medium=referral` on the link.

Don'ts (paraphrase from tool output): do not modify or alter the logos; do not remove or obscure the
attribution; do not attribute other providers' data to CoinGecko; do not imply partnership or endorsement
unless authorized; do not use the data without attribution; avoid overloading a page with attributions.

Not verified: whether plain text with no logo is acceptable (the page says to include the logo; whether that is
"must" or "should" was not distinguishable); the full Don'ts wording; the Brand Kit logo URL.

## 1b. Builder Kit wording

"Show "Data by Coingecko API" wherever the data appears, following the attribution guide."
Note this string does not appear in the guide's option list above.

## 2. Submission requirements

### Earn listing (verbatim fragments)

Deadline: "Submit here before the deadline." No explicit date or timezone on the listing.
Builder Kit: "submit it on Superteam Earn before 15 Dec, 23:59 UTC." Hub: "1-15 Dec". Results:
"December 22, 2026 - as scheduled by the sponsor." Key form: "Fill in the access form by 12 Dec, 23:59 UTC".

What to submit:
- "A link to your live app or demo. If there's no UI (an agent or bot), link the repo."
- "A public GitHub repo."
- "A demo video of up to 3 minutes (YouTube, Loom or X), viewable by anyone with the link."
- "A README with setup steps and an .env.example (no real keys),"
- "a short "How Coingecko API is used" section, a "How Solana is used" section,"
- "two to four screenshots or GIFs, and, for an existing project, what was built from 1 Dec onwards."
- "Coingecko API data attributed wherever it's shown, following the" (sentence cut off at the quote limit;
  it points to the attribution guide)
- "Anything else, such as docs or a deck, goes in the repo."

Judging (listed, no weights given):
- "Usefulness:" "a real problem for a specific user. Would someone use it next week?"
- "Coingecko data at work:" "the data drives the product, and it's used well."
- "Execution:" "it works end to end, and a judge can run it from the README."
- "Solana integration:" "meaningful use of Solana: onchain data, wallets, payments, programs, Actions or Blinks."
- "Design and demo:" "clear UX and a clear 3-minute story."
- "This track's lens: could someone new to crypto use it without help?"

Rules:
- "Projects must be built during the hackathon."
- "An existing project may enter only with a new, clearly separate feature built from 1 Dec, which the README must describe."
- "One project, one track. A team may enter several tracks with different projects" "and win once per track."
- "Coingecko API data must be a core part of the product."
- "Never commit API keys. Leaked keys or fabricated results take an entry out of the running."

Not considered for prizes:
- "Slides, mock-ups or a concept video without a working build."
- "Projects that mention Coingecko but don't use the API in a meaningful way."
- "Leaked API keys, fabricated results, or one project entered in several tracks."
- "A template, starter or Builder Kit recipe with a new skin and little else." (Builder Kit: "A recipe with a
  new skin won't be considered for prizes.")

Prizes: "1st place: $3,000 USDC + 1-year Coingecko API Lite plan (worth $5,988)"; 2nd $2,000, 3rd $1,250 with
the same plan; "4th place: 1-year Coingecko API Analyst plan (worth $1,548). This is not a cash prize." and 5th the same.
Winners send a Coingecko account email "through a private form, within 14 days of the 22 Dec announcement."

Not found (UNVERIFIED): team size or owner rules (the "real person must own the entry" line in CONTEXT.md was not
in the fetched text), the track names (hub page lists none), the real submission form fields (login), any
README length rule, accepted video hosts beyond the three named. The hub page's FAQ answers and rules were
absent from the fetch (page likely JS-rendered).

## 3. API key, plan, credits

- "Every registered hackathon builder gets complimentary Analyst plan access until 31 Dec,"
- "we'll email you a Coingecko API key with Analyst plan access (500k calls, 500RPM),"
- "free until 31 Dec." "The key is for your own hackathon project." "Access ends on 31 Dec 2026."
- "Need webhooks? They aren't part of hackathon access."
- Builder Kit: Analyst "normally $129 a month, free for registered builders until 31 Dec"; it does not mention credits.
- The 500k calls figure has no stated period (per month, total, or per day) in the fetched text. UNVERIFIED.

## What this changes for us

1. Attribution wording does NOT match across sources. `ATTRIBUTION_TEXT = "Data by CoinGecko"` in
   `lib/content/attribution.ts` matches CLAUDE.md, but it is neither of the two phrases the guide lists
   ("Data provided by Coingecko", "Powered by Coingecko API") nor the Builder Kit's "Data by Coingecko API".
   Plainly: the constant is not a wording CoinGecko's guide offers. The safest single change is
   "Powered by CoinGecko API" or "Data provided by CoinGecko", linked to https://www.coingecko.com/en/api/
   (the constant's current URL is https://www.coingecko.com, which the guide permits for the "Data provided by"
   form). A human should confirm on the live page before the constant changes (D-014 already says to do so).
2. Likely missing: the guide asks for the logo plus link, and our slides/card/OG use text only. Placement rule
   ("close to where the data is displayed") means a footer-only line on slides may not satisfy it.
3. The onchain section suggests adding "On-chain data provided by GeckoTerminal" where DEX trade or OHLCV data
   is shown. The finish map and CLAUDE.md do not mention GeckoTerminal.
4. Finish map section 1 claims otherwise match the listing: 3 minute video on YouTube/Loom/X, public repo,
   README sections, 2 to 4 screenshots, "new from Dec 1" note, Dec 15 23:59 UTC (from the Builder Kit; the
   listing itself prints no date), Dec 12 key form, Dec 22 results, Analyst until Dec 31.
5. Differences from the finish map: (a) the listing says 1st to 3rd place get an API Lite plan, 4th/5th Analyst;
   CONTEXT.md's table says "API plan" without naming it, no conflict. (b) Our key stops on Dec 31 2026, so
   README and demo must not depend on live calls after that: baked demo reports are required, not optional.
   (c) "Slides ... without a working build" and "template with a new skin" are disqualifiers worth citing in the
   README's new-work section. (d) The map says the listing's attribution guide text was unread; it is now read
   in part, and N11 should be updated.
