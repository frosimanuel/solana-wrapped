"use client";

import { Halves } from "@/components/slides/Halves";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { RingStack } from "@/components/kit";
import { RegretChart } from "@/components/kit/RegretChart";
import { useBeat } from "@/components/stage/use-beat";
import { formatDate } from "@/lib/content/format";
import { REPORT_YEAR } from "@/lib/report/constants";
import { SOL_PROVENANCE_LINE } from "@/lib/slides/copy";
import type { RegretChartView } from "@/lib/slides/regret-chart";
import type { Hero, SolCard, WhatIfItem, WhatIfSlide as View } from "@/lib/slides/view-model";

const RISE_MS = 320;
const SENTENCE_DELAY_MS = 250;
const ROW_FIRST_DELAY_MS = 500;
const ROW_STEP_MS = 250;
const RING_SIZE = 210;
const CHART_DELAY_MS = SENTENCE_DELAY_MS + 150;

/**
 * The chart is drawn only beside the sale it was checked against: same token, same kind, same sale day, and the same
 * end day the slide already names. Anything else and the slide renders as it did before.
 */
function chartFits(chart: RegretChartView, item: WhatIfItem): boolean {
  const isSameSale = item.token.mint === chart.mint && item.soldOn === formatDate(chart.saleDate, REPORT_YEAR);
  if (!isSameSale) return false;
  if (item.kind === "missed") return chart.direction === "up" && chart.peakDate !== null && item.peakOn === formatDate(chart.peakDate, REPORT_YEAR);
  if (chart.direction === "down") return item.drop !== null;
  return chart.direction === "stopped" && item.diedOn !== null;
}

/** The end label's lead, from the view's own strings: the rise ("12x"), the fall, or the stop. */
function endLabelOf(item: WhatIfItem): string {
  if (item.kind === "missed") return item.rise ?? "";
  if (item.drop !== null) return `Fell ${item.drop}`;
  return "Stopped trading";
}

/** The long-tail line: a token with no CoinGecko coin page still has its pool's daily closes. */
export function regretSourceLine(chart: RegretChartView): string {
  if (chart.coinId === null) return `${chart.symbol} has no CoinGecko coin page. This is its pool, day by day, from the CoinGecko onchain API.`;
  return "Daily closes from the CoinGecko onchain API.";
}

interface RiseProps {
  readonly shown: boolean;
  readonly settled: boolean;
  readonly delayMs?: number;
  readonly className?: string;
  readonly children: React.ReactNode;
  readonly as?: "p" | "div" | "h3";
}

/** A line that rises 12 px and fades in (transform and opacity only). Settled screens show it at once. */
function Rise({ shown, settled, delayMs = 0, className, children, as = "p" }: RiseProps): React.JSX.Element {
  const style: React.CSSProperties = {
    opacity: shown ? 1 : 0,
    transform: shown ? "translateY(0)" : "translateY(12px)",
    transition: settled ? "none" : `opacity ${RISE_MS}ms var(--arrival-ease) ${delayMs}ms, transform ${RISE_MS}ms var(--arrival-ease) ${delayMs}ms`,
  };
  if (as === "div") {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  if (as === "h3") {
    return (
      <h3 className={className} style={style}>
        {children}
      </h3>
    );
  }
  return (
    <p className={className} style={style}>
      {children}
    </p>
  );
}

/** The sale in one tag line: token and sale date. The dollars are the hero, so they are not said again here (R3-05). */
function saleLine(item: WhatIfItem): React.ReactNode {
  return `Sold ${item.token.symbol} ${item.soldOn}`;
}

/** With no sale to look at again the SOL difference is the hero. It is the view model's own string, never parsed. */
function solHero(sol: SolCard): Hero {
  return { text: sol.differenceSigned, chars: sol.differenceSigned.length, countTo: null, format: { kind: "fixed" }, tag: sol.differenceCaption };
}

interface SolRowsProps {
  readonly sol: SolCard;
  readonly shown: boolean;
  readonly settled: boolean;
  readonly withDifference: boolean;
}

/** Ruled rows: label in Space Mono, value in the row type. The difference row only when the hero does not carry it. */
function SolRows({ sol, shown, settled, withDifference }: SolRowsProps): React.JSX.Element {
  const rows = [
    { label: sol.yoursLabel, value: sol.yours },
    { label: sol.holdLabel, value: sol.ifSol },
  ];
  if (withDifference) rows.push({ label: "Difference", value: sol.differenceSigned });
  return (
    <section className="flex flex-col gap-2">
      {/* A real heading, set apart from the row labels: without it the rows read as headless (R4b). */}
      <Rise as="h3" shown={shown} settled={settled} delayMs={ROW_FIRST_DELAY_MS - ROW_STEP_MS} className="type-tag font-bold border-b pb-1.5">
        {sol.sectionLabel}
      </Rise>
      <dl className="flex flex-col">
        {rows.map((row, i) => (
          <Rise
            key={row.label}
            as="div"
            shown={shown}
            settled={settled}
            delayMs={ROW_FIRST_DELAY_MS + ROW_STEP_MS * i}
            className="flex items-baseline justify-between gap-4 py-1.5"
          >
            <dt className="type-tag">{row.label}</dt>
            <dd className="type-row-num text-right tabular-nums">{row.value}</dd>
          </Rise>
        ))}
      </dl>
      {/* R2-02: what "Your result" counts, so a big result next to a small toughest trade does not read as a contradiction. */}
      {sol.resultNote === null ? null : (
        <Rise shown={shown} settled={settled} delayMs={ROW_FIRST_DELAY_MS + ROW_STEP_MS * rows.length} className="type-footer">
          {sol.resultNote}
        </Rise>
      )}
    </section>
  );
}

/**
 * Screen 5, What if (direction section 8). Mint field, violet accent. Setup line, then a violet ring stack in the beat
 * and two halves over the hero slot; the halves open at the reveal and the multiple (or the fall) lands, then the
 * sentence, then the SOL rows when the SOL comparison is complete, then the method line. Every figure comes from the view model. The
 * container is transparent so the backdrop shows through; chrome and attribution belong to the shell.
 */
export interface WhatIfSlideProps {
  readonly view: View;
  /** The lead sale's daily closes, already checked against the stored counterfactual (lib/slides/regret-chart.ts). */
  readonly regretChart?: RegretChartView | null;
}

export function WhatIfSlide({ view, regretChart = null }: WhatIfSlideProps): React.JSX.Element | null {
  const { phase, settled, active } = useBeat();
  const d = view.data;
  if (d === null) return null;
  const revealed = phase === "reveal" || phase === "settled" || settled;
  const beatOn = phase === "beat" || revealed;
  const first = d.items[0];
  const hasItems = first !== undefined;
  const solOnly = !hasItems && d.sol !== null;
  let hero: Hero | null = view.hero;
  if (solOnly && d.sol) hero = solHero(d.sol);
  // The method line stays on screen whenever a sale or the SOL comparison is shown: which price, which day, and what the
  // amount means (R1-06: the missed sale without SOL had no line at all, while the SOL variant had one).
  const keepsSourceLine = hasItems || (view.source ?? "").includes(SOL_PROVENANCE_LINE);
  const sentence = d.hero;
  const ringsStatic = !revealed || settled;
  const chart = first !== undefined && regretChart !== null && chartFits(regretChart, first) ? regretChart : null;
  // R4-14: on desktop the frame is taller than the content, so the block sits in the middle (as quiz and DOA do)
  // instead of leaving the lower half empty. Phones keep the top-aligned layout.
  return (
    <div data-slot="what-if-frame" className="flex flex-col lg:min-h-full lg:flex-1 lg:justify-center-safe">
      <div data-testid="what-if" className="relative -mx-6 flex flex-col gap-4 overflow-x-clip px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 -right-24"
          style={{
            opacity: beatOn ? 1 : 0,
            transform: beatOn ? "scale(1)" : "scale(0.85)",
            transition: settled ? "none" : "opacity 400ms var(--arrival-ease), transform 400ms var(--arrival-ease)",
          }}
        >
          <RingStack size={RING_SIZE} count={4} seed={5} settled={ringsStatic} />
        </div>
        <Rise shown={active || settled} settled={settled} className="type-sentence relative">
          {view.setup}
        </Rise>
        {hero ? (
          <Halves>
            <WrappedHero hero={hero} />
          </Halves>
        ) : null}
        {/* R4-03: with only the SOL comparison the hero already says the gap, so the sentence restating it is dropped. */}
        {solOnly ? null : (
          <Rise shown={revealed} settled={settled} delayMs={SENTENCE_DELAY_MS} className="type-sentence relative font-semibold">
            {sentence}
          </Rise>
        )}
        {/* With the chart, its "You sold · Nov 10" label says the sale; the tag line would repeat it. */}
        {first && chart === null ? (
          <Rise shown={revealed} settled={settled} delayMs={SENTENCE_DELAY_MS} className="type-tag relative">
            {saleLine(first)}
          </Rise>
        ) : null}
        {first && chart ? (
          <div data-testid="regret-chart-block" className="relative flex flex-col gap-1.5">
            <RegretChart chart={chart} ariaLabel={sentence} endLabel={endLabelOf(first)} shown={revealed} settled={settled} />
            <Rise shown={revealed} settled={settled} delayMs={CHART_DELAY_MS} className="text-label leading-snug opacity-80">
              {regretSourceLine(chart)}
            </Rise>
          </div>
        ) : null}
        {d.sol && !hasItems ? <SolRows sol={d.sol} shown={revealed} settled={settled} withDifference={!solOnly} /> : null}
        {keepsSourceLine ? (
          <Rise shown={revealed} settled={settled} delayMs={ROW_FIRST_DELAY_MS + 3 * ROW_STEP_MS} className="type-footer relative">
            {view.source}
          </Rise>
        ) : null}
      </div>
    </div>
  );
}
