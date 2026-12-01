import { HeroNumber } from "@/components/slides/HeroNumber";
import { SlideFrame } from "@/components/slides/SlideFrame";
import type { ClosingSlide as View } from "@/lib/slides/view-model";

export function ClosingSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const tone = d?.resultIsGain === false ? "loss" : "gain";
  return (
    <SlideFrame view={view}>
      {d ? (
        <>
          {d.result ? <HeroNumber value={d.result} a11yLabel={`Your year ended at ${d.result}`} tone={tone} signed /> : null}
          <p className="text-md">
            {d.trades}
            {d.tokens ? `, ${d.tokens}` : ""}
          </p>
        </>
      ) : null}
    </SlideFrame>
  );
}
