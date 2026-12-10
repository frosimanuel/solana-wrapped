"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import "./totals-receipt.css";
import { ArtLayer } from "@/components/art";
import { ART_EDGE_STYLE } from "@/components/slides/art-edge";
import { ReceiptShell, RingStack, type ReceiptRow } from "@/components/kit";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import type { TotalsSlide as View } from "@/lib/slides/view-model";
import { RECEIPT_FAILED_LABEL } from "@/lib/slides/copy";

interface TotalsSlideProps {
  readonly view: View;
  /** Set when only the most traded tokens were priced. The caveat lives in the Method drawer (the Deck adds it), not on the slide. */
  readonly pricedTopTokens?: number | null;
  /** Set when the history cap cut the report short. */
  readonly truncatedAt?: string | null;
  /** The same cut with its reason (view-model `banners.truncatedLine`); preferred over `truncatedAt` when set. */
  readonly truncatedLine?: string | null;
}


type Data = NonNullable<View["data"]>;

const RING_SEED = 2;
const RECEIPT_TITLE = "Your year, itemized";
/** A report cut at the transaction cap covers a stretch, not the year (R4b). */
const RECEIPT_TITLE_CUT = "Your stretch, itemized";
const RECEIPT_STYLE = { "--kit-paper": "var(--receipt-paper)" } as React.CSSProperties;

/** Missing rows are dropped, never zeroed: no failed count, no row. The top token is the total line; without one the trades count is. */
function receiptOf(d: Data, heroText: string | null): { readonly rows: readonly ReceiptRow[]; readonly total: ReceiptRow } {
  // A year with no swaps lists what we did read, and totals "Swaps 0" (view-model `noSwapReceipt`).
  if (d.noSwapReceipt !== undefined) return { rows: d.noSwapReceipt.rows, total: d.noSwapReceipt.total };
  const tradesRow: ReceiptRow = { label: "Trades", value: d.tradeCount };
  const rows: ReceiptRow[] = [];
  if (d.topToken !== null) rows.push(tradesRow);
  if (d.tokens !== null) rows.push({ label: "Tokens", value: d.tokens });
  rows.push({ label: "Days traded", value: d.activeDays });
  // R4-06: when the volume is the hero, the row would say the same figure again.
  const isVolumeHero = d.volume !== null && d.volume === heroText;
  if (d.volume !== null && !isVolumeHero) rows.push({ label: "Volume", value: d.volume });
  rows.push({ label: "Fees", value: d.feesText });
  if (d.failedText !== null) rows.push({ label: RECEIPT_FAILED_LABEL, value: d.failedText });
  const total: ReceiptRow = d.topToken === null ? tradesRow : { label: d.topTokenLabel, value: d.topToken.symbol };
  return { rows, total };
}

/** The totals screen's generated clip, or null until it ships. */
const TOTALS_CLIP = clipFor("totals");

export function TotalsSlide({ view, truncatedAt = null, truncatedLine = null }: TotalsSlideProps): React.JSX.Element {
  const fallbackCut = truncatedAt === null ? null : `Covers January 1 to ${truncatedAt} only.`;
  const cutLine = truncatedLine ?? fallbackCut;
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
  const receipt = d === null ? null : receiptOf(d, view.hero?.text ?? null);
  return (
    <div className="relative flex min-h-full flex-col gap-6 [@media(max-height:820px)]:gap-4">
      {/* The screen's generated hero (labeled placeholder until the art pick), full bleed behind the text. */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-x-6 inset-y-0 z-0 overflow-hidden" style={ART_EDGE_STYLE}>
        <ArtLayer id="totals.hero" />
      </div>
      {/* R2-11: the cut's disclosure sits right under the setup line in small meta type, so it is on screen at every size
          (at the bottom it hid under the More fade at 375x667). */}
      <div className="relative flex flex-col gap-1">
        <p className="type-sentence totals-setup kit-anim">{view.setup}</p>
        {cutLine === null ? null : (
          <p data-testid="totals-cut" className="text-meta text-text-2">
            {cutLine}
          </p>
        )}
      </div>
      {d === null || view.hero === null ? (
        <p className="type-sentence relative">{view.emptyText ?? ""}</p>
      ) : (
        <WrappedHero hero={view.hero} className="totals-hero relative" />
      )}
      {/* The receipt slot's clip (motion-objects.md screen 3), only where the receipt leaves 64 px or more free. */}
      {receipt === null ? null : <ClipBand asset={TOTALS_CLIP} active={active} testId="totals-clip" className="min-h-0 -mt-6 [@media(max-height:820px)]:-mt-4" />}
      {receipt === null ? null : (
        <div className="relative">
          <div aria-hidden="true" className="totals-ring-layer">
            <div className="totals-ring" data-in={inBeat ? "true" : "false"} data-instant={settled ? "true" : "false"}>
              <RingStack count={4} size="100%" seed={RING_SEED} settled={settled || !(active && revealed)} />
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute right-0 top-2 z-0 w-14 rotate-6">
            <ArtLayer id="totals.overlay-1" className="w-full" />
          </div>
          <div className="totals-receipt relative" data-print={print} style={{ "--rows": receipt.rows.length } as React.CSSProperties}>
            <ReceiptShell rows={receipt.rows} total={receipt.total} title={truncatedAt === null ? RECEIPT_TITLE : RECEIPT_TITLE_CUT} width="min(100%, 16.5rem)" style={RECEIPT_STYLE} />
          </div>
        </div>
      )}
      {/* The Perps line, only when the small print is not in the deck to say it (view-model `perpsLine`). */}
      {receipt === null || d?.perpsLine === undefined ? null : (
        <p data-testid="totals-perps" className="type-body relative">
          {d.perpsLine}
        </p>
      )}
    </div>
  );
}
