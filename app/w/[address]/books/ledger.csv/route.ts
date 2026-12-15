import { ledgerCsvFilename, ledgerToCsv } from "@/lib/export/ledger-csv";
import { loadBooks } from "@/lib/ledger/load";

export const runtime = "nodejs";

interface Context {
  readonly params: Promise<{ address: string }>;
}

/**
 * The books as CSV: one row per token, the same positions and order as books/ledger.json (lib/export/ledger-csv.ts).
 * Read-only: no cache write, no provider call.
 */
export async function GET(_request: Request, context: Context): Promise<Response> {
  const { address } = await context.params;
  const books = await loadBooks(address);
  if (books === null) return Response.json({ error: "No finished report for this wallet yet." }, { status: 404 });
  return new Response(ledgerToCsv(books.ledger), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${ledgerCsvFilename(address)}"`,
      "cache-control": "no-store",
      "x-ledger-origin": books.origin,
    },
  });
}
