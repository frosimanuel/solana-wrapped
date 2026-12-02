import { EmptyState } from "@/components/slides/states";
import type { SlideView } from "@/lib/slides/view-model";

export interface SlideFrameProps {
  readonly view: Pick<SlideView, "headline" | "subline" | "punchlines" | "emptyText" | "source">;
  readonly children?: React.ReactNode;
}

/** Shared slide layout: headline, one line of context, the data (or the empty sentence), then the punchline. */
export function SlideFrame({ view, children }: SlideFrameProps): React.JSX.Element {
  const isEmpty = view.emptyText !== null;
  return (
    <>
      <header className="m-settle flex flex-col gap-1" style={{ "--i": 0 } as React.CSSProperties}>
        <h2 className="font-display text-lg">{view.headline}</h2>
        <p className="text-sm text-text-2">{view.subline}</p>
      </header>
      {isEmpty ? (
        <EmptyState text={view.emptyText ?? ""} />
      ) : (
        <div className="m-settle flex flex-col gap-4" style={{ "--i": 1 } as React.CSSProperties}>
          {children}
        </div>
      )}
      {isEmpty ? null : <p className="text-xs text-text-2">{view.source}</p>}
      {view.punchlines.map((p, i) => (
        <p key={p.id} className="m-settle text-lg font-semibold" style={{ "--i": i + 2 } as React.CSSProperties}>
          {p.text}
        </p>
      ))}
    </>
  );
}

export function Tile({ label, value }: { readonly label: string; readonly value: string }): React.JSX.Element {
  return (
    <div className="rounded-tile border border-line bg-surface p-4">
      <p className="text-sm text-text-2">{label}</p>
      <p className="font-display text-lg tabular-nums">{value}</p>
    </div>
  );
}
