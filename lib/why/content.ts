import { sampleLineFor } from "@/components/landing/sample-line";
import { mcpAddCommand } from "@/components/receipt/McpSnippet";
import exampleReport from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import secondReport from "@/fixtures/report/6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe.json";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import { reportSchema, type Report } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS, EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

/**
 * `/why`, the brand page (wave 4 positioning): the product is the data under a Solana trading year, Helius and CoinGecko
 * joined, and yours to take out; the deck is one view of it. Every sentence lives here so the page, its tests and its OG
 * image read the same words. No figure is typed: the two wallet lines are their baked reports' card moments
 * (`sampleLineFor`, the line the landing and the deck show) and the field each one comes from is looked up in the same
 * report.
 */

export const WHY_PATH = "/why";
export const WHY_TITLE = "Why Solwrap";

export const WHY_KICKER = "Not another 2026 Wrapped.";
export const WHY_HEADLINE = "Your Solana trades, priced. All of it yours.";
export const WHY_SUBLINE =
  "Helius shows what you did. CoinGecko shows what it was worth, before and after. We join them, and you take the data anywhere.";
/** The meta description and the OG image's alt text. */
export const WHY_DESCRIPTION = "Not another 2026 Wrapped. Your Solana trades, priced with CoinGecko, and yours to take out.";

/**
 * Lane `export` builds `/w/<address>/export` and the ledger CSV in parallel (both 404 on production when the copy was
 * checked). While this is true the page mentions CSV and links the export page; set it false and the copy's four
 * fallback lines take over (step 3, contrast row 5, the Ledger row, the first quiet link). Nothing else changes.
 */
export const WHY_EXPORT_LIVE: boolean = true;

export interface WhyStep {
  /** The bold lead ("Paste a wallet."). */
  readonly lead: string;
  /** The rest, starting with its own space. */
  readonly rest: string;
}

export const WHY_STEPS_HEADING = "What it does";
export const WHY_STEPS: readonly WhyStep[] = [
  { lead: "Paste a wallet.", rest: " An address or a name.sns. Nothing to sign." },
  {
    lead: "See what it cost you.",
    rest: " The sale that cost you the most, with its chart. The tokens that died, with the day.",
  },
  {
    lead: "Take it all out.",
    rest: WHY_EXPORT_LIVE ? " Receipt, ledger, CSV. Or let any AI query it." : " Receipt and ledger. Or let any AI query it.",
  },
];

export interface WhyContrastRow {
  /** What a generic year-in-review gives you (names no product). */
  readonly typical: string;
  /** What Solwrap gives you instead. */
  readonly ours: string;
}

export const WHY_CONTRAST_HEADING = "Why it’s not another Wrapped";
export const WHY_CONTRAST_TYPICAL_LABEL = "A 2026 Wrapped";
export const WHY_CONTRAST_OURS_LABEL = "Solwrap";
/** At most five rows (the brief). A test holds the cap. */
export const WHY_CONTRAST: readonly WhyContrastRow[] = [
  { typical: "What you did", ours: "What it cost you: your sales checked against the 30 days after, with the chart" },
  { typical: "Your top tokens", ours: "Your dead ones too, with the day each stopped trading" },
  { typical: "Coins with a price page", ours: "Long-tail pump.fun coins too, priced from CoinGecko onchain pools" },
  { typical: "Numbers you take on trust", ours: "A receipt: every number names its source" },
  {
    typical: "Ends at the last slide",
    ours: WHY_EXPORT_LIVE
      ? "Yours to take out: Markdown, JSON, CSV, or an MCP server any AI can query"
      : "Yours to take out: Markdown, JSON, or an MCP server any AI can query",
  },
];

export interface WhyApiLine {
  /** The API's name, set bold. */
  readonly name: string;
  /** What it brings, starting with its own space. */
  readonly rest: string;
}

export const WHY_APIS_HEADING = "How we know";
export const WHY_APIS: readonly WhyApiLine[] = [
  { name: "Helius", rest: " shows what the wallet did: every swap, with its token, amount and time." },
  {
    name: "CoinGecko",
    rest: " shows what each token was worth every day before and after, long-tail pump.fun coins included, and the day it died.",
  },
];
/** The section's pull line, on its own line. */
export const WHY_APIS_PULL = "Neither can say what a sale cost you. Joined, they can.";

export interface WhyTakeOut {
  /** "Receipt", "Ledger", "For any AI." */
  readonly name: string;
  /** The formats ("Markdown or JSON."); null when the row names none. */
  readonly format: string | null;
  /** What it holds, naming only fields the reports fill (no per-trade prices, no per-token profit). */
  readonly contains: string;
  /** Where it lives, as a path pattern or a command (not copy: the concrete handle, set small in mono). */
  readonly where: string;
}

export const WHY_TAKE_OUT_HEADING = "What you take out";
/** The section's one honesty statement (the copy: keep it whatever else is cut). */
export const WHY_TAKE_OUT_NOTE = "Where a report holds no figure, the cell stays empty. We don’t guess.";

/** The example wallet's export page (lane `export`). */
export const WHY_EXPORT_HREF = `${EXAMPLE_WALLET_HREF}/export`;
export const WHY_EXPORT_LABEL = "Export everything";

/** The three things you take out. The MCP command is built from the site origin, the same one the receipt page prints. */
export function whyTakeOut(siteOrigin: string): readonly WhyTakeOut[] {
  return [
    {
      name: "Receipt",
      format: "Markdown or JSON.",
      contains: "Every number in the deck, with its source, method and window. And what we could not price.",
      where: "/api/receipt/<address>?format=md|json",
    },
    {
      name: "Ledger",
      format: WHY_EXPORT_LIVE ? "JSON or CSV." : "JSON.",
      contains: "Per token in your books: swaps, volume, first and last trade, death date.",
      where: "/w/<address>/books/ledger.json",
    },
    {
      name: "For any AI.",
      format: null,
      contains: "A published schema, an llms.txt and an MCP server.",
      where: mcpAddCommand(siteOrigin),
    },
  ];
}

export const WHY_EXAMPLES_HEADING = "Two real wallets";
export const WHY_EXAMPLE_SOURCE = "CoinGecko onchain daily closes";

export interface WhyLink {
  readonly href: string;
  readonly label: string;
}

export const WHY_CTA: WhyLink = { href: "/", label: "Find yours" };
export const WHY_SECONDARY_LINKS: readonly WhyLink[] = [
  WHY_EXPORT_LIVE
    ? { href: WHY_EXPORT_HREF, label: "Export a real wallet’s data" }
    : { href: `${EXAMPLE_WALLET_HREF}/receipt`, label: "Open a real receipt" },
  { href: `${EXAMPLE_WALLET_HREF}/ask`, label: "Ask an AI about it" },
];

/** The two wallets the page quotes, both baked pool wallets (a `/w/` link to anything else would start a paid job). */
export const WHY_EXAMPLE_ADDRESSES = [EXAMPLE_WALLET_ADDRESS, "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe"] as const;

const RAW_REPORTS: Readonly<Record<string, unknown>> = {
  [WHY_EXAMPLE_ADDRESSES[0]]: exampleReport,
  [WHY_EXAMPLE_ADDRESSES[1]]: secondReport,
};

export interface WhyExample {
  /** The baked deck: `/w/<address>`. */
  readonly href: string;
  /** Its receipt: `/w/<address>/receipt`. */
  readonly receiptHref: string;
  /** "5FZf...ftiJ", from the view model. */
  readonly shortAddress: string;
  /** The deck's card moment, leading "You" taken off, up to its last sentence: every figure comes from the report. */
  readonly lead: string;
  /** Its last sentence (the "That left ... behind." line), set bold; empty when the moment is one sentence. */
  readonly punch: string;
  /** The receipt field the dollar figure comes from ("extras.counterfactuals[<i>].missedUsd"); null when none is priced. */
  readonly field: string | null;
  /** Provenance for the title attribute. */
  readonly title: string;
}

/** The card's missed sale is the wallet's biggest priced one: its index in `extras.counterfactuals`, as the receipt names it. */
function biggestMissField(report: Report): string | null {
  const rows = report.extras?.counterfactuals ?? [];
  let best = -1;
  rows.forEach((row, i) => {
    const isPricedMiss = row.kind === "missed" && row.priced && row.missedUsd !== undefined;
    const beatsBest = best === -1 || (row.missedUsd ?? 0) > (rows[best]?.missedUsd ?? 0);
    if (isPricedMiss && beatsBest) best = i;
  });
  return best === -1 ? null : `extras.counterfactuals[${best}].missedUsd`;
}

function exampleFor(address: string): WhyExample | null {
  const inPool = DEMO_POOL.some((entry) => entry.address === address);
  const parsed = reportSchema.safeParse(RAW_REPORTS[address]);
  const isThatWallet = parsed.success && parsed.data.address === address;
  if (!inPool || !isThatWallet) return null;
  const line = sampleLineFor(parsed.data);
  if (line === null) return null;
  const split = line.text.lastIndexOf(". ");
  const hasTwoSentences = split > 0;
  const lead = hasTwoSentences ? line.text.slice(0, split + 1) : line.text;
  const punch = hasTwoSentences ? line.text.slice(split + 2) : "";
  return {
    href: `/w/${address}`,
    receiptHref: `/w/${address}/receipt`,
    shortAddress: line.shortAddress,
    lead,
    punch,
    field: biggestMissField(parsed.data),
    title: line.title,
  };
}

/** The examples that exist (pool wallet, report parses, card moment present), in the order above. */
export function whyExamples(): readonly WhyExample[] {
  return WHY_EXAMPLE_ADDRESSES.map(exampleFor).filter((e): e is WhyExample => e !== null);
}
