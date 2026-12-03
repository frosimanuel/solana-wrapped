import { EmptyState } from "@/components/slides/states";
import { SHARED, atStyle, listStyle, type BeatStyle } from "@/lib/motion";
import { SOL_PROVENANCE_LINE } from "@/lib/slides/copy";
import { cn } from "@/lib/utils";
import type { SlideView } from "@/lib/slides/view-model";

export interface SlideFrameProps {
  readonly view: Pick<SlideView, "headline" | "subline" | "punchlines" | "emptyText"> & { readonly source?: string };
  readonly children?: React.ReactNode;
  /** When the punchlines stage in, ms from T0. Defaults to the caption beat, after any count has landed. */
  readonly punchlineStartMs?: number;
}

/**
 * Shared slide layout (docs/design/deck-loop.md): a label with a hairline that draws in, the data (or the empty
 * sentence) and the punchline. The source line is the first line of the Method drawer (motion.md 3.2).
 */
export function SlideFrame({ view, children, punchlineStartMs = SHARED.captionStartMs }: SlideFrameProps): React.JSX.Element {
  const isEmpty = view.emptyText !== null;
  // D-018: the SOL/USD provenance line stays visible on the slide that shows the SOL comparison. Every other source line lives in the drawer.
  const keepsSourceLine = !isEmpty && (view.source ?? "").includes(SOL_PROVENANCE_LINE);
  return (
    <>
      <header className="flex flex-col gap-2">
        <div data-m="fade" className="flex flex-col gap-2" style={atStyle(0, SHARED.headerLabelFadeMs)}>
          <h2 className="text-label font-semibold tracking-[0.08em] uppercase">{view.headline}</h2>
          <p className="text-meta text-text-2">{view.subline}</p>
        </div>
        <div aria-hidden="true" data-m="rule" className="h-px bg-line" style={atStyle(SHARED.headerRuleStartMs, SHARED.headerRuleMs)} />
      </header>
      {isEmpty ? (
        <EmptyState text={view.emptyText ?? ""} />
      ) : (
        <div className="flex flex-col gap-6">
          {children}
        </div>
      )}
      {view.punchlines.map((p, i) => (
        <p
          key={p.id}
          data-m="rise"
          className="text-body font-extrabold tracking-[-0.02em]"
          style={listStyle(punchlineStartMs, SHARED.listStepMs, i)}
        >
          {p.text}
        </p>
      ))}
      {keepsSourceLine ? (
        <p data-m="fade" className="mt-auto pt-6 text-meta text-text-2" style={atStyle(SHARED.headerRuleStartMs)}>
          {view.source}
        </p>
      ) : null}
    </>
  );
}

/** One row of a specification table: label left, value right, a hairline above (reference C). No box. */
export function Row({
  label,
  value,
  className,
  stage,
}: {
  readonly label: string;
  readonly value: React.ReactNode;
  readonly className?: string;
  /** Stage the row in with `listStyle(...)` from beats.ts. Omitted: the row is static. */
  readonly stage?: BeatStyle;
}): React.JSX.Element {
  return (
    <div
      data-m={stage === undefined ? undefined : "rise"}
      className={cn("flex items-baseline justify-between gap-4 border-t border-line py-2.5", className)}
      style={stage}
    >
      <dt className="text-label font-semibold tracking-[0.08em] text-text-2 uppercase">{label}</dt>
      <dd className="text-right text-body font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** A table of rows. Hairlines only, no vertical rules, no zebra. */
export function Spec({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  return <dl className="flex flex-col border-b border-line">{children}</dl>;
}
