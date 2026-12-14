import { DEFAULT_LOCALE, receiptStrings, type Locale } from "@/lib/receipt/i18n";
import { RECEIPT_VERSION, type Receipt } from "@/lib/receipt/types";
import { shortAddress, windowInWords } from "./receipt-format";

/** "RECEIPT · v1 · 5FZf…ftiJ · Jan 1 – Nov 13, 2026 · generated 2026-12-04": the receipt's own fields, nothing else. */
export function stampText(receipt: Receipt, locale: Locale = DEFAULT_LOCALE): string {
  const p = receiptStrings(locale).page;
  const generated = receipt.generatedAt.slice(0, 10);
  return `${p.stampReceipt} · v${RECEIPT_VERSION} · ${shortAddress(receipt.address)} · ${windowInWords(receipt.window, locale)} · ${p.stampGenerated} ${generated}`;
}

/**
 * The one artifact that makes the page read as evidence: a hairline, then a single monospace line in the deck's tag type
 * (`type-tag`, the same Space Mono caps the slides use for their eyebrows). The full address is in its title for a hover.
 */
export function Stamp({ receipt, locale = DEFAULT_LOCALE }: { readonly receipt: Receipt; readonly locale?: Locale }): React.JSX.Element {
  return (
    <div data-slot="receipt-stamp" className="receipt-stamp">
      <span data-m="rule" className="receipt-stamp-rule" aria-hidden="true" />
      <p className="type-tag receipt-stamp-line" title={receipt.address}>
        {stampText(receipt, locale)}
      </p>
    </div>
  );
}
