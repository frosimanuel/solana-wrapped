import { mcpAddCommand } from "@/components/receipt/McpSnippet";
import exampleReport from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import rivalReport from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import rawDeaths from "@/public/data/token-deaths.v1.json";
import { tokenDeathsSchema, type TokenDeath } from "@/lib/autopsy/schema";
import { tokenLabel } from "@/lib/content/token-label";
import { buildReceipt } from "@/lib/receipt/build";
import type { ReceiptSection } from "@/lib/receipt/types";
import { reportSchema, type Report } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { shortAddress } from "@/lib/slides/view-model";
import { compareReports, versusPath } from "@/lib/versus/compare";
import { duelLabel, duelScore } from "@/lib/versus/share-text";

/**
 * "More than a Wrapped", the landing below the fold (wave 3, landing-utility): what the product does after the deck, each
 * tile a real example read from a committed fixture at render time. No figure here is typed: the duel is the comparer run
 * on the two baked reports, the receipt line is the example wallet's own receipt, the autopsy line is one dataset row.
 */

/** The duel the landing shows: the example wallet against FKey, both baked pool wallets. */
export const DUEL_RIVAL_ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

export const UTILITY_HEADING = "More than a Wrapped";

/** The receipt screen the tile quotes: the hook figure (money left by selling early), the one the landing headline asks about. */
const RECEIPT_SECTION_KEY = "what-if";

export interface AskTile {
  readonly href: string;
  readonly command: string;
}

export interface DuelTile {
  readonly href: string;
  /** "5 : 1", as the duel page and its share text print it. */
  readonly score: string;
  readonly labelA: string;
  readonly labelB: string;
  readonly handleA: string;
  readonly handleB: string;
}

export interface ReceiptTile {
  readonly href: string;
  /** Whose receipt: the example wallet's short address ("5FZf...ftiJ"). */
  readonly wallet: string;
  /** The screen's big number as the deck shows it ("$9,672"). */
  readonly figure: string;
  /** Its caption ("left behind by selling too early"). */
  readonly caption: string;
  readonly endpoint: string;
  readonly window: string;
}

export interface AutopsyTile {
  readonly href: string;
  readonly token: string;
  readonly lastTradingDay: string;
  readonly daysLived: number;
}

function parseReport(raw: unknown, address: string): Report | null {
  const parsed = reportSchema.safeParse(raw);
  const isThatWallet = parsed.success && parsed.data.address === address;
  return isThatWallet ? parsed.data : null;
}

const EXAMPLE = parseReport(exampleReport, EXAMPLE_WALLET_ADDRESS);
const RIVAL = parseReport(rivalReport, DUEL_RIVAL_ADDRESS);

/** The ask page for the example wallet, with the one-line command that plugs the MCP server into Claude Code. */
export function askTile(siteOrigin: string): AskTile {
  return { href: `/w/${EXAMPLE_WALLET_ADDRESS}/ask`, command: mcpAddCommand(siteOrigin) };
}

/** The comparer on the two baked reports, the same call the duel page makes (`compareReports`). Null without both. */
export function duelTile(): DuelTile | null {
  if (EXAMPLE === null || RIVAL === null) return null;
  const result = compareReports(EXAMPLE, RIVAL);
  return {
    href: versusPath(EXAMPLE_WALLET_ADDRESS, DUEL_RIVAL_ADDRESS),
    score: duelScore(result),
    labelA: duelLabel(result, "a"),
    labelB: duelLabel(result, "b"),
    handleA: result.a.handle,
    handleB: result.b.handle,
  };
}

function quotedSection(sections: readonly ReceiptSection[]): ReceiptSection | null {
  return sections.find((s) => s.key === RECEIPT_SECTION_KEY && s.hero !== null) ?? null;
}

/**
 * One line of the example wallet's receipt (`buildReceipt`, what `/receipt` redirects to): the hook figure, its caption,
 * and the CoinGecko endpoint and window its provenance names. Null when the receipt has no such screen.
 */
export function receiptTile(): ReceiptTile | null {
  if (EXAMPLE === null) return null;
  const section = quotedSection(buildReceipt(EXAMPLE, EXAMPLE.generatedAt).sections);
  const hero = section?.hero ?? null;
  const source = section?.provenance.entries.find((e) => e.source === "coingecko") ?? null;
  const period = source?.window;
  if (hero === null || source === null || period === undefined) return null;
  return { href: "/receipt", wallet: shortAddress(EXAMPLE.address), figure: hero.text, caption: hero.tag, endpoint: source.endpoint, window: period };
}

/** The dataset row the tile quotes: the death judged on committed candles with the busiest peak day. */
function quotedDeath(tokens: readonly TokenDeath[]): TokenDeath | null {
  const fromCandles = tokens.filter((t) => t.evidence === "candles" && t.peakVolumeUsd !== null);
  const sorted = [...fromCandles].sort((x, y) => (y.peakVolumeUsd ?? 0) - (x.peakVolumeUsd ?? 0));
  return sorted[0] ?? null;
}

/** One row of the public token-deaths dataset, in the autopsy table's own terms (last $100 day, days lived). */
export function autopsyTile(): AutopsyTile | null {
  const parsed = tokenDeathsSchema.safeParse(rawDeaths);
  if (!parsed.success) return null;
  const death = quotedDeath(parsed.data.tokens);
  if (death === null) return null;
  return {
    href: "/autopsy",
    token: tokenLabel(death, parsed.data.tokens),
    lastTradingDay: death.lastTradingDay,
    daysLived: death.daysLived,
  };
}
