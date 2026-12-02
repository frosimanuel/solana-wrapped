import { SlideFrame } from "@/components/slides/SlideFrame";
import type { IntroSlide as View } from "@/lib/slides/view-model";

export function IntroSlide({ view }: { readonly view: View }): React.JSX.Element {
  return (
    <SlideFrame view={{ ...view, punchlines: [] }}>
      {view.data ? (
        <div className="flex flex-col gap-2">
          <p className="font-display text-xl">{view.data.teaser}</p>
          <p className="text-md text-text-2">{view.data.period}</p>
          <p className="font-mono text-sm text-text-2">{view.data.shortAddress}</p>
        </div>
      ) : null}
    </SlideFrame>
  );
}
