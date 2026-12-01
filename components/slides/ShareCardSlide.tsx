import { SlideFrame } from "@/components/slides/SlideFrame";
import { SharingOffNotice } from "@/components/slides/states";
import type { ShareCardSlide as View } from "@/lib/slides/view-model";

export interface ShareCardSlideProps {
  readonly view: View;
  readonly sharingOff?: boolean;
}

// TODO(wiring lane): the Share and Download buttons call POST /api/share and the card image route (share-card lane).
export function ShareCardSlide({ view, sharingOff = false }: ShareCardSlideProps): React.JSX.Element {
  const d = view.data;
  return (
    <SlideFrame view={{ ...view, punchlines: [] }}>
      {d ? (
        <div className="flex flex-col gap-3 rounded-tile border border-line bg-surface p-5">
          <p className="font-display text-lg">{d.moment}</p>
          <ul className="flex flex-wrap gap-2 text-sm text-text-2">
            {d.stats.map((s) => (
              <li key={s} className="rounded-chip bg-surface-2 px-3 py-1">
                {s}
              </li>
            ))}
          </ul>
          <p className="font-mono text-xs text-text-2">
            {d.shortAddress} · {d.period}
          </p>
        </div>
      ) : null}
      {sharingOff ? <SharingOffNotice /> : null}
    </SlideFrame>
  );
}
