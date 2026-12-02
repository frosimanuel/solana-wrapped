import { HeroNumber } from "@/components/slides/HeroNumber";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { SolCard, WhatIfItem, WhatIfSlide as View } from "@/lib/slides/view-model";

/** The amount the slide leads with: the top item's figure, its caption and its screen-reader sentence. */
interface TopFigure {
  readonly value: string;
  readonly caption: string;
  readonly tone: "gain" | "loss";
}

function topFigure(item: WhatIfItem | undefined): TopFigure | null {
  if (!item) return null;
  if (item.kind === "missed" && item.leftOnTable) return { value: item.leftOnTable, caption: "Left behind", tone: "loss" };
  if (item.kind === "dodged" && item.saved) return { value: item.saved, caption: "Avoided", tone: "gain" };
  return null;
}

/** The amount lives in the display figure above, so a row keeps only what is not there: token, sale date, multiple. */
function Item({ item, also }: { readonly item: WhatIfItem; readonly also?: string }): React.JSX.Element {
  const isMissed = item.kind === "missed";
  let detail = "";
  if (isMissed && item.rise) detail = `Rose ${item.rise}`;
  if (!isMissed && item.drop) detail = `Fell ${item.drop}`;
  return (
    <li className="flex flex-col border-t border-line py-1.5">
      <div className="flex items-baseline justify-between gap-4">
        <TokenChip symbol={item.token.symbol} mint={item.token.mint} logoUrl={item.token.logoUrl} />
        {detail ? <p className="text-right text-md font-semibold">{detail}</p> : null}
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
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-label font-semibold tracking-[0.08em] uppercase">{sol.sectionLabel}</h3>
      <Spec>
        <Row label={sol.yoursLabel} value={sol.yours} className="py-0.5" />
        <Row label={sol.holdLabel} value={sol.ifSol} className="py-0.5" />
        <Row label="Difference" value={sol.differenceSigned} className="py-0.5 font-extrabold" />
      </Spec>
    </section>
  );
}

function DisplaySol({ sol }: { readonly sol: SolCard }): React.JSX.Element {
  const tone = sol.ahead ? "gain" : "loss";
  const isAccent = sol.ahead && !sol.tie;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <HeroNumber value={sol.differenceAmount} a11yLabel={sol.hero} tone={tone} signed={!sol.tie} accent={isAccent} count={false} />
        <p className="text-md font-semibold">{sol.differenceCaption}</p>
      </div>
      <Spec>
        <Row label={sol.yoursLabel} value={sol.yours} />
        <Row label={sol.holdLabel} value={sol.ifSol} />
      </Spec>
      <div className="flex flex-col gap-1">
        <p className="text-meta text-text-2">{sol.priceLine}</p>
        <p className="text-meta text-text-2">{sol.provenanceLine}</p>
      </div>
    </div>
  );
}

/** With the compact SOL section on screen the slide shows only the top item (the figure and sentence lead, the row names it). */
const COMPACT_ITEM_LIMIT = 1;
const ALSO_LIMIT = 3;

export function WhatIfSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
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
              <p className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{figure.caption}</p>
              <HeroNumber value={figure.value} a11yLabel={`${figure.caption}: ${figure.value}. ${d.hero}`} tone={figure.tone} count={false} />
              <p className="text-md font-semibold">{d.hero}</p>
            </div>
          ) : (
            <p className="text-md font-semibold">{d.hero}</p>
          )}
          {items.length > 0 ? (
            <ul className="flex flex-col border-b border-line">
              {items.map((item, i) => (
                <Item key={`${item.kind}-${item.token.mint ?? item.token.symbol}-${item.soldOn}`} item={item} also={i === 0 && also ? also : undefined} />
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
