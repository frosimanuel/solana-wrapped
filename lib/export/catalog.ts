import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import type { LedgerSource } from "@/lib/ledger/types";

/**
 * Every way to take a wallet's data out, in the order the export page lists them. One list feeds the page
 * (app/w/[address]/export) and the README.txt inside the zip, so the two never describe a file differently.
 */

export type ExportItemKey = "receiptMd" | "receiptJson" | "ledgerJson" | "ledgerCsv" | "prompt" | "mcp" | "schema" | "llms";

export interface ExportItem {
  readonly key: ExportItemKey;
  readonly title: string;
  /** What is in it, in plain words. Honest about what the wallet's report holds. */
  readonly contains: string;
  /** Where it comes from. */
  readonly sources: string;
  /** The path inside the zip. */
  readonly zipPath: string;
  /** download: a file link. copy: text to copy (the prompt, the MCP command). Both also carry a link. */
  readonly action: "download" | "copy";
  /** Site-relative link to the file or the page it lives on. */
  readonly href: string;
}

export const EXPORT_TITLE = "Your data. Take it anywhere.";
export const EXPORT_SUBLINE =
  "Helius shows what you did. CoinGecko shows what it was worth, before and after. We join them, and you take the data anywhere.";
export const ZIP_TITLE = "Download everything";

export const SOURCES = {
  activity: "Helius: every swap, token, amount and time this wallet made",
  prices: "CoinGecko API: daily prices for each token (onchain pool OHLCV for long-tail tokens) and SOL/USD",
  deaths: "CoinGecko API: the last day each dead token traded above the volume threshold",
} as const;

/** The shell line that adds Solwrap's read-only MCP server to Claude Code. */
export function solwrapMcpCommand(siteOrigin: string): string {
  return `claude mcp add --transport http solwrap ${siteOrigin}/api/mcp`;
}

/** What the books hold for this wallet. A report-only ledger keeps counts and volume per token, not per-swap amounts. */
function booksContains(source: LedgerSource, format: "json" | "csv"): string {
  if (format === "csv") {
    const shape = "One row per token: swaps, volume, first and last traded, death date, whether it was priced. Opens in any spreadsheet.";
    if (source === "report")
      return `${shape} For this wallet the bought, sold, held and profit columns are empty: its saved wrap kept counts and volume, not each swap's amount and price.`;
    return `${shape} Bought, sold and profit come from priced swaps only; an empty cell means we hold no figure for it.`;
  }
  const shape = "The tokens in your books, the active days, the SOL comparison and the coverage block, with the sources named inside.";
  if (source === "report")
    return `${shape} This wallet's saved wrap kept the tokens it names (most traded and dead) with swap counts, volume and death dates, not the amount and price of each swap, so bought, sold, held and profit are empty, never guessed.`;
  return `${shape} Bought, sold and profit come from priced swaps only; a token we could not price has empty money cells.`;
}

/** Every export for this wallet. `ledgerSource` null means there are no books for it, so the two books files are left out. */
export function exportItems(address: string, ledgerSource: LedgerSource | null): readonly ExportItem[] {
  const a = encodeURIComponent(address);
  const books = (source: LedgerSource): readonly ExportItem[] => [
    {
      key: "ledgerJson",
      title: "Books (ledger.json)",
      contains: booksContains(source, "json"),
      sources: `${SOURCES.activity}; ${SOURCES.prices}; ${SOURCES.deaths}`,
      zipPath: "books/ledger.json",
      action: "download",
      href: `/w/${a}/books/ledger.json`,
    },
    {
      key: "ledgerCsv",
      title: "Books (CSV)",
      contains: booksContains(source, "csv"),
      sources: `${SOURCES.activity}; ${SOURCES.prices}; ${SOURCES.deaths}`,
      zipPath: "books/ledger.csv",
      action: "download",
      href: `/w/${a}/books/ledger.csv`,
    },
  ];
  return [
    {
      key: "receiptMd",
      title: "Receipt (Markdown)",
      contains: "Your year as one document: every number on the deck with the field it comes from, its method and its window.",
      sources: `${SOURCES.activity}; ${SOURCES.prices}; ${SOURCES.deaths}`,
      zipPath: "receipt.md",
      action: "download",
      href: `/api/receipt/${a}?format=md`,
    },
    {
      key: "receiptJson",
      title: "Receipt (JSON)",
      contains: "The same receipt as data, one field per number. Validates against the published schema, version 1.",
      sources: `${SOURCES.activity}; ${SOURCES.prices}; ${SOURCES.deaths}`,
      zipPath: "receipt.json",
      action: "download",
      href: `/api/receipt/${a}?format=json`,
    },
    ...(ledgerSource === null ? [] : books(ledgerSource)),
    {
      key: "prompt",
      title: "Prompt for any AI",
      contains: "Questions plus your whole receipt, ready to paste into ChatGPT, Claude or any assistant. It keeps the answers inside your numbers.",
      sources: "Built from the receipt above.",
      zipPath: "ai-prompt.txt",
      action: "copy",
      href: `/w/${a}/receipt#receipt-take`,
    },
    {
      key: "mcp",
      title: "MCP server",
      contains: "One command adds Solwrap to Claude Code, so it can look up any wallet's report itself. Read-only, no sign-in.",
      sources: "Serves the same reports and receipts.",
      zipPath: "mcp.txt",
      action: "copy",
      href: "/api/mcp",
    },
    {
      key: "schema",
      title: "Receipt schema (v1)",
      contains: "JSON Schema for receipt.json. Every field has a description.",
      sources: "Published by Solwrap.",
      zipPath: "schema/receipt.v1.json",
      action: "download",
      href: "/schema/receipt.v1.json",
    },
    {
      key: "llms",
      title: "llms.txt",
      contains: "A map of Solwrap for AI tools: every page, file and endpoint, in plain text.",
      sources: "Published by Solwrap.",
      zipPath: "llms.txt",
      action: "download",
      href: "/llms.txt",
    },
  ];
}

/** The README.txt at the root of the zip: what each file is and where its data comes from. */
export function exportReadme(input: {
  readonly address: string;
  readonly generatedAt: string;
  readonly siteOrigin: string;
  readonly items: readonly ExportItem[];
}): string {
  const lines = [
    "Solwrap export",
    "==============",
    "",
    EXPORT_TITLE,
    EXPORT_SUBLINE,
    "",
    `Wallet: ${input.address}`,
    `Data pulled from the providers: ${input.generatedAt}`,
    `Online: ${input.siteOrigin}/w/${encodeURIComponent(input.address)}/export`,
    "",
    "Where the data comes from",
    "-------------------------",
    `- Activity: ${SOURCES.activity}.`,
    `- Prices: ${SOURCES.prices}.`,
    `- Death dates: ${SOURCES.deaths}.`,
    "",
    "Files",
    "-----",
  ];
  for (const item of input.items) {
    lines.push(`${item.zipPath}`, `  ${item.title}. ${item.contains}`, `  Sources: ${item.sources}`, "");
  }
  lines.push(
    "Notes",
    "-----",
    "- In books/ledger.csv a cell that would start like a spreadsheet formula (=, +, -, @) gets a leading apostrophe.",
    "- Public on-chain data. Not financial advice.",
    `- Price data: ${ATTRIBUTION_TEXT} (${ATTRIBUTION_URL}).`,
    "",
  );
  return lines.join("\n");
}
