import { cn } from "@/lib/utils";

export type BandTone = "paper" | "ink";

export interface BandProps {
  readonly tone?: BandTone;
}

const STRIPES = [0, 1, 2] as const;

/**
 * The ambient band behind the Stage (motion.md 4.9). Phase A: flat and static, three stripes, no drift.
 * Flat color only: rule-color stripes on paper, #3A3834 stripes on ink.
 */
export function Band({ tone = "paper" }: BandProps): React.JSX.Element {
  const isInk = tone === "ink";
  return (
    <div
      aria-hidden="true"
      data-testid="band"
      data-tone={tone}
      className={cn("pointer-events-none absolute inset-0 flex flex-col justify-around overflow-hidden", isInk ? "bg-foreground" : "bg-background")}
    >
      {STRIPES.map((i) => (
        <div
          key={i}
          data-stripe={i}
          className={cn("h-[22vh] w-full", isInk ? "bg-[#3A3834]" : "bg-line")}
        />
      ))}
    </div>
  );
}
