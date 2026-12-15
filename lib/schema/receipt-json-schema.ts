// public/schema/receipt.v1.json, built from `ReceiptSchema` (lib/receipt/types.ts) so the published file can never say
// something the code does not do. Structure comes from `z.toJSONSchema`; this file only adds $id, title and one plain
// description per field. `pnpm schema:receipt` writes the file; tests/lib/schema/receipt-json-schema.test.ts fails when the
// committed file differs from what this builds, or when a field has no description.
import { z } from "zod";
import { RECEIPT_VERSION, ReceiptSchema } from "@/lib/receipt/types";

export type JsonSchemaNode = Record<string, unknown>;

export const RECEIPT_SCHEMA_ID = "https://solana-wrapped-rosy.vercel.app/schema/receipt.v1.json";

const ROOT_DESCRIPTION =
  "Solana Wrapped receipt, version 1: one wallet's year in review as plain data. Every field is copied from the finished " +
  "report the app built for that wallet; nothing is fetched or computed when the receipt is made. Additive changes keep " +
  "`receipt` at 1; anything that removes or changes the meaning of a field ships as version 2 at a new schema URL.";

/**
 * One description per field path, written as `schemaFieldPaths` (lib/receipt/honesty.ts) names them without the `?`:
 * `sections[].hero.text` is the `text` of the `hero` of every item of `sections`.
 */
export const FIELD_DESCRIPTIONS: Readonly<Record<string, string>> = {
  receipt: "Format version. Always 1 in this schema. Check it before reading anything else.",
  address: "The Solana wallet address (base58) this receipt describes.",
  generatedAt:
    "When the report behind this receipt was built (ISO 8601, UTC). Downloading the receipt again does not change it: the same report always gives the same bytes.",

  window: "The stretch of time the receipt covers.",
  "window.from": "First day covered, YYYY-MM-DD, UTC.",
  "window.to":
    "Last day covered, YYYY-MM-DD, UTC. When the history was cut keeping the oldest transactions (reports built before December 15 2026, see `truncatedAt`), this is the cut day, not the day the report was built.",
  "window.label": "The deck's own name for the period, such as \"2026 so far\" or \"Your stretch\".",
  "window.truncatedAt":
    "YYYY-MM-DD where the 5,000-transaction cap cut the history. Equal to `from` when the newest transactions were kept, so earlier trades are missing; equal to `to` when the oldest were kept (reports built before December 15 2026), so later trades are missing. Null when the history is complete for the window.",

  coverage:
    "How much of the wallet the report could see, copied verbatim from the report. Null on reports built before this record existed; the `limits` list then says so with the code `coverageMissing`.",
  "coverage.from": "Start of the report window, unix seconds.",
  "coverage.to": "End of the report window, unix seconds.",
  "coverage.truncated": "True when the transaction cap cut the history. With `coverage.windowStart` set the oldest transactions are missing; without it the newest are.",
  "coverage.windowStart": "Unix seconds from which the history is complete. Present only when the transaction cap kept the newest transactions.",
  "coverage.windowEnd": "Unix seconds up to which the history is complete.",
  "coverage.transactions": "Transactions read for this wallet (Helius).",
  "coverage.monthsFromCache": "Months of history answered from the app's cache instead of a fresh Helius call.",
  "coverage.monthsFetched": "Months of history fetched from Helius for this report.",
  "coverage.parsedEventsCalls": "Calls to Helius Parsed Events, the service that labels which app each trade went through.",
  "coverage.unlabeledMonths": "Months whose Parsed Events call failed: trades there carry no app label, amounts are still exact.",
  "coverage.parserOutage": "True when any month went unlabeled because Parsed Events failed.",
  "coverage.malformed": "Transactions that came back in a shape the app could not read; they are left out.",
  "coverage.unpricedSwaps": "Swaps with no CoinGecko price on the day; they carry no dollar amount.",
  "coverage.noBasis": "Times the purchase price could not be seen (the tokens arrived without a swap, or had no price), so those amounts are left out of profit.",
  "coverage.unpricedHoldings": "Tokens still held that had no price; they are left out of the dollar figures.",
  "coverage.noPriceHistory": "Times a token had no daily price history on CoinGecko, so it carries no dollar amount.",
  "coverage.feesUnknown": "True when network fees were not available, so they are not counted.",
  "coverage.tokensRequested": "Tokens whose daily price history was requested from CoinGecko.",
  "coverage.tokensPriced": "Tokens whose daily price history came back usable.",
  "coverage.tokensFailed": "Tokens CoinGecko has no price history for at all (dead or unknown). 0 on reports built before the count existed.",
  "coverage.pricingBudgetHit": "True when the CoinGecko call budget stopped pricing before every token was done.",
  "coverage.droppedDust": "Tiny unsolicited token transfers skipped as spam.",
  "coverage.droppedUntouched": "Transactions that listed this address without moving its balances; not counted.",
  "coverage.perpsTxCount":
    "The wallet's successful transactions that used Jupiter Perpetuals (transactions, not positions). Perps are not counted as trades. Absent on older reports.",

  sections: "The deck's screens, in deck order. Each one carries its own provenance.",
  "sections[].key": "The screen's stable key in the deck, such as `totals`, `graveyard` or `what-if`. Use it to find a screen; the order can change between wallets.",
  "sections[].label": "The screen's short title.",
  "sections[].setup": "The line that introduces the screen.",
  "sections[].headline": "The screen's main sentence, as shown.",
  "sections[].subline": "The sentence under the headline, as shown.",
  "sections[].hero": "The screen's big number as displayed. Null when the screen has none.",
  "sections[].hero.text": "The big number, formatted as shown (for example \"$9.7K\"). For the exact value use `amounts`.",
  "sections[].hero.tag": "The caption under the big number.",
  "sections[].hero.unit": "A unit printed next to the big number, when there is one.",
  "sections[].emptyText": "When the screen has no data, the sentence shown instead of numbers. Null otherwise.",
  "sections[].punchlines": "The punchlines the deck picked for this screen, text only.",
  "sections[].source": "The one plain provenance line printed on the screen.",
  "sections[].provenance": "The screen's \"How we computed this\" drawer, verbatim.",
  "sections[].provenance.summary": "The drawer's short explanation of how the screen's numbers were made.",
  "sections[].provenance.entries": "Each data source the screen used.",
  "sections[].provenance.entries[].source": "Which provider: `coingecko` (prices, price history, token facts) or `helius` (the wallet's transactions).",
  "sections[].provenance.entries[].endpoint": "The API endpoint the data came from.",
  "sections[].provenance.entries[].method": "How the numbers were derived, such as the cost-basis method for profit and loss. Absent when no method applies.",
  "sections[].provenance.entries[].window": "The time window or candle size the source was read over. Absent when it is the whole report window.",
  "sections[].provenance.notes": "Plain-language limits of the data on this screen. Empty when it has none.",

  series: "Dated tables copied from the report: the wallet's active days and SOL's weekly price.",
  "series[].id": "`activeDays` (swaps per active day) or `solWeekly` (SOL weekly close in USD).",
  "series[].path": "The report field the points were copied from.",
  "series[].label": "The table's title.",
  "series[].unit": "Unit of each point's value: `swaps` or `usd`.",
  "series[].section": "The deck screen whose provenance covers this series, or null when that screen is not in this wallet's deck.",
  "series[].points": "Pairs of [YYYY-MM-DD, value], oldest first.",

  amounts:
    "Every number the receipt states, each named by the report field it was copied from. Prefer these over the formatted text in `sections`.",
  "amounts[].path": "The report field the value was copied from, such as `extras.win.profitUsd` or `sections[0].tradeCount`.",
  "amounts[].label": "What the number is, in plain words.",
  "amounts[].unit": "`usd`, `sol`, `count`, `days`, `multiple` (times, as in 12x), `share` (a fraction from 0 to 1) or `pct` (percent).",
  "amounts[].value": "The exact value, equal to the report's value at `path`. Not rounded for display.",
  "amounts[].token":
    "The token's symbol, for display, when the row is about one token. Symbols are not unique: two different tokens can share one, so never group or join rows by it; use `mint`.",
  "amounts[].mint":
    "The token's mint address (base58), present whenever `token` is: the token's identity. Two rows are about the same token only when their `mint` is equal.",
  "amounts[].date": "The date for this row, when the row has one (for example the day a token stopped trading).",
  "amounts[].section": "The deck screen that shows this number, or null when no screen in this wallet's deck shows it.",

  limits:
    "What the receipt could not see, one plain sentence each. An empty list means no gaps were recorded. Read this before drawing conclusions.",
  "limits[].code": "The coverage field (or report path) that set this limit, so a reader can check it, such as `truncated` or `unpricedSwaps`.",
  "limits[].text": "The limit in one plain sentence.",
  unmeasured:
    "Figures a full answer needs that the report behind this receipt never holds, each kept as null with one sentence saying why. Optional, added 2026-12-15: a receipt without it was built before it existed, which never means nothing is missing.",
  "unmeasured[].path":
    "Where the figure would sit if it were measured, such as `extras.rhythm.dailyResultUsd` (profit or loss by day). No report has this path today.",
  "unmeasured[].value": "Always null: the figure was not measured. Never read it as zero.",
  "unmeasured[].text": "What is missing and why, in one plain sentence.",
};

/** Calls `visit(node, path)` on each declared field, with the same paths `schemaFieldPaths` reports (minus the `?`). */
export function forEachField(schema: JsonSchemaNode, visit: (node: JsonSchemaNode, path: string) => void, at = ""): void {
  const walk = (node: unknown, path: string): void => {
    if (node === null || typeof node !== "object") return;
    const n = node as JsonSchemaNode;
    for (const [key, child] of Object.entries((n.properties ?? {}) as Record<string, unknown>)) {
      const childPath = path === "" ? key : `${path}.${key}`;
      if (child !== null && typeof child === "object") visit(child as JsonSchemaNode, childPath);
      walk(child, childPath);
    }
    for (const k of ["anyOf", "oneOf", "allOf", "prefixItems"]) {
      if (Array.isArray(n[k])) (n[k] as unknown[]).forEach((c) => walk(c, k === "prefixItems" ? `${path}[]` : path));
    }
    if (n.items !== undefined) walk(n.items, `${path}[]`);
  };
  walk(schema, at);
}

/** The published JSON Schema for receipt v1. Pure: the same code always gives the same object. */
export function buildReceiptJsonSchema(): JsonSchemaNode {
  const generated = z.toJSONSchema(ReceiptSchema) as JsonSchemaNode;
  forEachField(generated, (node, path) => {
    const description = FIELD_DESCRIPTIONS[path];
    if (description !== undefined) node.description = description;
  });
  const { $schema, ...rest } = generated;
  return {
    $schema,
    $id: RECEIPT_SCHEMA_ID,
    title: `Solana Wrapped receipt v${RECEIPT_VERSION}`,
    description: ROOT_DESCRIPTION,
    ...rest,
  };
}

/** The committed file's exact text. */
export function receiptJsonSchemaText(): string {
  return `${JSON.stringify(buildReceiptJsonSchema(), null, 2)}\n`;
}
