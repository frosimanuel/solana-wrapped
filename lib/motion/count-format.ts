/** Pure parts of the `count` word: parse a formatted final string, format frames, pick the duration. */

export interface CountParts {
  readonly prefix: string;
  readonly suffix: string;
  readonly value: number;
  readonly decimals: number;
  readonly grouped: boolean;
  /** |value| in display units, `K`/`M`/`B` suffixes expanded: drives the duration table. */
  readonly magnitude: number;
}

const NUMBER_RE = /(\d[\d,]*)(?:\.(\d+))?/;
const SUFFIX_MULTIPLIER: Readonly<Record<string, number>> = { K: 1e3, M: 1e6, B: 1e9 };

export function parseCountText(finalText: string): CountParts | null {
  const match = NUMBER_RE.exec(finalText);
  if (match === null || match.index === undefined) return null;
  const integerPart = match[1] ?? "";
  const fraction = match[2] ?? "";
  const value = Number(`${integerPart.replaceAll(",", "")}${fraction === "" ? "" : `.${fraction}`}`);
  if (!Number.isFinite(value)) return null;
  const prefix = finalText.slice(0, match.index);
  const suffix = finalText.slice(match.index + match[0].length);
  const multiplier = SUFFIX_MULTIPLIER[suffix.trimStart().charAt(0)] ?? 1;
  return {
    prefix,
    suffix,
    value,
    decimals: fraction.length,
    grouped: integerPart.includes(","),
    magnitude: value * multiplier,
  };
}

/** Spec section 5 table. */
export function countDurationMs(magnitude: number): number {
  const m = Math.abs(magnitude);
  if (m >= 100_000) return 700;
  if (m >= 1_000) return 600;
  if (m >= 10) return 500;
  return 400;
}

/** Integers of 2 or less and zero render final (section 5, "When NOT to count"). */
export function shouldCount(parts: CountParts | null): parts is CountParts {
  if (parts === null) return false;
  return parts.magnitude > 2;
}

export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 3;
}

function groupThousands(integerDigits: string): string {
  return integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Text for progress `t` in [0, 1]. At t >= 1 returns `finalText` verbatim. Unit, sign and decimals are locked. */
export function countFrameText(finalText: string, parts: CountParts, t: number): string {
  if (t >= 1) return finalText;
  const eased = easeOutCubic(t);
  const scale = 10 ** parts.decimals;
  // Floor so rounding can never reach or pass the final value before the last frame.
  const current = Math.min(parts.value, Math.floor(eased * parts.value * scale) / scale);
  const fixed = current.toFixed(parts.decimals);
  const [integerDigits = "0", fraction] = fixed.split(".");
  const integerText = parts.grouped ? groupThousands(integerDigits) : integerDigits;
  const number = fraction === undefined ? integerText : `${integerText}.${fraction}`;
  return `${parts.prefix}${number}${parts.suffix}`;
}
