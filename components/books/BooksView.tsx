import { Attribution } from "@/components/landing/Attribution";
import { bookGroups, bookRows, footerFacts, keptNote, limitsNote, sourceNote } from "@/lib/ledger/books";
import type { Ledger } from "@/lib/ledger/types";
import { BookGroups } from "./BookGroups";
import { BooksFooter } from "./BooksFooter";
import { TokenTable } from "./TokenTable";

interface BooksViewProps {
  readonly ledger: Ledger;
}

function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

/**
 * "Your books": the whole screen as one synchronous component, so `pnpm ledger:check` renders exactly what the page
 * renders. Every number on it is tagged with the ledger field or path it comes from.
 */
export function BooksView({ ledger }: BooksViewProps): React.JSX.Element {
  const exportHref = `/w/${ledger.address}/books/ledger.json`;
  /** Set only for a report-only ledger: it has no per-token money, so it shows what the wrap kept instead of the table. */
  const limits = limitsNote(ledger);
  return (
    <div data-slot="books" className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-4 py-8">
      <header data-slot="books-masthead" className="flex flex-col gap-2">
        <a href={`/w/${ledger.address}`} className="type-tag self-start underline-offset-4 hover:underline">
          ← Back to the wrap
        </a>
        <h1 className="type-display-word">Your books</h1>
        <p className="text-meta text-ink-2">
          Wallet <span data-path="address">{shortAddress(ledger.address)}</span>, year <span data-path="year">{ledger.year}</span>.{" "}
          <a href={exportHref} className="underline underline-offset-4">
            Download the ledger (JSON)
          </a>
          {" · "}
          <a href={`/w/${ledger.address}/books/ledger.csv`} className="underline underline-offset-4" data-slot="books-csv">
            CSV
          </a>
          {" · "}
          <a href={`/w/${ledger.address}/export`} className="underline underline-offset-4" data-slot="books-export">
            Take all your data
          </a>
        </p>
      </header>
      {limits === null ? (
        <TokenTable rows={bookRows(ledger)} initialSort="pnlUsd" />
      ) : (
        <>
          <p className="max-w-3xl text-body" data-slot="books-kept">
            {keptNote(ledger)}
          </p>
          <p className="max-w-3xl border-l-2 border-rule pl-3 text-meta" data-slot="books-limits">
            {limits}
          </p>
          <BookGroups groups={bookGroups(ledger)} />
        </>
      )}
      <footer className="flex flex-col gap-3">
        <BooksFooter facts={footerFacts(ledger)} note={sourceNote(ledger)} method={limits === null ? ledger.costBasisMethod : null} />
        <Attribution />
        <p className="type-footer">Public on-chain data. Not financial advice.</p>
      </footer>
    </div>
  );
}
