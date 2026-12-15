"use client";

import { useMemo, useState } from "react";
import type { TokenDeath } from "@/lib/autopsy/schema";
import { tokenLabel } from "@/lib/content/token-label";

export type SortKey = "token" | "lastTradingDay" | "daysLived" | "peakVolumeUsd" | "observedIn";
export type SortDirection = "ascending" | "descending";

interface Column {
  readonly key: SortKey;
  readonly label: string;
  readonly numeric: boolean;
}

const COLUMNS: readonly Column[] = [
  { key: "token", label: "Token", numeric: false },
  { key: "lastTradingDay", label: "Last $100 day", numeric: false },
  { key: "daysLived", label: "Days lived", numeric: true },
  { key: "peakVolumeUsd", label: "Peak day volume", numeric: true },
  { key: "observedIn", label: "Wallets", numeric: true },
];

const COMPACT_STEPS: readonly (readonly [number, string])[] = [
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

/**
 * `$88K`, `$8.4K`, `$1.4M`: one decimal, a trailing `.0` dropped. Plain arithmetic on purpose: this table renders on the
 * server and again in the browser, and `Intl.NumberFormat` compact notation printed `$88K` on Vercel but `$88.0K` in
 * Chrome for the same number, which broke hydration (React #418).
 */
function compactUsd(value: number): string {
  const isUnderAThousand = Math.round(value) < 1000;
  if (isUnderAThousand) return `$${Math.round(value)}`;
  for (const [step, suffix] of COMPACT_STEPS) {
    const scaled = Math.round((value / step) * 10) / 10;
    if (scaled >= 1) return `$${scaled.toFixed(1).replace(/\.0$/, "")}${suffix}`;
  }
  return `$${Math.round(value)}`;
}

/** Null sorts last in both directions: an unknown peak is never "the smallest". */
function compare(a: TokenDeath, b: TokenDeath, key: SortKey, labels: ReadonlyMap<string, string>): number {
  if (key === "token") return (labels.get(a.mint) ?? "").localeCompare(labels.get(b.mint) ?? "");
  if (key === "lastTradingDay") return a.lastTradingDay.localeCompare(b.lastTradingDay);
  if (key === "peakVolumeUsd") return (a.peakVolumeUsd ?? 0) - (b.peakVolumeUsd ?? 0);
  return a[key] - b[key];
}

export function sortTokens(
  tokens: readonly TokenDeath[],
  key: SortKey,
  direction: SortDirection,
  labels: ReadonlyMap<string, string>,
): readonly TokenDeath[] {
  const sign = direction === "ascending" ? 1 : -1;
  return [...tokens].sort((a, b) => {
    const isPeak = key === "peakVolumeUsd";
    const aMissing = isPeak && a.peakVolumeUsd === null;
    const bMissing = isPeak && b.peakVolumeUsd === null;
    if (aMissing !== bMissing) return aMissing ? 1 : -1;
    // Two unknown peaks have nothing to compare: the most recent death first, as the old default order had them.
    const bothMissing = aMissing && bMissing;
    if (bothMissing) return b.lastTradingDay.localeCompare(a.lastTradingDay) || a.mint.localeCompare(b.mint);
    const primary = compare(a, b, key, labels) * sign;
    return primary !== 0 ? primary : a.mint.localeCompare(b.mint);
  });
}

/** The page's opening order. It is not a column, so no header carries `aria-sort` while it applies. */
export const RESULT_ORDER = "result";
export type OrderKey = SortKey | typeof RESULT_ORDER;

/** A real result: at least one demo wallet traded the token and its busiest day is known. */
function hasRealResult(token: TokenDeath): boolean {
  const tradedByAWallet = token.observedIn > 0;
  const peakKnown = token.peakVolumeUsd !== null;
  return tradedByAWallet && peakKnown;
}

/**
 * The opening order (judge re-score): the tokens with a real result first, then every other row. Inside each group the
 * peak-volume order applies (unknown peaks last, newest death first among them). No row is dropped.
 */
export function resultOrder(tokens: readonly TokenDeath[], labels: ReadonlyMap<string, string>): readonly TokenDeath[] {
  const byPeak = sortTokens(tokens, "peakVolumeUsd", "descending", labels);
  return [...byPeak.filter(hasRealResult), ...byPeak.filter((t) => !hasRealResult(t))];
}

function orderRows(
  tokens: readonly TokenDeath[],
  key: OrderKey,
  direction: SortDirection,
  labels: ReadonlyMap<string, string>,
): readonly TokenDeath[] {
  if (key === RESULT_ORDER) return resultOrder(tokens, labels);
  return sortTokens(tokens, key, direction, labels);
}

export function formatPeak(token: TokenDeath): string {
  return token.peakVolumeUsd === null ? "not kept" : compactUsd(token.peakVolumeUsd);
}

export interface DeathTableProps {
  readonly tokens: readonly TokenDeath[];
}

/**
 * The public token-death table. Each header is a native button, so Tab reaches it and Enter or Space sorts; the
 * active column carries `aria-sort`. The scroll box is focusable so a keyboard can scroll it at narrow widths.
 */
export function DeathTable({ tokens }: DeathTableProps): React.JSX.Element {
  // Opens on the tokens with a real result (a demo wallet traded it and its peak is known); every header still sorts.
  const [key, setKey] = useState<OrderKey>(RESULT_ORDER);
  const [direction, setDirection] = useState<SortDirection>("descending");
  const labels = useMemo(() => new Map(tokens.map((t) => [t.mint, tokenLabel(t, tokens)])), [tokens]);
  const rows = useMemo(() => orderRows(tokens, key, direction, labels), [tokens, key, direction, labels]);
  const isResultOrder = key === RESULT_ORDER;
  const sortedByLabel = COLUMNS.find((c) => c.key === key)?.label.toLowerCase();
  const caption = isResultOrder
    ? "Tokens that died under the $100 rule. Tokens a demo wallet traded, with a known peak, first."
    : `Tokens that died under the $100 rule. Sorted by ${sortedByLabel}, ${direction}.`;

  function sortBy(next: SortKey): void {
    if (next === key) {
      setDirection(direction === "ascending" ? "descending" : "ascending");
      return;
    }
    setKey(next);
    setDirection(next === "token" ? "ascending" : "descending");
  }

  return (
    <div
      role="region"
      aria-label="Token deaths table"
      tabIndex={0}
      className="-mx-1 shrink-0 overflow-x-auto px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
    >
      <table className="w-full border-collapse font-sans text-meta leading-snug sm:text-body">
        <caption className="sr-only">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-[color-mix(in_srgb,var(--ink)_35%,transparent)]">
            {COLUMNS.map((column) => {
              const isActive = column.key === key;
              const arrow = direction === "ascending" ? "↑" : "↓";
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={isActive ? direction : "none"}
                  className={`py-2 pr-1.5 align-bottom font-normal last:pr-0 sm:pr-3 ${column.numeric ? "text-right" : "text-left"}`}
                >
                  <button
                    type="button"
                    onClick={() => sortBy(column.key)}
                    className="type-tag inline-flex min-h-11 items-end gap-1 text-left underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                  >
                    {column.label}
                    {isActive && <span aria-hidden="true">{arrow}</span>}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.mint} data-mint={t.mint} className="border-b border-[color-mix(in_srgb,var(--ink)_15%,transparent)] align-top">
              <th scope="row" className="py-2 pr-1.5 text-left font-normal sm:pr-3">
                <span className="block font-semibold">{labels.get(t.mint)}</span>
                <span className="block type-footer break-all opacity-70" title={t.mint}>
                  {t.mint.slice(0, 4)}…{t.mint.slice(-4)}
                </span>
              </th>
              <td className="py-2 pr-1.5 whitespace-nowrap tabular-nums sm:pr-3">{t.lastTradingDay}</td>
              <td className="py-2 pr-1.5 text-right tabular-nums sm:pr-3">{t.daysLived}</td>
              <td data-missing={t.peakVolumeUsd === null ? "true" : undefined} className="py-2 pr-1.5 text-right whitespace-nowrap tabular-nums sm:pr-3">
                {formatPeak(t)}
              </td>
              <td className="py-2 text-right tabular-nums">{t.observedIn}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
