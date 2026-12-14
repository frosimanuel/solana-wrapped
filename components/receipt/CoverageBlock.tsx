import { Fragment } from "react";
import { num } from "@/lib/receipt/markdown";
import type { Receipt } from "@/lib/receipt/types";
import { dayInWords } from "./receipt-format";

/**
 * The header's coverage line, every number from the receipt's own `coverage` and `window`, never recomputed:
 * "Prices: CoinGecko daily close · Trades: Helius · 60 of 161 tokens priced · history ends Nov 13 (5,000-transaction cap)".
 * On a cut history `coverage.transactions` is where reading stopped, so it is the cap the limit sentence names.
 */
export function coverageLine(receipt: Receipt): string {
  const c = receipt.coverage;
  const sources = "Prices: CoinGecko daily close · Trades: Helius";
  if (c === null) return `${sources} · coverage not recorded for this report`;
  const priced = `${num(c.tokensPriced)} of ${num(c.tokensRequested)} tokens priced`;
  const cutDay = receipt.window.truncatedAt;
  const history =
    cutDay === null
      ? `history complete to ${dayInWords(receipt.window.to)}`
      : `history ends ${dayInWords(cutDay)} (${num(c.transactions)}-transaction cap)`;
  return `${sources} · ${priced} · ${history}`;
}

/** The coverage line under the header, split at its dots so it wraps between facts, not inside one. */
export function CoverageBlock({ receipt }: { readonly receipt: Receipt }): React.JSX.Element {
  const facts = coverageLine(receipt).split(" · ");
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
export function CoverageLimits({ receipt }: { readonly receipt: Receipt }): React.JSX.Element {
  return (
    <section aria-labelledby="receipt-limits" data-slot="receipt-limits" className="receipt-section">
      <h2 id="receipt-limits" className="receipt-h2">
        What this receipt does not cover
      </h2>
      {receipt.limits.length === 0 ? (
        <p className="receipt-prose">No gaps were recorded for this report.</p>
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
