"use client";

import type { CountUpOptions } from "./use-count-up";
import { useCountUp } from "./use-count-up";

export interface CountUpProps extends CountUpOptions {
  /** The exact final display string, e.g. "+$4.2K" or "1,284". */
  readonly value: string;
  readonly className?: string;
}

/**
 * Counting text with its width reserved: the final string sits invisibly in the same grid cell, and a
 * screen-reader span carries the final value from frame 0 (no intermediate number is ever announced).
 */
export function CountUp({ value, className, ...options }: CountUpProps): React.JSX.Element {
  const ref = useCountUp(value, options);
  return (
    <span className={`grid tabular-nums ${className ?? ""}`.trim()}>
      <span ref={ref} aria-hidden="true" className="[grid-area:1/1]" data-count-live="">
        {value}
      </span>
      <span aria-hidden="true" className="invisible [grid-area:1/1]" data-count-sizer="">
        {value}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
