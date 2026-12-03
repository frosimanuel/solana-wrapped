import { HeroNumber } from "@/components/slides/HeroNumber";
import { Halves } from "@/components/slides/Halves";
import { SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import { BEATS, SHARED } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { WHAT_IF_CAPTION } from "@/lib/slides/copy";
import type { SolCard, WhatIfItem, WhatIfSlide as View } from "@/lib/slides/view-model";

/** The amount the slide leads with: the top item's figure, its caption and its screen-reader sentence. */
interface TopFigure {
  readonly value: string;
  readonly caption: string;
  readonly tone: "gain" | "loss";
}

function topFigure(item: WhatIfItem | undefined): TopFigure | null {
  if (!item) return null;
  if (item.kind === "missed" && item.leftOnTable) return { value: item.leftOnTable, caption: WHAT_IF_CAPTION.missed, tone: "loss" };
  if (item.kind === "dodged" && item.saved) return { value: item.saved, caption: WHAT_IF_CAPTION.dodged, tone: "gain" };
  return null;
}

/** One staged row of the SOL section. It copies `Row` (SlideFrame.tsx) and adds the `data-m` the choreography needs. */
function StagedRow({ label, value, startMs, className = "py-0.5" }: { readonly label: string; readonly value: string; readonly startMs: number; readonly className?: string }): React.JSX.Element {
  return (
    <div data-m="rise" className={`flex items-baseline justify-between gap-4 border-t border-line ${className}`} style={atStyle(startMs)}>
      <dt className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{label}</dt>
      <dd className="text-right text-body font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** The amount lives in the display figure above, so a row keeps only what is not there: token, sale date, multiple. */
function Item({ item, also, startMs }: { readonly item: WhatIfItem; readonly also?: string; readonly startMs: number }): React.JSX.Element {
  const isMissed = item.kind === "missed";
  let detail = "";
  if (isMissed && item.rise) detail = `Rose ${item.rise}`;
  if (!isMissed && item.drop) detail = `Fell ${item.drop}`;
  return (
    <li data-m="rise" className="flex flex-col border-t border-line py-1.5" style={atStyle(startMs)}>
      <div className="flex items-baseline justify-between gap-4">
        <TokenChip symbol={item.token.symbol} mint={item.token.mint} logoUrl={item.token.logoUrl} />
        {detail ? <p className="text-right text-body font-semibold">{detail}</p> : null}
      </div>
      <p className="text-meta text-text-2">{also ? `Sold ${item.soldOn}. Also sold: ${also}` : `Sold ${item.soldOn}`}</p>
    </li>
  );
}

/**
 * The SOL comparison has two shapes (docs/design/style.md: one display figure and at most one accent per screen).
 * With counterfactual items the item rows and the slide hero already carry the screen, so SOL is a compact spec
 * section: a small label, a hairline, one-line rows with the difference last, no display figure and no accent. The SOL price path is left out here: it
 * covers a longer window than the comparison and 375x812 has no room for it next to the punchline. Its source line is the slide's own
 * source line, so the compact section does not repeat it.
 * Without items it is the slide's one display figure: the amount alone, the words under it.
 */
function CompactSol({ sol }: { readonly sol: SolCard }): React.JSX.Element {
  const beats = BEATS.whatIf;
  const rowStart = (i: number): number => beats.solLabelStartMs + beats.solRowStepMs * (i + 1);
  return (
    <section className="flex flex-col gap-2">
      <h3 data-m="rise" className="text-label font-semibold tracking-[0.08em] uppercase" style={atStyle(beats.solLabelStartMs)}>
        {sol.sectionLabel}
      </h3>
      <Spec>
        <StagedRow label={sol.yoursLabel} value={sol.yours} startMs={rowStart(0)} />
        <StagedRow label={sol.holdLabel} value={sol.ifSol} startMs={rowStart(1)} />
        <StagedRow label="Difference" value={sol.differenceSigned} startMs={rowStart(2)} className="py-0.5 font-extrabold" />
      </Spec>
    </section>
  );
}

function DisplaySol({ sol }: { readonly sol: SolCard }): React.JSX.Element {
  const beats = BEATS.whatIf;
  const tone = sol.ahead ? "gain" : "loss";
  const isAccent = sol.ahead && !sol.tie;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Halves>
          <HeroNumber value={sol.differenceAmount} a11yLabel={sol.hero} tone={tone} signed={!sol.tie} accent={isAccent} count={false} />
        </Halves>
        <p data-m="rise" className="text-body font-semibold" style={atStyle(beats.sentenceStartMs)}>
          {sol.differenceCaption}
        </p>
      </div>
      <Spec>
        <StagedRow label={sol.yoursLabel} value={sol.yours} startMs={beats.firstRowStartMs} className="py-2.5" />
        <StagedRow label={sol.holdLabel} value={sol.ifSol} startMs={beats.firstRowStartMs + beats.solRowStepMs} className="py-2.5" />
      </Spec>
      <p data-m="rise" className="text-meta text-text-2" style={atStyle(beats.firstRowStartMs + 2 * beats.solRowStepMs)}>
        {sol.priceLine}
      </p>
    </div>
  );
}

/** With the compact SOL section on screen the slide shows only the top item (the figure and sentence lead, the row names it). */
const COMPACT_ITEM_LIMIT = 1;
const ALSO_LIMIT = 3;

export function WhatIfSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const beats = BEATS.whatIf;
  const hasItems = d !== null && d.items.length > 0;
  const hasCompactSol = hasItems && d.sol !== null;
  // The compact section already carries the difference, so the punchline that restates it (pool "pnl") steps aside
  // when another punchline is on the slide; 375x812 holds one. The text stays in the report either way.
  const others = view.punchlines.filter((p) => p.pool !== "pnl");
  const punchlines = hasCompactSol && others.length > 0 ? others : view.punchlines;
  const items = hasCompactSol && d ? d.items.slice(0, COMPACT_ITEM_LIMIT) : (d?.items ?? []);
  const figure = topFigure(d?.items[0]);
  const hiddenItems = hasCompactSol && d ? d.items.slice(COMPACT_ITEM_LIMIT, COMPACT_ITEM_LIMIT + ALSO_LIMIT) : [];
  const alsoSymbols = new Set(hiddenItems.map((i) => i.token.symbol));
  if (d?.items[0]) alsoSymbols.delete(d.items[0].token.symbol);
  const also = Array.from(alsoSymbols).join(", ");
  return (
    <SlideFrame view={{ ...view, punchlines }}>
      {d ? (
        <div className="flex flex-col gap-2">
          {figure ? (
            <div className="flex flex-col gap-1">
              <p data-m="rise" className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase" style={atStyle(beats.captionStartMs)}>
                {figure.caption}
              </p>
              <Halves>
                <HeroNumber value={figure.value} a11yLabel={`${figure.caption}: ${figure.value}. ${d.hero}`} tone={figure.tone} count={false} />
              </Halves>
              <p data-m="rise" className="text-body font-semibold" style={atStyle(beats.sentenceStartMs)}>
                {d.hero}
              </p>
            </div>
          ) : (
            <p data-m="rise" className="text-body font-semibold" style={atStyle(beats.sentenceStartMs)}>
              {d.hero}
            </p>
          )}
          {items.length > 0 ? (
            <ul className="flex flex-col border-b border-line">
              {items.map((item, i) => (
                <Item
                  key={`${item.kind}-${item.token.mint ?? item.token.symbol}-${item.soldOn}`}
                  item={item}
                  also={i === 0 && also ? also : undefined}
                  startMs={beats.firstRowStartMs + SHARED.listStepMs * i}
                />
              ))}
            </ul>
          ) : null}
          {d.sol && hasItems ? <CompactSol sol={d.sol} /> : null}
          {d.sol && !hasItems ? <DisplaySol sol={d.sol} /> : null}
        </div>
      ) : null}
    </SlideFrame>
  );
}
