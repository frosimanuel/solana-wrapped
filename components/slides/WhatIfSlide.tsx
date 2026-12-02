import { HeroNumber } from "@/components/slides/HeroNumber";
import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { SolCard, WhatIfItem, WhatIfSlide as View } from "@/lib/slides/view-model";

function Item({ item }: { readonly item: WhatIfItem }): React.JSX.Element {
  const isMissed = item.kind === "missed";
  let detail = "";
  if (isMissed && item.leftOnTable) detail = `About ${item.leftOnTable} left behind`;
  if (!isMissed && item.saved) detail = `About ${item.saved} avoided`;
  return (
    <li className="flex flex-col gap-1 border-t border-line py-3">
      <div className="flex items-baseline justify-between gap-4">
        <TokenChip symbol={item.token.symbol} mint={item.token.mint} logoUrl={item.token.logoUrl} />
        {detail ? <p className="text-right text-md font-semibold">{detail}</p> : null}
      </div>
      <p className="text-meta text-text-2">Sold {item.soldOn}</p>
    </li>
  );
}

function Sol({ sol }: { readonly sol: SolCard }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <HeroNumber value={sol.difference} a11yLabel={sol.hero} tone={sol.ahead ? "gain" : "loss"} signed={!sol.tie} accent={sol.ahead && !sol.tie} />
      <Spec>
        <Row label={sol.rangeLabel} value={`${sol.solRange} (${sol.solChange})`} />
        <Row label={sol.yoursLabel} value={sol.yours} />
        <Row label={sol.holdLabel} value={sol.ifSol} />
      </Spec>
      <p className="text-meta text-text-2">{sol.provenanceLine}</p>
    </div>
  );
}

export function WhatIfSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="text-[28px] leading-[1.05] font-extrabold tracking-[-0.02em]">{d.hero}</p>
          {d.items.length > 0 ? (
            <ul className="flex flex-col border-b border-line">
              {d.items.map((item) => (
                <Item key={`${item.kind}-${item.token.mint ?? item.token.symbol}-${item.soldOn}`} item={item} />
              ))}
            </ul>
          ) : null}
          {d.sol ? <Sol sol={d.sol} /> : null}
        </>
      ) : null}
    </SlideFrame>
  );
}
