# Receipt format, version 1

The receipt is a finished Solana Wrapped report written out as one file. A person reads the markdown. A program or
an AI agent reads the JSON. Both carry the same facts as the deck, and every number names where it came from.

- Endpoint: `GET /api/receipt/<address>?format=md|json` (`app/api/receipt/[address]/route.ts`).
- JSON Schema: [`public/schema/receipt.v1.json`](../../public/schema/receipt.v1.json), served at `/schema/receipt.v1.json`.
- For agents: [`public/llms.txt`](../../public/llms.txt), served at `/llms.txt`.
- Field contract in code: `ReceiptSchema` in `lib/receipt/types.ts`. The builder is `lib/receipt/build.ts`, the
  markdown is `lib/receipt/markdown.ts`, and the prompt is `lib/receipt/prompt.ts`.

## Why it is versioned

People will save these files, paste them into chats and write scripts against them. A file saved in December has to
mean the same thing when it is read in March. So:

- Every receipt says its version in its first field: `"receipt": 1`.
- The schema lives at a URL with the version in it, `/schema/receipt.v1.json`. Its `$id` is that URL.
- **Additive changes stay in v1**: a new optional field, a new screen key, a new limit code, a new amount path.
  A v1 reader skips what it does not know.
- **Additions so far (all v1):** 2026-12-15, the amount paths `extras.holds.medianDays` and `extras.holds.longest.days`,
  and the optional `unmeasured[]` array. No field was removed or changed meaning, so `receipt` stays `1`.
- **Breaking changes make v2**: removing or renaming a field, changing a field's type or unit, or changing what a
  field means. A v2 ships at `/schema/receipt.v2.json`, and v1 stays published.
- The schema is generated from `ReceiptSchema`, not written by hand (`pnpm schema:receipt`,
  `lib/schema/receipt-json-schema.ts`). `tests/lib/schema/receipt-json-schema.test.ts` fails when the committed file
  differs from the code or when a field has no description. `pnpm check:receipt` validates every baked receipt against
  the published file and fails on any drift between the file and the code.

## What the endpoint promises

- **No provider calls.** It reads a report that already exists, either one of the four baked wallets in
  `fixtures/report/` or a report in the cache under `report:<address>:2026`. It never starts a job and never writes
  to the cache.
- **Same report, same bytes.** The only timestamp is the report's own `generatedAt`. The download time appears
  nowhere, so two downloads of one report are byte-identical.
- **Expiry.** Reports built for other wallets live 7 days (`REPORT_TTL_SECONDS`). After that, or for an address that
  was never opened, the answer is HTTP 404 with
  `{"error":{"code":"RECEIPT_EXPIRED","message":"This report expired; reopen your year."}}`. Opening the wallet in
  the app builds the report again.
- **Headers.** The response is `text/markdown; charset=utf-8` or `application/json; charset=utf-8`, with
  `Content-Disposition: attachment; filename="receipt-<first 4>-<last 4>.<md|json>"` and `Cache-Control: no-store`.
  A bad address answers 400 `INVALID_ADDRESS`. A `format` other than `md` or `json` answers 400 `INVALID_INPUT`.

## The parts of a receipt

| Field | What it holds |
|---|---|
| `receipt` | The version, always `1`. |
| `address` | The wallet. |
| `generatedAt` | When the report was built (ISO 8601, UTC). |
| `window` | `from` and `to` (YYYY-MM-DD, UTC), the deck's `label` for the period, and `truncatedAt` when the 5,000-transaction cap cut the history. |
| `coverage` | The report's coverage record, verbatim: transactions read, tokens priced, and the count behind every gap. Null on reports built before it existed. |
| `sections[]` | One entry per deck screen, in deck order, each with its required `provenance`. |
| `series[]` | Two dated tables: swaps per day traded (`activeDays`) and SOL's weekly USD close (`solWeekly`). |
| `amounts[]` | Every number the receipt states, with its exact value, unit and the report field it was copied from. A row about one token carries its `mint` (identity) and `token` (symbol, display only). |
| `limits[]` | What the report could not see, one plain sentence each, with the coverage field or report path that set it (`unpricedSwaps`, `extras.solStory`). |
| `unmeasured[]` | Optional, added 2026-12-15. Figures a full answer needs that no report holds, each as `{ path, value: null, text }`: `extras.fees.swapFeesUsd` (swap and launchpad fees sit inside the trade amounts) and `extras.rhythm.dailyResultUsd` (no profit or loss by day). A null here is never zero. In the markdown they close the "does not cover" list, tagged "not measured". |

Every field's definition is in the schema's `description`s.

## How to read a section

A section is one screen of the deck. Here is `totals` from mihao (`5FZf...ftiJ`), as JSON with the provenance
summary shortened:

```json
{
  "key": "totals",
  "label": "In numbers",
  "setup": "First, the receipt.",
  "headline": "Your stretch in numbers",
  "subline": "Trades, tokens and dollars moved. The big picture before the stories.",
  "hero": { "text": "$68,315", "tag": "moved in trades" },
  "emptyText": null,
  "punchlines": ["On November 1 you made 94 trades in a single day. We hope you ate lunch."],
  "source": "Trades from Solana. Dollar amounts use CoinGecko daily prices on the day you traded. Window: January 1 to November 13.",
  "provenance": {
    "summary": "…",
    "entries": [
      { "source": "helius", "endpoint": "getTransactionsForAddress", "method": "moving-average cost basis", "window": "Jan 1 2026 to 2026-11-13" },
      { "source": "coingecko", "endpoint": "/onchain/networks/solana/tokens/{mint}/ohlcv/day", "method": "Daily closing price on the day of each trade", "window": "Jan 1 to Nov 13, UTC" }
    ],
    "notes": []
  }
}
```

Read it in this order:

1. **`key`** says which screen this is. Keys are stable, but the order and the set of screens change from wallet to
   wallet: a wallet with no dead tokens has no `graveyard` section. Look screens up by key, never by position.
2. **The text** (`headline`, `subline`, `hero`, `punchlines`) is exactly what the deck showed, formatted for people.
   `hero.text` is rounded for display. For the exact figure, use the matching entry in `amounts`: here
   `extras.totals.volumeUsd`, value `68315.47619908296`, section `totals`.
3. **`emptyText`** is set when the screen had nothing to show. It replaces the numbers, and `hero` is then null.
4. **`provenance`** says where the screen's numbers came from. Each entry names the provider (`coingecko` or
   `helius`), the endpoint, and where it applies the method (cost basis, pricing) and the window. `notes` are the
   screen's own caveats.

In the markdown, the same section is a `### In numbers · \`totals\`` block. The headline and subline come first,
then the big number, then the punchlines as quotes. The block ends with a `Method:` line (methods and endpoints)
and the `Source:` line.

## How an agent should use it

1. **Prefer the JSON** and validate it against `/schema/receipt.v1.json`. Stop if `receipt` is not `1`.
2. **Read `window` and `limits` first.** A report cut on November 13 says nothing about December, and a report
   with `unpricedSwaps` has trades with no dollar value. Answers have to respect both.
3. **Take numbers from `amounts`, not from text.** Each entry has the exact `value`, its `unit` (`usd`, `sol`,
   `count`, `days`, `multiple`, `share` from 0 to 1, `pct` in percent) and the `path` it came from. Cite the
   `path`. When a row is about a token, identify it by `mint`: symbols are not unique (28K7 trades two different
   TARD tokens).
4. **Attribute through the section.** An amount's `section` names the screen whose `provenance` covers it. When
   `section` is null, the number is in the report but on no screen of this wallet's deck.
5. **Do not compute new figures** (totals across tokens, currency conversions, estimates) and present them as the
   receipt's. If the receipt does not hold the answer, say so and name what is missing.

When a person pastes the markdown into a chat instead, the same rules apply. The app's prompt for that case
(`PROMPT_PREAMBLE` in `lib/receipt/prompt.ts`) is:

> Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing.

`buildPrompt(receipt)` puts that line and six starter questions above the markdown.

## Data sources

The receipt makes no calls of its own. Every value in it was computed when the report was built:

- **CoinGecko API**: daily price history per token (on-chain OHLCV), SOL's price over the year, token names and
  facts, and the day a token stopped trading.
- **Helius**: the wallet's transaction list and the swap labels. Why both are needed is in
  [`docs/research/why-both.md`](../research/why-both.md).

The markdown carries the "Powered by CoinGecko API" credit with its link (`lib/content/attribution.ts`) at the top
and the bottom. In the JSON, every CoinGecko figure is attributed through its section's `provenance` entries.
