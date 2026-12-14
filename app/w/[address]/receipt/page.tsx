import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptDocument } from "@/components/receipt/ReceiptDocument";
import { buildReceipt } from "@/lib/receipt/build";
import { fontVariables } from "@/lib/slides/fonts";
import { parseWalletAddress } from "@/lib/solana/address";
import { findReceiptReport } from "./load-report";

export const metadata: Metadata = {
  title: "Your Solana year, the receipt",
  // A wallet's receipt is reachable by its link; it has no business in a search index.
  robots: { index: false, follow: false },
};

interface PageProps {
  readonly params: Promise<{ address: string }>;
}

/** /w/<address>/receipt (W1.5): the year as one document. A missing or expired report renders the segment's not-found. */
export default async function ReceiptPage({ params }: PageProps): Promise<React.JSX.Element> {
  const { address: raw } = await params;
  const parsed = parseWalletAddress(raw);
  if (!parsed.ok) notFound();
  const report = await findReceiptReport(parsed.address);
  if (report === null) notFound();
  const receipt = buildReceipt(report, report.generatedAt);
  return (
    <main id="main" data-field="night" className={`${fontVariables} dark receipt-page flex w-full flex-1 flex-col font-sans`}>
      <ReceiptDocument receipt={receipt} />
    </main>
  );
}
