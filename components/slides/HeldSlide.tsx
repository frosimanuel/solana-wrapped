"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { landStyle } from "@/components/slides/n2-land";
import { useBeat } from "@/components/stage/use-beat";
import type { HeldSlide as View } from "@/lib/slides/view-model";

const ROW_STEP_MS = 120;

/**
 * HELD, coral field: what the wallet still holds. Setup: the short line. Reveal: the total as the hero, then the top
 * holdings rise one after another. The basis line comes from the view ("Top five we could see" when the snapshot was
 * truncated) with the full token count beside it. Settled shows everything at once.
 */
/** This screen's generated clip (motion-objects.md), or null until it ships. */
const HELD_CLIP = clipFor("held");

export function HeldSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = settled || phase === "reveal" || phase === "settled";
  return (
    <div className="relative flex min-h-full flex-1 flex-col justify-center-safe gap-5 pb-14">
      <p className="type-sentence">{view.setup}</p>
      {view.hero === null ? (
        <p className="type-display-word">{d.total}</p>
      ) : (
        <WrappedHero hero={view.hero} />
      )}
      {/* The coin sealed in a jar (motion-objects.md screen 8). */}
      <ClipBand asset={HELD_CLIP} active={active} testId="held-clip" className="min-h-0 -mt-5" />
      <p className="type-tag" style={landStyle(revealed, settled, 0)}>
        {d.basis} · {d.count} {d.count === 1 ? "token" : "tokens"} in the wallet
      </p>
      <ol className="m-0 flex list-none flex-col p-0">
        {d.rows.map((row, i) => (
          <li
            key={row.token.mint ?? `${i}-${row.token.symbol}`}
            data-held-row=""
            className="type-row flex items-baseline gap-4 py-3"
            style={landStyle(revealed, settled, (i + 1) * ROW_STEP_MS)}
          >
            <span className="type-row-num w-8 shrink-0">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate">{row.token.symbol}</span>
            <span className="shrink-0 text-right tabular-nums">{row.value}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
