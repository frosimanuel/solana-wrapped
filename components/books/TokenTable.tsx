"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DESKTOP_HINT_CLASS } from "@/components/slides/hint-classes";
import { Input } from "@/components/ui/input";
import { BOOK_COLUMNS, BOOK_HEADERS, type BookCell, type BookField, type BookRow } from "@/lib/ledger/books";

/** The sort cycle `s` walks through: the most useful first. Text columns sort A to Z, numbers and dates high to low. */
export const SORT_CYCLE: readonly BookField[] = ["pnlUsd", "boughtUsd", "soldUsd", "holdingValueUsd", "swaps", "lastActivity", "symbol"];

const NUMERIC: ReadonlySet<BookField> = new Set(["boughtUsd", "soldUsd", "pnlUsd", "holdingValueUsd", "swaps"]);

function cellOf(row: BookRow, field: BookField): BookCell | undefined {
  return row.cells.find((c) => c.field === field);
}

/** Nulls always last, whatever the direction. */
export function compareRows(a: BookRow, b: BookRow, field: BookField): number {
  const av = cellOf(a, field)?.value ?? null;
  const bv = cellOf(b, field)?.value ?? null;
  if (av === null && bv === null) return a.mint < b.mint ? -1 : 1;
  if (av === null) return 1;
  if (bv === null) return -1;
  if (typeof av === "number" && typeof bv === "number" && av !== bv) return bv - av;
  if (typeof av === "string" && typeof bv === "string" && av !== bv) {
    const isAscending = field === "symbol" || field === "status";
    return isAscending ? av.localeCompare(bv) : bv.localeCompare(av);
  }
  return a.mint < b.mint ? -1 : 1;
}

export function filterRows(rows: readonly BookRow[], query: string): readonly BookRow[] {
  const q = query.trim().toLowerCase();
  if (q === "") return rows;
  return rows.filter((r) => r.mint.toLowerCase().includes(q) || (cellOf(r, "symbol")?.text.toLowerCase().includes(q) ?? false));
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
}

interface TokenTableProps {
  readonly rows: readonly BookRow[];
  /** Field the table opens sorted by; must be in SORT_CYCLE. */
  readonly initialSort?: BookField;
}

export function TokenTable({ rows, initialSort = "pnlUsd" }: TokenTableProps): React.JSX.Element {
  const [sortIndex, setSortIndex] = useState(Math.max(0, SORT_CYCLE.indexOf(initialSort)));
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const filterRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);

  const sortField = SORT_CYCLE[sortIndex % SORT_CYCLE.length] ?? "pnlUsd";
  const visible = useMemo(() => [...filterRows(rows, query)].sort((a, b) => compareRows(a, b, sortField)), [rows, query, sortField]);
  const activeIndex = Math.min(active, Math.max(0, visible.length - 1));

  const move = useCallback(
    (delta: number) => {
      if (visible.length === 0) return;
      const next = Math.min(visible.length - 1, Math.max(0, activeIndex + delta));
      setActive(next);
      rowRefs.current[next]?.focus({ preventScroll: false });
    },
    [activeIndex, visible.length],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
        return;
      }
      if (e.key === "j") {
        e.preventDefault();
        move(1);
      } else if (e.key === "k") {
        e.preventDefault();
        move(-1);
      } else if (e.key === "s") {
        e.preventDefault();
        setSortIndex((i) => (i + 1) % SORT_CYCLE.length);
        setActive(0);
      } else if (e.key === "/") {
        e.preventDefault();
        filterRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <label className="flex min-w-0 flex-1 basis-56 flex-col">
          <span className="text-meta text-ink-2">
            Filter tokens<span data-hint="keys" className={DESKTOP_HINT_CLASS}> (press /)</span>
          </span>
          <Input
            ref={filterRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Name or mint"
            aria-controls="books-table"
          />
        </label>
        <button
          type="button"
          className="h-12 text-meta underline underline-offset-4"
          onClick={() => {
            setSortIndex((i) => (i + 1) % SORT_CYCLE.length);
            setActive(0);
          }}
        >
          Sorted by {BOOK_HEADERS[sortField]}
          <span data-hint="keys" className={DESKTOP_HINT_CLASS}> (press s)</span>
        </button>
      </div>
      <p className="text-meta text-ink-2" aria-live="polite">
        <span data-count="visible">{visible.length === rows.length ? "All tokens" : "Filtered"}</span>
        <span data-hint="keys" className={DESKTOP_HINT_CLASS}>{" · j/k to move"}</span>
      </p>
      <div className="max-w-full overflow-x-auto border-y border-rule" role="region" aria-label="Your books" tabIndex={0}>
        <table id="books-table" className="w-full min-w-[640px] border-collapse text-left text-meta tabular-nums">
          <thead>
            <tr className="border-b border-rule">
              {BOOK_COLUMNS.map((field) => (
                <th
                  key={field}
                  scope="col"
                  aria-sort={field === sortField ? (field === "symbol" ? "ascending" : "descending") : undefined}
                  className={`px-2 py-2 font-semibold uppercase tracking-wide ${NUMERIC.has(field) ? "text-right" : ""}`}
                >
                  {BOOK_HEADERS[field]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr
                key={row.mint}
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                tabIndex={i === activeIndex ? 0 : -1}
                aria-selected={i === activeIndex}
                data-mint={row.mint}
                onFocus={() => setActive(i)}
                className="border-b border-rule last:border-b-0 outline-none focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:bg-muted"
              >
                {row.cells.map((cell) => (
                  <td
                    key={cell.field}
                    data-field={cell.field}
                    data-value={cell.value === null ? "" : String(cell.value)}
                    title={cell.field === "symbol" ? row.mint : undefined}
                    className={`px-2 py-2 whitespace-nowrap ${NUMERIC.has(cell.field) ? "text-right" : ""}`}
                  >
                    {cell.text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 ? <p className="px-2 py-4 text-meta text-ink-2">No token matches that filter.</p> : null}
      </div>
    </div>
  );
}
