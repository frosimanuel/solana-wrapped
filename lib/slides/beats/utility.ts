/**
 * UTILITY (wave 3, deck-utility): the screen after the card. The deck ends on what you can do with your year, not only on
 * a share button: five doors, each with one line from this wallet's own report (the first, wave 4's "Take all your data",
 * says what the export page holds). Pure; no clock, no network.
 *
 * No new figure is computed here. Each example line reuses a string the deck or the receipt already shows:
 * - ask: one of the questions the receipt's AI prompt already asks (lib/receipt/i18n.ts `prompt.questions`), the one the
 *   deck's own story points at;
 * - duel: the persona title the persona screen and the card show;
 * - receipt: the receipt's coverage line, "N transactions read, X of Y tokens priced" (lib/receipt/i18n.ts `coverageRead`);
 * - books: the Top five's number one and its trade count, as that screen prints them; without the Top five, the card chip.
 * The test pins the copied strings to their sources (tests/lib/slides/deck-utility.test.ts), so a wording change there fails here.
 */

export type UtilityRowKey = "export" | "ask" | "duel" | "receipt" | "books";

export interface UtilityRow {
  readonly key: UtilityRowKey;
  readonly title: string;
  readonly href: string;
  /** One line from this wallet's report, or null when the report has nothing to say for this door. */
  readonly example: string | null;
}

export interface UtilityBeat {
  readonly rows: readonly UtilityRow[];
}

export const UTILITY_HEADLINE = "Your year doesn't end here.";

export const UTILITY_TITLES: Readonly<Record<UtilityRowKey, string>> = {
  export: "Take all your data",
  ask: "Ask any AI where your money went",
  duel: "Challenge a friend",
  receipt: "Your receipt: every number, with its source",
  books: "Your books, token by token",
};

/**
 * Three of the receipt prompt's questions, word for word (`receiptStrings("en").prompt.questions[0..2]`). A copy, not an
 * import: lib/receipt/i18n.ts imports the view model, so importing it back would make a cycle.
 */
export const ASK_EXAMPLES = {
  missed: "What did I miss by selling too early, and what did I win?",
  dead: "Which of my tokens died, and when did each one stop trading?",
  best: "What was my best decision of the year, and what was my worst?",
} as const;

export interface UtilityInput {
  readonly address: string;
  /** What if is in the planned deck with a sale on it. */
  readonly showsSale: boolean;
  /** The graveyard is in the planned deck with stones on it. */
  readonly showsDead: boolean;
  /** The persona title the persona screen and the card show; null for a wallet with no persona. */
  readonly personaTitle: string | null;
  /** `report.coverage`, the receipt's `coverage` verbatim; null on reports baked before coverage existed. */
  readonly coverage: { readonly transactions: number; readonly tokensPriced: number; readonly tokensRequested: number } | null;
  /**
   * The most-traded token: the Top five's number one and its trade count when that screen is in the deck, else the card
   * chip's token with no count (a count is said only where a screen already said it). `chip` is the card chip's word
   * ("Most traded", or "Only token" for a one-token wallet). Null when the report has no top token.
   */
  readonly topToken: { readonly chip: string; readonly label: string; readonly swaps: number | null } | null;
}

/** The receipt's own number format for a count (lib/receipt/i18n.ts `enNumber` with no decimals): "12,345", never "12.3K". */
function receiptCount(value: number): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/** The receipt's coverage line word for word (lib/receipt/i18n.ts `coverageRead`, English, numbers as the receipt prints them). */
export function coverageReadLine(c: NonNullable<UtilityInput["coverage"]>): string {
  return `${receiptCount(c.transactions)} transactions read, ${receiptCount(c.tokensPriced)} of ${receiptCount(c.tokensRequested)} tokens priced`;
}

function askExample(input: UtilityInput): string {
  if (input.showsSale) return ASK_EXAMPLES.missed;
  if (input.showsDead) return ASK_EXAMPLES.dead;
  return ASK_EXAMPLES.best;
}

function booksExample(top: UtilityInput["topToken"]): string | null {
  if (top === null) return null;
  if (top.swaps === null) return `${top.chip}: ${top.label}`;
  // The count exactly as the Top five's row prints it (components/slides/Top5Slide.tsx `figures`): "775 trades", "1 trade".
  return `${top.chip}: ${top.label}, ${top.swaps} ${top.swaps === 1 ? "trade" : "trades"}`;
}

/** The export row's line: what the export page lists, not a figure (app/w/[address]/export, lib/export/catalog.ts). */
export const EXPORT_EXAMPLE = "Receipt, books as JSON and CSV, AI prompt, MCP. Or all of it in one zip.";

function walletPath(address: string, page: "export" | "ask" | "receipt" | "books"): string {
  return `/w/${encodeURIComponent(address)}/${page}`;
}

/** The head-to-head start page with this wallet in the first field (the same URL as EndRow's `challengeHref`). */
export function duelPath(address: string): string {
  return `/vs?a=${encodeURIComponent(address)}`;
}

export function buildUtility(input: UtilityInput): UtilityBeat {
  const { address } = input;
  return {
    rows: [
      { key: "export", title: UTILITY_TITLES.export, href: walletPath(address, "export"), example: EXPORT_EXAMPLE },
      { key: "ask", title: UTILITY_TITLES.ask, href: walletPath(address, "ask"), example: askExample(input) },
      { key: "duel", title: UTILITY_TITLES.duel, href: duelPath(address), example: input.personaTitle === null ? null : `You: ${input.personaTitle}` },
      { key: "receipt", title: UTILITY_TITLES.receipt, href: walletPath(address, "receipt"), example: input.coverage === null ? null : coverageReadLine(input.coverage) },
      { key: "books", title: UTILITY_TITLES.books, href: walletPath(address, "books"), example: booksExample(input.topToken) },
    ],
  };
}
