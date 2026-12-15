import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptDocument } from "@/components/receipt/ReceiptDocument";
import { buildReceipt } from "@/lib/receipt/build";
import { buildDataSources } from "@/lib/receipt/data-sources";
import { localeOf, receiptStrings } from "@/lib/receipt/i18n";
import { fontVariables } from "@/lib/slides/fonts";
import { parseWalletAddress } from "@/lib/solana/address";
import { findReceiptReport } from "./load-report";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

interface PageProps {
  readonly params: Promise<{ address: string }>;
  readonly searchParams: SearchParams;
}

/** The tab title in the page's language. A wallet's receipt is reachable by its link; it has no business in a search index. */
export async function generateMetadata({ searchParams }: { readonly searchParams: SearchParams }): Promise<Metadata> {
  const locale = localeOf((await searchParams).lang);
  return { title: receiptStrings(locale).page.metadataTitle, robots: { index: false, follow: false } };
}

/**
 * /w/<address>/receipt (W1.5): the year as one document; `?lang=es` renders the same receipt in Spanish (lib/receipt/i18n.ts).
 * A missing or expired report renders the segment's not-found.
 */
export default async function ReceiptPage({ params, searchParams }: PageProps): Promise<React.JSX.Element> {
  const { address: raw } = await params;
  const locale = localeOf((await searchParams).lang);
  const parsed = parseWalletAddress(raw);
  if (!parsed.ok) notFound();
  const report = await findReceiptReport(parsed.address);
  if (report === null) notFound();
  const receipt = buildReceipt(report, report.generatedAt, locale);
  return (
    <main
      id="main"
      lang={locale}
      data-field="night"
      className={`${fontVariables} dark receipt-page flex w-full flex-1 flex-col font-sans`}
    >
      <ReceiptDocument receipt={receipt} locale={locale} dataSources={buildDataSources(report, locale)} />
    </main>
  );
}
