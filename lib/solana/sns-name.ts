/**
 * Name input parsing for SNS, with no Solana dependency so the landing form can import it at no bundle cost. The reads
 * themselves live in ./sns.ts (server side).
 */

export const SNS_TLD = ".sns";
/** SNS moved every existing `.sol` name to `.sns` in 2026; a typed `.sol` is looked up as its `.sns` twin. */
export const LEGACY_SOL_TLD = ".sol";
const MAX_LABEL_CHARS = 64;

export type ParsedSnsName =
  | { readonly ok: true; readonly label: string; readonly typedTld: typeof SNS_TLD | typeof LEGACY_SOL_TLD }
  | { readonly ok: false };

/** `Toly.SOL ` → `{ label: "toly", typedTld: ".sol" }`. One label only: subdomains are not looked up. */
export function parseSnsName(input: string): ParsedSnsName {
  const lowered = input.trim().toLowerCase();
  const isSns = lowered.endsWith(SNS_TLD);
  const isSol = lowered.endsWith(LEGACY_SOL_TLD);
  if (!isSns && !isSol) return { ok: false };
  const label = lowered.slice(0, -SNS_TLD.length);
  const hasBadChar = /[\s./\\?#]/.test(label);
  const isEmpty = label.length === 0;
  const isTooLong = Array.from(label).length > MAX_LABEL_CHARS;
  if (hasBadChar || isEmpty || isTooLong) return { ok: false };
  return { ok: true, label, typedTld: isSns ? SNS_TLD : LEGACY_SOL_TLD };
}

/** Longer names would crowd the cover's tag line and the card's meta line; the short address reads fine there. */
export const DISPLAY_NAME_MAX_CHARS = 24;

/** Only a short, single-label `<label>.sns` is ever shown; anything else (null, a .sol, markup, too long) is dropped. */
export function displayablePrimaryName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const isSns = /^[^\s./\\?#<>]+\.sns$/.test(value);
  const isShort = Array.from(value).length <= DISPLAY_NAME_MAX_CHARS;
  return isSns && isShort ? value : null;
}

/** True when the input is meant as a name rather than an address (ends in .sns or .sol). */
export function looksLikeSnsName(input: string): boolean {
  const lowered = input.trim().toLowerCase();
  return lowered.endsWith(SNS_TLD) || lowered.endsWith(LEGACY_SOL_TLD);
}
