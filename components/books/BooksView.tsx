import { Attribution } from "@/components/landing/Attribution";
import { bookRows, footerFacts, sourceNote } from "@/lib/ledger/books";
import type { Ledger } from "@/lib/ledger/types";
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
  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <a href={`/w/${ledger.address}`} className="type-tag self-start underline-offset-4 hover:underline">
          ← Back to the wrap
        </a>
        <h1 className="text-[clamp(28px,8vw,44px)] leading-tight font-semibold">Your books</h1>
        <p className="text-meta text-ink-2">
          Wallet <span data-path="address">{shortAddress(ledger.address)}</span>, year <span data-path="year">{ledger.year}</span>.{" "}
          <a href={exportHref} className="underline underline-offset-4">
            Download the ledger (JSON)
          </a>
        </p>
      </header>
      {/* A report-only ledger has no PnL per token: open on the column it does have. */}
      <TokenTable rows={bookRows(ledger)} initialSort={ledger.source === "report" ? "swaps" : "pnlUsd"} />
      <footer className="flex flex-col gap-3">
        <BooksFooter facts={footerFacts(ledger)} note={sourceNote(ledger)} method={ledger.costBasisMethod} />
        <Attribution />
        <p className="type-footer">Public on-chain data. Not financial advice.</p>
      </footer>
    </div>
  );
}
