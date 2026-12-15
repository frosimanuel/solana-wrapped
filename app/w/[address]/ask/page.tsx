import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AskView, type AskReceipt } from "@/components/ask/AskView";
import { receiptIndex } from "@/lib/ask/links";
import { loadAskTranscripts } from "@/lib/ask/transcripts";
import { buildReceipt } from "@/lib/receipt/build";
import { buildPrompt } from "@/lib/receipt/prompt";
import { fontVariables } from "@/lib/slides/fonts";
import { resolveSiteUrl } from "@/lib/site-url";
import { parseWalletAddress } from "@/lib/solana/address";
import { findReceiptReport } from "../receipt/load-report";
import { BRAND_NAME } from "@/lib/content/brand";

interface PageProps {
  readonly params: Promise<{ address: string }>;
}

/** A wallet's page is reachable by its link; it has no business in a search index. */
export const metadata: Metadata = {
  title: `Ask any AI about your year · ${BRAND_NAME}`,
  robots: { index: false, follow: false },
};

/**
 * /w/<address>/ask: how to ask any AI about this wallet's year (the MCP server, the copy-paste prompt, the format), and for
 * wallets in fixtures/ask/ the real, unedited sessions. A wallet with no finished report still gets the MCP command; the copy
 * step then points back to /w/<address>. Reads only: no provider call, no cache write.
 */
export default async function AskPage({ params }: PageProps): Promise<React.JSX.Element> {
  const { address: raw } = await params;
  const parsed = parseWalletAddress(raw);
  if (!parsed.ok) notFound();
  const report = await findReceiptReport(parsed.address);
  let receipt: AskReceipt | null = null;
  if (report !== null) {
    const built = buildReceipt(report, report.generatedAt, "en");
    receipt = { prompt: buildPrompt(built, "en"), index: receiptIndex(built) };
  }
  return (
    <main
      id="main"
      lang="en"
      data-field="night"
      className={`${fontVariables} dark receipt-page flex w-full flex-1 flex-col font-sans`}
    >
      <AskView
        address={parsed.address}
        siteOrigin={resolveSiteUrl(process.env).origin}
        receipt={receipt}
        transcripts={loadAskTranscripts(parsed.address)}
      />
    </main>
  );
}
