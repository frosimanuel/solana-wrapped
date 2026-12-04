import { SHARED } from "@/lib/motion/beats";

export type FloodDirection = "fwd" | "back";

/** `calc(abs(i - 7) * 30ms)`: the center rises first. */
export function candleDelayMs(index: number): number {
  const center = SHARED.floodCandles / 2;
  return Math.abs(index - center) * SHARED.floodStaggerMs;
}
