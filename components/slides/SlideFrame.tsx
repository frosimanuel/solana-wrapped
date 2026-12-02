import { EmptyState } from "@/components/slides/states";
import { cn } from "@/lib/utils";
import type { SlideView } from "@/lib/slides/view-model";

export interface SlideFrameProps {
  readonly view: Pick<SlideView, "headline" | "subline" | "punchlines" | "emptyText" | "source">;
  readonly children?: React.ReactNode;
  /** Replaces the punchline size class (default `text-lg`, 24px). */
  readonly punchlineClassName?: string;
}

/** The punchline waits for the hero to finish counting (motion.md section 4.3: after the count, never before 420 ms). */
const PUNCHLINE_START_MS = 480;

/**
 * Shared slide layout (docs/design/deck-loop.md): a label with a hairline that draws in, the data (or the empty
 * sentence), the punchline, and the provenance line at the foot of the content, above the folio.
 */
export function SlideFrame({ view, children, punchlineClassName = "text-lg" }: SlideFrameProps): React.JSX.Element {
  const isEmpty = view.emptyText !== null;
  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="m-settle flex flex-col gap-2" style={{ "--d": 0 } as React.CSSProperties}>
          <h2 className="text-label font-semibold tracking-[0.08em] uppercase">{view.headline}</h2>
          <p className="text-meta text-text-2">{view.subline}</p>
        </div>
        <div aria-hidden="true" className="m-draw-rule h-px bg-line" style={{ "--d": 60 } as React.CSSProperties} />
      </header>
      {isEmpty ? (
        <EmptyState text={view.emptyText ?? ""} />
      ) : (
        <div className="m-settle flex flex-col gap-6" style={{ "--d": 60 } as React.CSSProperties}>
          {children}
        </div>
      )}
      {view.punchlines.map((p, i) => (
        <p
          key={p.id}
          className={cn("m-settle font-extrabold tracking-[-0.02em]", punchlineClassName)}
          style={{ "--d": PUNCHLINE_START_MS, "--i": i } as React.CSSProperties}
        >
          {p.text}
        </p>
      ))}
      {isEmpty ? null : (
        <p className="m-settle mt-auto pt-6 text-meta text-text-2" style={{ "--d": 60 } as React.CSSProperties}>
          {view.source}
        </p>
      )}
    </>
  );
}

/** One row of a specification table: label left, value right, a hairline above (reference C). No box. */
export function Row({ label, value, className }: { readonly label: string; readonly value: React.ReactNode; readonly className?: string }): React.JSX.Element {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 border-t border-line py-2.5", className)}>
      <dt className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{label}</dt>
      <dd className="text-right text-md font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** A table of rows. Hairlines only, no vertical rules, no zebra. */
export function Spec({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  return <dl className="flex flex-col border-b border-line">{children}</dl>;
}
