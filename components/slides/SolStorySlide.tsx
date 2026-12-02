import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame, Tile } from "@/components/slides/SlideFrame";
import type { SolStorySlide as View } from "@/lib/slides/view-model";

export function SolStorySlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          <HeroNumber
            value={d.difference}
            a11yLabel={`You finished ${d.difference} compared with holding SOL`}
            tone={d.ahead ? "gain" : "loss"}
            signed
          />
          <div className="grid grid-cols-2 gap-3">
            <Tile label="SOL went" value={`${d.solRange} (${d.solChange})`} />
            <Tile label="You" value={d.yours} />
            <Tile label="Holding SOL" value={d.ifSol} />
          </div>
          <p className="text-xs text-text-2">{d.provenanceLine}</p>
        </>
      ) : null}
    </SlideFrame>
  );
}
