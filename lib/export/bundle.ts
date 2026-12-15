import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Ledger } from "@/lib/ledger/types";
import { buildReceipt } from "@/lib/receipt/build";
import { toMarkdown } from "@/lib/receipt/markdown";
import { buildPrompt } from "@/lib/receipt/prompt";
import type { Report } from "@/lib/report/types";
import { exportItems, exportReadme, solwrapMcpCommand, type ExportItemKey } from "./catalog";
import { ledgerToCsv } from "./ledger-csv";
import { buildZip, type ZipEntry } from "./zip";

/** Published files read from public/ (shipped with the zip route through outputFileTracingIncludes in next.config.ts). */
function publicFile(relative: string): string {
  return readFileSync(path.join(process.cwd(), "public", relative), "utf8");
}

export interface BundleInput {
  readonly address: string;
  readonly report: Report;
  readonly ledger: Ledger | null;
  readonly siteOrigin: string;
}

/**
 * The files of "Download everything", in zip order: README.txt first, then one file per export item. The receipt files are
 * byte for byte what /api/receipt/<address> serves (English); the ledger is what books/ledger.json serves, pretty-printed.
 * Reads only: no provider call, no cache write.
 */
export function bundleFiles(input: BundleInput): readonly { readonly name: string; readonly text: string }[] {
  const receipt = buildReceipt(input.report, input.report.generatedAt);
  const items = exportItems(input.address, input.ledger?.source ?? null);
  const content: Readonly<Record<ExportItemKey, () => string>> = {
    receiptMd: () => toMarkdown(receipt),
    receiptJson: () => `${JSON.stringify(receipt, null, 2)}\n`,
    ledgerJson: () => `${JSON.stringify(input.ledger, null, 2)}\n`,
    ledgerCsv: () => (input.ledger === null ? "" : ledgerToCsv(input.ledger)),
    prompt: () => `${buildPrompt(receipt)}\n`,
    mcp: () =>
      `${solwrapMcpCommand(input.siteOrigin)}\n\nAny app that adds an MCP server by URL can use: ${input.siteOrigin}/api/mcp\n`,
    schema: () => publicFile("schema/receipt.v1.json"),
    llms: () => publicFile("llms.txt"),
  };
  const readme = exportReadme({ address: input.address, generatedAt: input.report.generatedAt, siteOrigin: input.siteOrigin, items });
  return [{ name: "README.txt", text: readme }, ...items.map((item) => ({ name: item.zipPath, text: content[item.key]() }))];
}

/** `solwrap-5FZf-ftiJ.zip`. */
export function bundleFilename(address: string): string {
  return `solwrap-${address.slice(0, 4)}-${address.slice(-4)}.zip`;
}

export function buildBundleZip(input: BundleInput): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = bundleFiles(input).map((f) => ({ name: `${bundleFilename(input.address).replace(/\.zip$/, "")}/${f.name}`, data: encoder.encode(f.text) }));
  const stamped = new Date(input.report.generatedAt);
  return buildZip(entries, Number.isNaN(stamped.getTime()) ? new Date(Date.UTC(1980, 0, 1)) : stamped);
}
