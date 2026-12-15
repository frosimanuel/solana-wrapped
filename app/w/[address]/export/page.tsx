import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExportView } from "@/components/export/ExportView";
import { EXPORT_SUBLINE, EXPORT_TITLE, exportItems, solwrapMcpCommand } from "@/lib/export/catalog";
import { loadBooks } from "@/lib/ledger/load";
import { buildReceipt } from "@/lib/receipt/build";
import { buildPrompt } from "@/lib/receipt/prompt";
import { resolveSiteUrl } from "@/lib/site-url";
import { fontVariables } from "@/lib/slides/fonts";
import { parseWalletAddress } from "@/lib/solana/address";
import { findReceiptReport } from "../receipt/load-report";
import "@/components/receipt/receipt.css";
import "@/components/export/export.css";

/** A wallet's export is reachable by its link; it has no business in a search index. */
export const metadata: Metadata = {
  title: `${EXPORT_TITLE} · Solwrap`,
  description: EXPORT_SUBLINE,
  robots: { index: false, follow: false },
};

interface PageProps {
  readonly params: Promise<{ address: string }>;
}

/**
 * /w/<address>/export (wave 4): every export of this wallet's data, one click each, and one zip with all of it. Reads the
 * same stored report the receipt reads and the same ledger the books read; no provider call, no cache write. A wallet
 * with no finished report renders a short "nothing yet" state that points back to its wrap.
 */
export default async function ExportPage({ params }: PageProps): Promise<React.JSX.Element> {
  const { address: raw } = await params;
  const parsed = parseWalletAddress(raw);
  if (!parsed.ok) notFound();
  const address = parsed.address;
  const report = await findReceiptReport(address);
  const main = `${fontVariables} dark receipt-page flex w-full flex-1 flex-col font-sans`;
  if (report === null) {
    return (
      <main id="main" data-field="night" className={main}>
        <article className="receipt-doc" data-slot="export-empty">
          <h1 className="receipt-h1">Nothing to export yet</h1>
          <p className="receipt-prose">This wallet has no finished wrap to export. Open its wrap first, then come back.</p>
          <a href={`/w/${encodeURIComponent(address)}`} className="export-link">
            Open the wrap
          </a>
        </article>
      </main>
    );
  }
  const books = await loadBooks(address);
  const receipt = buildReceipt(report, report.generatedAt);
  const items = exportItems(address, books?.ledger.source ?? null);
  return (
    <main id="main" data-field="night" className={main}>
      <ExportView
        address={address}
        items={items}
        prompt={buildPrompt(receipt)}
        mcpCommand={solwrapMcpCommand(resolveSiteUrl(process.env).origin)}
      />
    </main>
  );
}
