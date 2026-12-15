import { findReceiptReport } from "@/app/w/[address]/receipt/load-report";
import { buildBundleZip, bundleFilename } from "@/lib/export/bundle";
import { loadBooks } from "@/lib/ledger/load";
import { resolveSiteUrl } from "@/lib/site-url";
import { parseWalletAddress } from "@/lib/solana/address";

export const runtime = "nodejs";

interface Context {
  readonly params: Promise<{ address: string }>;
}

/**
 * "Download everything": one zip with the receipt (md, json), the books (json, csv), the AI prompt, the MCP command, the
 * schema, llms.txt and a README.txt naming each file and its sources. Built on the server from the stored report, so the
 * page ships no zip code. Read-only: no cache write, no provider call.
 */
export async function GET(_request: Request, context: Context): Promise<Response> {
  const { address: raw } = await context.params;
  const parsed = parseWalletAddress(raw);
  if (!parsed.ok) return Response.json({ error: "Not a Solana wallet address." }, { status: 400 });
  const report = await findReceiptReport(parsed.address);
  if (report === null) return Response.json({ error: "No finished report for this wallet yet." }, { status: 404 });
  const books = await loadBooks(parsed.address);
  const zip = buildBundleZip({
    address: parsed.address,
    report,
    ledger: books?.ledger ?? null,
    siteOrigin: resolveSiteUrl(process.env).origin,
  });
  return new Response(zip, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${bundleFilename(parsed.address)}"`,
      "cache-control": "no-store",
    },
  });
}
