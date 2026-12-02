import { SlideFrame, Tile } from "@/components/slides/SlideFrame";
import type { AirdropsAndFeesSlide as View } from "@/lib/slides/view-model";

export function AirdropsAndFeesSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d?.airdrops ? (
        <div className="grid grid-cols-2 gap-3">
          <Tile label="Airdrops" value={d.airdrops.count} />
          <Tile label="Worth" value={d.airdrops.value} />
          {d.airdrops.best ? <Tile label="Best one" value={d.airdrops.best} /> : null}
        </div>
      ) : null}
      {d?.fees ? (
        <div className="grid grid-cols-2 gap-3">
          <Tile label="Fees paid" value={d.fees.usd} />
          <Tile label="In SOL" value={d.fees.sol} />
          <Tile label="Failed trades" value={d.fees.failed} />
          {d.fees.tips ? <Tile label="Tips" value={d.fees.tips} /> : null}
        </div>
      ) : null}
    </SlideFrame>
  );
}
