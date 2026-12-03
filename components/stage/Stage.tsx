import { Band } from "@/components/stage/Band";
import { cn } from "@/lib/utils";

export interface StageProps {
  /** Ink screen: ink frame, paper type, ink Band tone. */
  readonly inverted?: boolean;
  /** Show the Band behind the frame. Default true. */
  readonly band?: boolean;
  /** Controls that sit beside the frame, outside it (desktop Previous, Next, Replay). Additive. */
  readonly outside?: React.ReactNode;
  readonly children: React.ReactNode;
}

/**
 * The phone-ratio frame that hosts a Screen (motion.md sections 2 and 3). Phase A: a centered frame with the Band
 * behind it. Not wired into StoryShell yet. Below 768 px the frame is the viewport, full bleed.
 */
export function Stage({ inverted = false, band = true, outside, children }: StageProps): React.JSX.Element {
  return (
    <div
      data-testid="stage-root"
      data-tone={inverted ? "ink" : "paper"}
      className={cn("relative flex min-h-dvh items-center justify-center text-foreground", inverted ? "dark" : "")}
    >
      {band ? <Band tone={inverted ? "ink" : "paper"} /> : null}
      <div
        data-testid="stage"
        data-inverted={inverted ? "true" : "false"}
        className="relative z-10 flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground md:h-[min(calc(100dvh-64px),900px)] md:w-[calc(min(calc(100dvh-64px),900px)*9/16)]"
      >
        {children}
      </div>
      {outside === undefined || outside === null ? null : (
        <div data-testid="stage-outside" className="absolute inset-x-0 bottom-4 z-20 hidden items-center justify-center gap-6 md:flex">
          {outside}
        </div>
      )}
    </div>
  );
}
