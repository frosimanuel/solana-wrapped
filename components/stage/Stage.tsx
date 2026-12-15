import { Backdrop, type BackdropFlood } from "@/components/stage/Backdrop";
import { FIELDS, LANDING_FIELD, type FieldName } from "@/lib/design/fields";
import { cn } from "@/lib/utils";

export interface StageProps {
  /** The active screen's field (wrapped-direction.md section 3). Defaults to night, the landing field. */
  readonly field?: FieldName;
  /** The flood to draw while a transition runs. Leave out at rest and under reduced motion. */
  readonly flood?: BackdropFlood | null;
  /** The set likely to show next; the Backdrop fetches its aura plates ahead. */
  readonly nextField?: FieldName;
  /** Hold to pause or hidden tab: sets `data-paused` on the root. A2's kit CSS and stage.css read it. */
  readonly paused?: boolean;
  /** A transition is running: the ambient grain and form loops pause so the frame budget goes to the transition. */
  readonly transitioning?: boolean;
  /** Reduced motion (OS or in-app toggle): sets `data-reduced-motion` on the root. */
  readonly reducedMotion?: boolean;
  /** @deprecated Wave B reads the field instead; the screen's tone now follows `field`. Removed in Wave C. */
  readonly inverted?: boolean;
  /** @deprecated The Backdrop is always present. Removed in Wave C. */
  readonly band?: boolean;
  readonly outside?: React.ReactNode;
  /**
   * "phone" (default) is the 9:16 story frame. "sheet" is for reading surfaces (autopsy, head to head): the same field,
   * frame and type scale, but wider from 768 px so a table or a two-sided scoreboard is not squeezed into a phone column.
   * Below 768 px both are the viewport.
   */
  readonly frame?: "phone" | "sheet";
  readonly children: React.ReactNode;
}

/**
 * The phone-ratio frame that hosts a Screen, over one persistent Backdrop. From 768 px the frame sits centered over the
 * Backdrop. From 1024 px it is drawn as a frame (rounded border, soft shadow), the type is 1.15x and Previous/Next sit
 * beside it (stage.css, R3-06). Below 768 px the frame is the viewport.
 */
export function Stage({
  field = LANDING_FIELD,
  flood = null,
  nextField,
  paused = false,
  transitioning = false,
  reducedMotion = false,
  outside,
  frame = "phone",
  children,
}: StageProps): React.JSX.Element {
  const isDark = FIELDS[field].dark;
  return (
    <div
      data-testid="stage-root"
      data-field={field}
      data-tone={isDark ? "ink" : "paper"}
      data-paused={paused ? "true" : "false"}
      data-transitioning={transitioning ? "true" : "false"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      className={cn("sw-stage-root relative flex min-h-dvh items-center justify-center overflow-hidden text-[color:var(--ink)]", isDark ? "dark" : "")}
    >
      <Backdrop field={field} flood={flood} nextField={nextField} />
      <div
        data-testid="stage"
        data-inverted={isDark ? "true" : "false"}
        data-frame={frame}
        className="sw-stage relative z-10 flex h-dvh w-full flex-col overflow-hidden md:h-[min(calc(100dvh-64px),900px)] md:w-[calc(min(calc(100dvh-64px),900px)*9/16)]"
      >
        {children}
      </div>
      {outside === undefined || outside === null ? null : (
        <div data-testid="stage-outside" className="sw-stage-outside absolute inset-x-0 bottom-4 z-20 hidden items-center justify-center gap-6 text-[color:var(--ink)] [text-shadow:0_0_8px_var(--field)] md:flex">
          {outside}
        </div>
      )}
    </div>
  );
}
