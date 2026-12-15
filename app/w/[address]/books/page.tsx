import type { Metadata } from "next";
import { BooksView } from "@/components/books/BooksView";
import { loadBooks } from "@/lib/ledger/load";
import { fontVariables } from "@/lib/slides/fonts";
import "@/components/books/books.css";
import { BRAND_NAME } from "@/lib/content/brand";

export const metadata: Metadata = {
  title: `Your books · ${BRAND_NAME}`,
  description: "Every token you traded this year: bought, sold, profit and loss, what you still hold.",
};

interface PageProps {
  readonly params: Promise<{ address: string }>;
}

/** Server-rendered from the stored ledger, else from one built on the fly from the finished report. No cache write. */
export default async function BooksPage({ params }: PageProps): Promise<React.JSX.Element> {
  const { address } = await params;
  const books = await loadBooks(address);
  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col bg-background font-sans text-foreground`}>
      {books === null ? (
        <div data-slot="books" className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
          <header data-slot="books-masthead" className="flex flex-col gap-2">
            <h1 className="type-display-word">No books yet</h1>
          </header>
          <p className="text-meta">This wallet has no finished wrap to read from. Open its wrap first, then come back.</p>
          <a href={`/w/${encodeURIComponent(address)}`} className="type-tag self-start underline underline-offset-4">
            Open the wrap
          </a>
        </div>
      ) : (
        <BooksView ledger={books.ledger} />
      )}
    </main>
  );
}
