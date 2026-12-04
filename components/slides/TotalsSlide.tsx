"use client";

import "./totals-receipt.css";
import { ReceiptShell, RingStack, type ReceiptRow } from "@/components/kit";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import type { TotalsSlide as View } from "@/lib/slides/view-model";

interface TotalsSlideProps {
  readonly view: View;
  /** Set when only the most traded tokens were priced. The caveat lives in the Method drawer (the Deck adds it), not on the slide. */
  readonly pricedTopTokens?: number | null;
  /** Set when the history cap cut the report short. */
  readonly truncatedAt?: string | null;
}

type Data = NonNullable<View["data"]>;

const RING_SEED = 2;
const RECEIPT_TITLE = "Your year, itemized";
const RECEIPT_STYLE = { "--kit-paper": "var(--receipt-paper)" } as React.CSSProperties;

/** Missing rows are dropped, never zeroed: no failed count, no row. The top token is the total line; without one the trades count is. */
function receiptOf(d: Data): { readonly rows: readonly ReceiptRow[]; readonly total: ReceiptRow } {
  const tradesRow: ReceiptRow = { label: "Trades", value: d.tradeCount };
  const rows: ReceiptRow[] = [];
  if (d.topToken !== null) rows.push(tradesRow);
  rows.push({ label: "Tokens", value: d.tokens });
  rows.push({ label: "Active days", value: d.activeDays });
  rows.push({ label: "Volume", value: d.volume });
  rows.push({ label: "Fees", value: d.feesText });
  if (d.failedText !== null) rows.push({ label: "Failed", value: d.failedText });
  const total: ReceiptRow = d.topToken === null ? tradesRow : { label: "Top token", value: d.topToken.symbol };
  return { rows, total };
}

export function TotalsSlide({ view, truncatedAt = null }: TotalsSlideProps): React.JSX.Element {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  const inBeat = settled || phase !== "setup";
  const revealed = phase === "reveal" || phase === "settled";
  let print: "wait" | "run" | "done" = "wait";
  if (settled) {
    print = "done";
  } else if (revealed) {
    print = "run";
  }
  const receipt = d === null ? null : receiptOf(d);
  return (
    <div className="flex flex-col gap-6">
      <p className="type-sentence totals-setup kit-anim relative">{view.setup}</p>
      {d === null || view.hero === null ? (
        <p className="type-sentence relative">{view.emptyText ?? ""}</p>
      ) : (
        <WrappedHero hero={view.hero} className="relative" />
      )}
      {receipt === null ? null : (
        <div className="relative">
          <div aria-hidden="true" className="totals-ring-layer">
            <div className="totals-ring" data-in={inBeat ? "true" : "false"} data-instant={settled ? "true" : "false"}>
              <RingStack count={4} size="100%" seed={RING_SEED} settled={settled || !(active && revealed)} />
            </div>
          </div>
          <div className="totals-receipt relative" data-print={print} style={{ "--rows": receipt.rows.length } as React.CSSProperties}>
            <ReceiptShell rows={receipt.rows} total={receipt.total} title={RECEIPT_TITLE} width="min(100%, 16.5rem)" style={RECEIPT_STYLE} />
          </div>
        </div>
      )}
      {truncatedAt === null ? null : <p className="type-body relative">{`Covers January 1 to ${truncatedAt} only.`}</p>}
    </div>
  );
}
