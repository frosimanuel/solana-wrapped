/** Pure helpers for the `--d` values of a slide's choreography (docs/design/motion.md sections 2 and 4). */

export const SETTLE_STAGGER_MS = 60;
export const SETTLE_MAX_STEPS = 4;
export const BEAT_FIRST_MS = 400;
export const BEAT_REPEAT_MS = 200;

/**
 * Delays for a list of `settle` items: `stagger` ms per step, capped at `SETTLE_MAX_STEPS` steps
 * (items beyond the cap share the last delay). Graveyard rows pass 90 and a larger cap via `maxSteps`.
 */
export function settleDelays(
  count: number,
  stagger: number = SETTLE_STAGGER_MS,
  maxSteps: number = SETTLE_MAX_STEPS,
): readonly number[] {
  const length = Math.max(0, Math.floor(count));
  const delays: number[] = [];
  for (let i = 0; i < length; i += 1) {
    delays.push(Math.min(i, maxSteps) * stagger);
  }
  return delays;
}

/** A `beat` is a hold, not an animation: 400 ms the first time, 200 ms on repeats. `ms` overrides the first-time value. */
export function beat(ms: number = BEAT_FIRST_MS, repeat: boolean = false): number {
  if (repeat) return Math.min(ms, BEAT_REPEAT_MS);
  return ms;
}

/** Inline style for an element delayed by `ms` (`--d`). */
export function delayStyle(ms: number): Record<"--d", number> {
  return { "--d": ms };
}
