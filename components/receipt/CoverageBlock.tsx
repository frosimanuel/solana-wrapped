import { Fragment } from "react";
import { DEFAULT_LOCALE, receiptStrings, type Locale } from "@/lib/receipt/i18n";
import { num } from "@/lib/receipt/markdown";
import type { Receipt } from "@/lib/receipt/types";
import { dayInWords } from "./receipt-format";

/**
 * The header's coverage line, every number from the receipt's own `coverage` and `window`, never recomputed:
 * "Prices: CoinGecko daily close · Trades: Helius · 60 of 161 tokens priced · history ends Nov 13 (5,000-transaction cap)".
 * On a cut history `coverage.transactions` is where reading stopped, so it is the cap the limit sentence names.
 */
export function coverageLine(receipt: Receipt, locale: Locale = DEFAULT_LOCALE): string {
  const p = receiptStrings(locale).page;
  const c = receipt.coverage;
  if (c === null) return `${p.coverageSources} · ${p.coverageNotRecorded}`;
  const priced = p.coveragePriced(num(c.tokensPriced, locale), num(c.tokensRequested, locale));
  const cutDay = receipt.window.truncatedAt;
  const history =
    cutDay === null
      ? p.coverageComplete(dayInWords(receipt.window.to, locale))
      : p.coverageCut(dayInWords(cutDay, locale), num(c.transactions, locale));
  return `${p.coverageSources} · ${priced} · ${history}`;
}

/** The coverage line under the header, split at its dots so it wraps between facts, not inside one. */
export function CoverageBlock({ receipt, locale = DEFAULT_LOCALE }: { readonly receipt: Receipt; readonly locale?: Locale }): React.JSX.Element {
  const facts = coverageLine(receipt, locale).split(" · ");
  return (
    <p data-slot="receipt-coverage" className="receipt-coverage">
      {facts.map((fact, i) => (
        <Fragment key={fact}>
          {i === 0 ? null : <span className="receipt-dot">{" · "}</span>}
          <span className="receipt-coverage-fact">{fact}</span>
        </Fragment>
      ))}
    </p>
  );
}

/** "What this receipt does not cover": the receipt's `limits`, each with the coverage field that sets it. */
export function CoverageLimits({ receipt, locale = DEFAULT_LOCALE }: { readonly receipt: Receipt; readonly locale?: Locale }): React.JSX.Element {
  const p = receiptStrings(locale).page;
  return (
    <section aria-labelledby="receipt-limits" data-slot="receipt-limits" className="receipt-section">
      <h2 id="receipt-limits" className="receipt-h2">
        {p.limitsHeading}
      </h2>
      {receipt.limits.length === 0 ? (
        <p className="receipt-prose">{p.limitsNone}</p>
      ) : (
        <ul className="receipt-limits">
          {receipt.limits.map((l) => (
            <li key={l.code}>
              {l.text} <code className="receipt-path">{l.code}</code>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
