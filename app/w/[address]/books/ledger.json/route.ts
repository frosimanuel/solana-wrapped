import { loadBooks } from "@/lib/ledger/load";

export const runtime = "nodejs";

interface Context {
  readonly params: Promise<{ address: string }>;
}

/**
 * The ledger export: the same ledger the books page renders, as JSON (schemaVersion, lastSyncedAt, positions,
 * dailyRows, coverage). Read-only: no cache write, no provider call.
 */
export async function GET(_request: Request, context: Context): Promise<Response> {
  const { address } = await context.params;
  const books = await loadBooks(address);
  if (books === null) return Response.json({ error: "No finished report for this wallet yet." }, { status: 404 });
  return Response.json(books.ledger, {
    headers: {
      "content-disposition": `attachment; filename="solana-wrapped-ledger-${address}.json"`,
      "cache-control": "no-store",
      "x-ledger-origin": books.origin,
    },
  });
}
