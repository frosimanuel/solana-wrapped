import "server-only";
import { findReceiptReport } from "@/app/w/[address]/receipt/load-report";
import { exclusionSentence, METHOD_URL } from "@/lib/autopsy/copy";
import { TOKEN_DEATHS_DATA_PATH, TOKEN_DEATHS_SCHEMA_PATH, tokenDeathsSchema } from "@/lib/autopsy/schema";
import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import { buildReceipt } from "@/lib/receipt/build";
import { DEFAULT_LOCALE, localeOf } from "@/lib/receipt/i18n";
import { toMarkdown } from "@/lib/receipt/markdown";
import { PROMPT_PREAMBLE } from "@/lib/receipt/prompt";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import { parseWalletAddress } from "@/lib/solana/address";
import rawDeaths from "@/public/data/token-deaths.v1.json";
import type { ServerSpec, ToolDefinition, ToolResult } from "./protocol";
import { explainField } from "./schema-field";

/**
 * The four read-only tools of /api/mcp. Every tool reads what already exists (committed demo reports, the cached report of
 * a wallet someone opened in the app, committed public files): none calls CoinGecko or Helius and none starts a job, so an
 * agent can never spend provider credits through this server.
 */

export const MCP_SERVER_NAME = "solana-wrapped";
export const MCP_SERVER_VERSION = "1.0.0";

const ATTRIBUTION_LINE = `${ATTRIBUTION_TEXT} (${ATTRIBUTION_URL}). Wallet transaction lists come from Helius.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

function text(body: string): ToolResult {
  return { content: [{ type: "text", text: body }] };
}

function toolError(body: string): ToolResult {
  return { content: [{ type: "text", text: body }], isError: true };
}

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

/** The message for a wallet with no finished report: what happened, why, and the one way forward (the app). */
export function noReportMessage(address: string, origin: string): string {
  return [
    `No finished Solana Wrapped report exists for ${address} yet.`,
    "This server only reads reports that are already built. It never starts a new one, so it spends no data credits.",
    `To build this wallet's year, open ${origin}/w/${address} in a browser (it takes about a minute), then call get_receipt again.`,
    "Reports for wallets other than the demo wallets are kept for 7 days after they were built or last opened.",
    "The demo wallets always work: call list_demo_wallets.",
  ].join("\n");
}

function getReceiptTool(origin: string): ToolDefinition {
  return {
    name: "get_receipt",
    title: "Get a wallet's receipt",
    description:
      "The 2026 year-in-review receipt of a Solana wallet: every number the deck states, with its exact value, unit, source endpoint and window, plus what the report could not see. Only reports that already exist are returned; for any other wallet the answer says how to build one in the app. `md` is easiest to read; `json` follows the receipt v1 schema (see explain_field).",
    inputSchema: {
      type: "object",
      properties: {
        address: { type: "string", description: "Solana wallet address, base58." },
        format: { type: "string", enum: ["md", "json"], default: "md", description: "md (default) or json." },
        lang: { type: "string", enum: ["en", "es"], default: "en", description: "Language of the receipt's own labels." },
      },
      required: ["address"],
      additionalProperties: false,
    },
    annotations: { title: "Get a wallet's receipt", ...READ_ONLY },
    async run(args): Promise<ToolResult> {
      const raw = typeof args.address === "string" ? args.address : "";
      const parsed = parseWalletAddress(raw);
      if (!parsed.ok) return toolError(`That is not a valid Solana wallet address: "${raw}". Pass a base58 address.`);
      const format = args.format ?? "md";
      if (format !== "md" && format !== "json") return toolError('`format` must be "md" or "json".');
      const locale = localeOf(typeof args.lang === "string" ? args.lang : DEFAULT_LOCALE);
      const report = await findReceiptReport(parsed.address);
      if (report === null) return toolError(noReportMessage(parsed.address, origin));
      const receipt = buildReceipt(report, report.generatedAt, locale);
      const body = format === "md" ? toMarkdown(receipt, locale) : json(receipt);
      return text(body);
    },
  };
}

function listDemoWalletsTool(origin: string): ToolDefinition {
  return {
    name: "list_demo_wallets",
    title: "List the demo wallets",
    description:
      "The Solana wallets whose 2026 reports are always available, each with a one-line summary and links to its deck and receipt. Any of these addresses works with get_receipt.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "List the demo wallets", ...READ_ONLY },
    async run(): Promise<ToolResult> {
      const wallets = DEMO_POOL.map((entry) => ({
        address: entry.address,
        summary: entry.line,
        deck: `${origin}/w/${entry.address}`,
        receipt: `${origin}/w/${entry.address}/receipt`,
      }));
      return text(json({ wallets, attribution: ATTRIBUTION_LINE }));
    },
  };
}

function explainFieldTool(origin: string): ToolDefinition {
  return {
    name: "explain_field",
    title: "Explain a receipt field",
    description:
      "What a field of the receipt JSON means, from the published JSON Schema (receipt v1): its type, whether it can be null, its allowed values and its child fields. Use dotted paths; `[]` steps into an array, e.g. `window.truncatedAt`, `amounts[].unit`, `sections[].provenance.entries[].endpoint`. An empty path lists the top-level fields.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string", description: "Dotted field path, e.g. amounts[].value. Empty for the top level." } },
      additionalProperties: false,
    },
    annotations: { title: "Explain a receipt field", ...READ_ONLY },
    async run(args): Promise<ToolResult> {
      const path = typeof args.path === "string" ? args.path : "";
      const result = explainField(path);
      if (!result.ok) {
        return toolError(`${result.message} Fields there: ${result.validHere.join(", ")}. Schema: ${origin}/schema/receipt.v1.json`);
      }
      return text(json({ ...result.field, schema: `${origin}/schema/receipt.v1.json` }));
    },
  };
}

function getAutopsyTool(origin: string): ToolDefinition {
  return {
    name: "get_autopsy",
    title: "Get the token autopsy",
    description:
      "The Autopsy: a small public dataset of Solana tokens that stopped trading, with each token's last trading day by the app's death rule (CoinGecko daily candles), the rule itself, its sources and what was left out. Too small to say how often Solana tokens die.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "Get the token autopsy", ...READ_ONLY },
    async run(): Promise<ToolResult> {
      const dataset = tokenDeathsSchema.parse(rawDeaths);
      return text(
        json({
          page: `${origin}/autopsy`,
          data: `${origin}${TOKEN_DEATHS_DATA_PATH}`,
          schema: `${origin}${TOKEN_DEATHS_SCHEMA_PATH}`,
          method: METHOD_URL,
          rule: dataset.rule.statement,
          leftOut: exclusionSentence(dataset),
          attribution: ATTRIBUTION_LINE,
          dataset,
        }),
      );
    },
  };
}

/** How an agent should use the receipts: the receipt page's own prompt preamble, plus where the guide lives. */
function instructions(origin: string): string {
  return [
    "Solana Wrapped: read-only year-in-review receipts for Solana wallets (calendar 2026, UTC).",
    "Start with list_demo_wallets or get_receipt. Use explain_field for any receipt JSON field. get_autopsy returns the public token-death dataset.",
    `When answering from a receipt: ${PROMPT_PREAMBLE}`,
    `Full guide: ${origin}/llms.txt`,
  ].join("\n");
}

export function mcpServerSpec(origin: string): ServerSpec {
  return {
    name: MCP_SERVER_NAME,
    title: "Solana Wrapped",
    version: MCP_SERVER_VERSION,
    instructions: instructions(origin),
    tools: [getReceiptTool(origin), listDemoWalletsTool(origin), explainFieldTool(origin), getAutopsyTool(origin)],
  };
}
