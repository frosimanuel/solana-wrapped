"use client";

import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { landStyle, useStepCount } from "@/components/slides/n2-land";
import { useBeat } from "@/components/stage/use-beat";
import { PHASE_START_MS } from "@/lib/motion/phases";
import type { Top5Row, Top5Slide as View } from "@/lib/slides/view-model";
import { TokenLabel } from "@/components/kit/TokenLabel";

/**
 * Rows 5 to 2 step in across the beat, so number one still lands last, at the reveal. R1-03 compressed the beat from
 * 900 ms to 200 ms (phases.ts), so the step is a quarter of it (50 ms; was 250 ms over a 900 ms beat).
 */
const MAX_STEPPED_ROWS = 4;
const STEP_MS = (PHASE_START_MS.reveal - PHASE_START_MS.beat) / MAX_STEPPED_ROWS;

function figures(row: Top5Row): string {
  const trades = `${row.swaps} ${row.swaps === 1 ? "trade" : "trades"}`;
  return row.volume === null ? trades : `${trades} · ${row.volume}`;
}

/**
 * TOP5, coral field. Setup: the short line. Beat: the ranks step up from last place (5, or 3), 250 ms apart, the list reading 1 to 5 top down, on a clock
 * that stops while the screen is held. Reveal: number one lands as the hero. Settled (tap, seen, reduced motion): every
 * row is there at once. Rows are exactly the view's (three to five); the stage Chrome carries the CoinGecko attribution.
 */
/** This screen's generated clip (motion-objects.md), or null until it ships. */
const TOP5_CLIP = clipFor("top5");

export function Top5Slide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, paused, active } = useBeat();
  const d = view.data;
  const rows = d?.rows ?? [];
  const first = rows.find((r) => r.rank === 1);
  const rest = rows.filter((r) => r.rank !== 1).sort((a, b) => a.rank - b.rank);
  const armed = !settled && phase !== "setup";
  const steps = useStepCount(armed, paused, rest.length, STEP_MS);
  if (d === null || first === undefined) return null;

  const heroShown = settled || phase === "reveal" || phase === "settled";
  const isOneToken = d.oneTokenLine !== null;
  const chipFigures = isOneToken ? first.volume : figures(first);
  return (
    <div className="relative flex min-h-full flex-1 flex-col justify-center-safe gap-5 pb-14 [@media(max-height:820px)]:gap-3">
      <div className="flex flex-col gap-1">
        <p className="type-sentence">{view.setup}</p>
        <p className="type-tag">{d.basis}</p>
      </div>
      <div data-rank="1" data-hero="" className="flex flex-col gap-3" style={landStyle(heroShown, settled, 0)}>
        <p className="type-tag">No. 1</p>
        {view.hero === null ? (
          <p className="type-display-word" style={{ overflowWrap: "anywhere" }}>
            <TokenLabel text={first.token.symbol} />
          </p>
        ) : (
          <WrappedHero hero={view.hero} showTag={false} />
        )}
        <div className="flex flex-wrap items-center gap-3">
          {/* The hero already names the token (R3-05), so no chip repeats it. One token (R2-08): the line below says the count, so this carries only the dollars. */}
          {chipFigures === null ? null : <span className="type-tag">{chipFigures}</span>}
        </div>
      </div>
      {/* Five plinths rise, the coin crowns the tallest (motion-objects.md screen 7). */}
      <ClipBand asset={TOP5_CLIP} active={active} testId="top5-clip" className="min-h-0 -mt-5 [@media(max-height:820px)]:-mt-3" />
      {isOneToken ? (
        <p data-testid="top5-one-token" className="type-sentence" style={landStyle(heroShown, settled, 0)}>
          {d.oneTokenLine}
        </p>
      ) : null}
      <ol className="m-0 flex list-none flex-col p-0">
        {rest.map((row, i) => (
          <li
            key={row.token.mint ?? `${row.rank}-${row.token.symbol}`}
            data-rank={row.rank}
            className="type-row flex items-baseline gap-4 py-3 [@media(max-height:820px)]:py-1.5"
            style={landStyle(settled || steps > rest.length - 1 - i, settled, 0)}
          >
            <span className="type-row-num w-8 shrink-0">{row.rank}</span>
            {/* R4-12: a long name wraps instead of being cut ("COMMUNI…"); the label is capped at TOP5_ROW_MAX_CHARS upstream. */}
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <TokenLabel text={row.token.symbol} />
            </span>
            <span className="type-tag shrink-0 text-right">{figures(row)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
