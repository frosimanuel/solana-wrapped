import type { BookField, BookGroup } from "@/lib/ledger/books";
import { BOOK_HEADERS } from "@/lib/ledger/books";

const NUMERIC: ReadonlySet<BookField> = new Set(["swaps", "volumeUsd"]);

interface BookGroupsProps {
  readonly groups: readonly BookGroup[];
}

/**
 * A report-only ledger as short, fully labelled lists: one per kind of fact the saved wrap kept. Static (no sort, no
 * keys): each list is a handful of rows. Every cell is tagged with its ledger field and raw value for `pnpm ledger:check`.
 */
export function BookGroups({ groups }: BookGroupsProps): React.JSX.Element {
  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-8">
      {groups.map((group) => {
        const headingId = `books-${group.id}`;
        return (
          <section key={group.id} aria-labelledby={headingId} data-group={group.id} className="flex min-w-0 flex-col gap-2">
            <h2 id={headingId} className="text-[clamp(20px,5vw,26px)] leading-tight font-semibold">
              {group.title}
            </h2>
            <p className="text-meta text-ink-2">{group.blurb}</p>
            <table className="w-full border-collapse border-y border-rule text-left text-meta tabular-nums">
              <thead>
                <tr className="border-b border-rule">
                  {group.columns.map((field) => (
                    <th key={field} scope="col" className={`px-2 py-2 font-semibold ${NUMERIC.has(field) ? "text-right" : ""}`}>
                      {BOOK_HEADERS[field]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => (
                  <tr key={row.mint} data-mint={row.mint} className="border-b border-rule last:border-b-0">
                    {row.cells.map((cell) => {
                      const isMissing = cell.value === null;
                      const align = NUMERIC.has(cell.field) ? "text-right" : "";
                      const tone = isMissing ? "text-ink-2 italic" : "";
                      return (
                        <td
                          key={cell.field}
                          data-field={cell.field}
                          data-value={cell.value === null ? "" : String(cell.value)}
                          title={cell.field === "symbol" ? row.mint : undefined}
                          className={`px-2 py-2 whitespace-nowrap ${align} ${tone}`}
                        >
                          {cell.text}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
