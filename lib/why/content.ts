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

export interface WhyStep {
  /** The bold lead ("Paste a wallet"). */
  readonly lead: string;
  /** The rest, starting with its own space or punctuation. */
  readonly rest: string;
}

export const WHY_STEPS_HEADING = "What it does";
export const WHY_STEPS: readonly WhyStep[] = [
  { lead: "Paste a wallet", rest: " or a name.sns. Or connect one." },
  {
    lead: "We join two APIs.",
    rest: " Helius: every swap, token, amount and time. CoinGecko: each token’s price every day before and after, and the day it died.",
  },
  { lead: "See it.", rest: " The deck opens on the sale that cost you the most." },
  { lead: "Take it out.", rest: " Download the receipt and the ledger, or let any AI query it." },
];

export interface WhyContrastRow {
  /** What a 2026 Wrapped gives you. */
  readonly typical: string;
  /** What Solwrap gives you instead. */
  readonly ours: string;
}

export const WHY_CONTRAST_HEADING = "Why it’s not another Wrapped";
export const WHY_CONTRAST_TYPICAL_LABEL = "A 2026 Wrapped";
export const WHY_CONTRAST_OURS_LABEL = "Solwrap";
/** At most five rows (the brief). A test holds the cap. */
export const WHY_CONTRAST: readonly WhyContrastRow[] = [
  { typical: "Slides you swipe and forget", ours: "The data under your year. The deck is one view of it" },
  { typical: "A screenshot you can’t reuse", ours: "A receipt you download (Markdown or JSON), every number with its source" },
  { typical: "Totals and a persona", ours: "A ledger: each token’s swaps, volume and death date, plus your result vs just holding SOL" },
  { typical: "A closed app", ours: "A published schema, an llms.txt, and an MCP server any AI can query" },
  { typical: "Big-name coins", ours: "Long-tail pump.fun coins too, priced from CoinGecko onchain pools" },
];

export const WHY_APIS_HEADING = "Why both APIs";
export const WHY_APIS_BODY =
  "Helius knows what the wallet did. CoinGecko knows what each token was worth, every day, and when it died. Neither alone can say what your sales cost you, how you did against just holding SOL, or when your tokens died. Joined, they can.";

/**
 * Lane `export` builds `/w/<address>/export` and the ledger CSV in parallel (both 404 on production when the copy was
 * checked). They show while this is true; if that lane slips, set it false and both drop out, nothing else changes.
 */
export const WHY_EXPORT_LIVE: boolean = true;

export interface WhyTakeOut {
  readonly name: string;
  /** What it holds, naming only fields the reports fill (no per-trade prices, no per-token profit). */
  readonly contains: string;
  /** Where it lives, as a path pattern or a command. */
  readonly where: string;
}

export const WHY_TAKE_OUT_HEADING = "What you take out";

/** The example wallet's export page (lane `export`). */
export const WHY_EXPORT_HREF = `${EXAMPLE_WALLET_HREF}/export`;
export const WHY_EXPORT_LABEL = "Export everything";

const LEDGER_CONTAINS = "Per token: swaps, volume, first and last activity, death date. Per day: swaps and the hold-SOL line. JSON.";

/** The five things you take out. The MCP command is built from the site origin, the same one the receipt page prints. */
export function whyTakeOut(siteOrigin: string): readonly WhyTakeOut[] {
  return [
    {
      name: "Receipt",
      contains: "Every number the deck states, with its source endpoint, method and window, plus what we could not see. Markdown or JSON.",
      where: "/api/receipt/<address>?format=md|json",
    },
    {
      name: "Ledger",
      contains: WHY_EXPORT_LIVE ? `${LEDGER_CONTAINS} Also as CSV.` : LEDGER_CONTAINS,
      where: "/w/<address>/books/ledger.json",
    },
    { name: "Schema", contains: "The receipt format, documented field by field.", where: "/schema/receipt.v1.json" },
    { name: "llms.txt", contains: "How an AI should read all of the above.", where: "/llms.txt" },
    { name: "MCP server", contains: "Claude or any MCP client can query your receipt.", where: mcpAddCommand(siteOrigin) },
  ];
}

export const WHY_EXAMPLES_HEADING = "Real wallets, as data";
export const WHY_EXAMPLE_SOURCE = "priced from CoinGecko onchain daily closes";

export interface WhyLink {
  readonly href: string;
  readonly label: string;
}

export const WHY_CTA: WhyLink = { href: "/", label: "Find yours" };
export const WHY_SECONDARY_LINKS: readonly WhyLink[] = [
  { href: `${EXAMPLE_WALLET_HREF}/receipt`, label: "Open a real receipt" },
  { href: `${EXAMPLE_WALLET_HREF}/books/ledger.json`, label: "Download a ledger" },
  { href: `${EXAMPLE_WALLET_HREF}/ask`, label: "Ask an AI" },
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
