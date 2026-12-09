/**
 * The count-to-value curve, mimicking clip g-1 of docs/research/wrapped-motion-study.md (section 2.2, 5.3).
 * Pure: no React, no clock. Times are ms since the count was started.
 *
 *   0 to 80 ms       hold at zero
 *   80 to 700 ms     linear
 *   700 to 1000 ms   quadratic ease-out, same speed where it starts, speed zero where it lands
 *
 * R1-03: the g-1 timing (hold 240, land 1,760) started at the reveal kept the screen moving until ~3.6 s. Same shape
 * (hold, linear, 300 ms ease-out), compressed so a count that starts at the reveal (400 ms) lands at ~1,400 ms.
 *
 * It replaced the v1 count (ease-out-cubic over 400 to 700 ms); only the parser in `count-format.ts` remains.
 */
import { parseCountText } from "./count-format";

export const COUNT_HOLD_MS = 80;
export const COUNT_DURATION_MS = 1000;
export const COUNT_EASE_MS = 300;
export const COUNT_EASE_START_MS = COUNT_DURATION_MS - COUNT_EASE_MS;

const LINEAR_MS = COUNT_EASE_START_MS - COUNT_HOLD_MS;
/** Fraction per ms on the linear segment: the ease-out then covers the rest with speed going to zero. */
const SPEED = 1 / (LINEAR_MS + COUNT_EASE_MS / 2);

/** Fraction of the final value reached at `elapsedMs`: 0 through the hold, exactly 1 from COUNT_DURATION_MS, monotonic, never above 1. */
export function countFraction(elapsedMs: number): number {
  if (elapsedMs <= COUNT_HOLD_MS) return 0;
  if (elapsedMs >= COUNT_DURATION_MS) return 1;
  if (elapsedMs <= COUNT_EASE_START_MS) return (elapsedMs - COUNT_HOLD_MS) * SPEED;
  const u = elapsedMs - COUNT_EASE_START_MS;
  const linearPart = LINEAR_MS * SPEED;
  return Math.min(1, linearPart + SPEED * (u - (u * u) / (2 * COUNT_EASE_MS)));
}

/** Whole display steps reached of `totalSteps`. Floors, so it is below the total until the landing time, then exactly the total. */
export function countSteps(elapsedMs: number, totalSteps: number): number {
  if (elapsedMs >= COUNT_DURATION_MS) return totalSteps;
  const steps = Math.floor(countFraction(elapsedMs) * totalSteps);
  return Math.min(totalSteps - 1, Math.max(0, steps));
}

export interface CountPlan {
  readonly finalText: string;
  /** False for a zero or a string with no digits: nothing to count, show `finalText`. */
  readonly countable: boolean;
  readonly prefix: string;
  readonly suffix: string;
  readonly decimals: number;
  readonly grouped: boolean;
  /** The final value in display units divided by the step (0.1K counts 57 steps for "$5.7K"). */
  readonly totalSteps: number;
}

/**
 * Reads the final string the app's formatter produced. The count steps in the unit that string uses:
 * prefix (sign, "$"), suffix ("K", "x", "%") and decimals are copied, only the magnitude moves.
 */
export function buildCountPlan(finalText: string): CountPlan {
  const parts = parseCountText(finalText);
  const unparseable: CountPlan = { finalText, countable: false, prefix: "", suffix: "", decimals: 0, grouped: false, totalSteps: 0 };
  if (parts === null) return unparseable;
  const totalSteps = Math.round(parts.value * 10 ** parts.decimals);
  if (totalSteps <= 0) return unparseable;
  return {
    finalText,
    countable: true,
    prefix: parts.prefix,
    suffix: parts.suffix,
    decimals: parts.decimals,
    grouped: parts.grouped,
    totalSteps,
  };
}

function groupThousands(integerDigits: string): string {
  return integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function textForSteps(plan: CountPlan, steps: number): string {
  const digits = String(steps).padStart(plan.decimals + 1, "0");
  const integerDigits = digits.slice(0, digits.length - plan.decimals);
  const fraction = digits.slice(digits.length - plan.decimals);
  const integerText = plan.grouped ? groupThousands(integerDigits) : integerDigits;
  const number = plan.decimals === 0 ? integerText : `${integerText}.${fraction}`;
  return `${plan.prefix}${number}${plan.suffix}`;
}

/** The string to show at `elapsedMs`. At or after COUNT_DURATION_MS it is `plan.finalText` verbatim. */
export function countTextAt(plan: CountPlan, elapsedMs: number): string {
  if (!plan.countable || elapsedMs >= COUNT_DURATION_MS) return plan.finalText;
  return textForSteps(plan, countSteps(elapsedMs, plan.totalSteps));
}
