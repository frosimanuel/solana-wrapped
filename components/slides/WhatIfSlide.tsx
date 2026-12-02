import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame, Tile } from "@/components/slides/SlideFrame";
import { TokenChip } from "@/components/slides/TokenChip";
import type { SolCard, WhatIfItem, WhatIfSlide as View } from "@/lib/slides/view-model";

function Item({ item }: { readonly item: WhatIfItem }): React.JSX.Element {
  const isMissed = item.kind === "missed";
  let detail = "";
  if (isMissed && item.leftOnTable) detail = `About ${item.leftOnTable} left behind`;
  if (!isMissed && item.saved) detail = `About ${item.saved} avoided`;
  return (
    <li className="flex flex-col gap-1 rounded-tile border border-line bg-surface p-4">
      <TokenChip symbol={item.token.symbol} mint={item.token.mint} logoUrl={item.token.logoUrl} />
      <p className="text-sm text-text-2">Sold {item.soldOn}</p>
      {detail ? <p className="text-md font-semibold">{detail}</p> : null}
    </li>
  );
}

function Sol({ sol }: { readonly sol: SolCard }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3">
      <HeroNumber
        value={sol.difference}
        a11yLabel={sol.hero}
        tone={sol.ahead ? "gain" : "loss"}
        signed={!sol.tie}
      />
      <div className="grid grid-cols-2 gap-3">
        <Tile label="SOL went" value={`${sol.solRange} (${sol.solChange})`} />
        <Tile label="You" value={sol.yours} />
        <Tile label="Holding SOL" value={sol.ifSol} />
      </div>
      <p className="text-xs text-text-2">{sol.provenanceLine}</p>
    </div>
  );
}

export function WhatIfSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <p className="font-display text-lg">{d.hero}</p>
          {d.items.length > 0 ? (
            <ul className="flex flex-col gap-3">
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
