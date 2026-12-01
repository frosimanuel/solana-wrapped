import { SlideFrame } from "@/components/slides/SlideFrame";
import type { IntroSlide as View } from "@/lib/slides/view-model";

export function IntroSlide({ view }: { readonly view: View }): React.JSX.Element {
  return (
    <SlideFrame view={view}>
      {view.data ? (
        <div className="flex flex-col gap-2">
          <p className="font-display text-xl">{view.data.period}</p>
          <p className="font-mono text-md text-text-2">{view.data.shortAddress}</p>
          <p className="text-md">{view.data.teaser}</p>
        </div>
      ) : null}
    </SlideFrame>
  );
}
