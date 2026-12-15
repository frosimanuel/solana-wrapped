import type { FooterFact } from "@/lib/ledger/books";

interface BooksFooterProps {
  readonly facts: readonly FooterFact[];
  readonly note: string;
  /** Null when nothing on the page was costed (a report-only ledger). */
  readonly method: string | null;
}

/** Coverage and sync line under the table. Each fact is tagged with the ledger path it shows. */
export function BooksFooter({ facts, note, method }: BooksFooterProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1 text-meta text-ink-2" data-slot="books-coverage">
      <p>{note}</p>
      <p>
        {method === null ? null : (
          <>
            Cost basis: <span>{method}</span>.{" "}
          </>
        )}
        {facts.map((f, i) => (
          <span key={f.path}>
            {i > 0 ? " · " : ""}
            <span data-path={f.path} data-value={String(f.value)}>
              {f.text}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}
