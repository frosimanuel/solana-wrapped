"use client";

import { Halves } from "@/components/slides/Halves";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { RingStack } from "@/components/kit";
import { useBeat } from "@/components/stage/use-beat";
import { SOL_PROVENANCE_LINE, WHAT_IF_CAPTION } from "@/lib/slides/copy";
import type { Hero, SolCard, WhatIfItem, WhatIfSlide as View } from "@/lib/slides/view-model";

const RISE_MS = 320;
const SENTENCE_DELAY_MS = 250;
const ROW_FIRST_DELAY_MS = 500;
const ROW_STEP_MS = 250;
const RING_SIZE = 210;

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
    transition: settled ? "none" : `opacity ${RISE_MS}ms ease-out ${delayMs}ms, transform ${RISE_MS}ms ease-out ${delayMs}ms`,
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

/**
 * The sale in one tag line: token, sale date and the amount, each straight from the view model. A caption and its amount
 * ("Left behind $9,672") never split across lines: at 375 the amount used to wrap onto a line of its own.
 */
function saleLine(item: WhatIfItem): React.ReactNode {
  const parts = [`Sold ${item.token.symbol} ${item.soldOn}`];
  if (item.kind === "missed" && item.leftOnTable) parts.push(`${WHAT_IF_CAPTION.missed} ${item.leftOnTable}`);
  if (item.kind === "dodged" && item.saved) parts.push(`${WHAT_IF_CAPTION.dodged} ${item.saved}`);
  const [sale, ...amounts] = parts;
  return (
    <>
      {sale}
      {amounts.map((amount) => (
        <span key={amount}>
          {" · "}
          <span className="whitespace-nowrap">{amount}</span>
        </span>
      ))}
    </>
  );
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
export function WhatIfSlide({ view }: { readonly view: View }): React.JSX.Element | null {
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
  const sentence = solOnly && d.sol ? d.sol.hero : d.hero;
  const ringsStatic = !revealed || settled;
  return (
    <div data-testid="what-if" className="relative -mx-6 flex flex-col gap-4 overflow-x-clip px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 -right-24"
        style={{
          opacity: beatOn ? 1 : 0,
          transform: beatOn ? "scale(1)" : "scale(0.85)",
          transition: settled ? "none" : "opacity 400ms ease-out, transform 400ms ease-out",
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
      <Rise shown={revealed} settled={settled} delayMs={SENTENCE_DELAY_MS} className="type-sentence relative font-semibold">
        {sentence}
      </Rise>
      {first ? (
        <Rise shown={revealed} settled={settled} delayMs={SENTENCE_DELAY_MS} className="type-tag relative">
          {saleLine(first)}
        </Rise>
      ) : null}
      {d.sol ? <SolRows sol={d.sol} shown={revealed} settled={settled} withDifference={!solOnly} /> : null}
      {keepsSourceLine ? (
        <Rise shown={revealed} settled={settled} delayMs={ROW_FIRST_DELAY_MS + 3 * ROW_STEP_MS} className="type-footer relative">
          {view.source}
        </Rise>
      ) : null}
    </div>
  );
}
