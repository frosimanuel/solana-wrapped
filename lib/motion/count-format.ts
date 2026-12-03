/** Pure parts of the `count` word: parse a formatted final string into prefix, number and suffix. */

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
