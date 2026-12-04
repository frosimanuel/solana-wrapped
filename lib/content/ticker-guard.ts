/**
 * D-061: a slur used as a token ticker or name is masked wherever it is displayed (word heroes, punchlines, the card,
 * share and OG images). The data stays whole: mints, counts, ranking and every figure are untouched, and only the text
 * that reaches a screen goes through here.
 *
 * One short explicit list, matched on the whole ticker (or, for free text, the whole word), case-insensitive. Slurs
 * only: crude but not hateful words (FARTCOIN, PNUT) are not on it.
 */

/** Lowercase. Every entry is a slur; nothing here is merely crude. */
export const SLURS: readonly string[] = [
  "tard",
  "tards",
  "retard",
  "retards",
  "retarded",
  "nigger",
  "niggers",
  "nigga",
  "niggas",
  "faggot",
  "faggots",
  "fag",
  "fags",
  "kike",
  "kikes",
  "chink",
  "chinks",
  "spic",
  "spics",
  "tranny",
  "trannies",
  "wetback",
  "gook",
  "gooks",
];

const SLUR_SET: ReadonlySet<string> = new Set(SLURS);
const SLUR_WORDS = new RegExp(`\\b(?:${[...SLURS].sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");
const VOWELS = "aeiouAEIOU";

function maskFirstVowel(word: string): string {
  // The first vowel after the first letter (TARD gives T*RD); a word with none loses its second letter.
  let at = -1;
  for (let i = 1; i < word.length; i++) {
    if (VOWELS.includes(word.charAt(i))) {
      at = i;
      break;
    }
  }
  if (at === -1) at = 1;
  return `${word.slice(0, at)}*${word.slice(at + 1)}`;
}

/** The first banned stem still readable inside `text` (case-insensitive, any position), as [start, length]. */
function readableStem(text: string): readonly [number, number] | null {
  const lower = text.toLowerCase();
  for (const stem of SLURS) {
    const at = lower.indexOf(stem);
    if (at !== -1) return [at, stem.length];
  }
  return null;
}

/** Masks the inner vowel, then masks inside any stem that is still readable (RETARD gives R*T*RD, not R*TARD). */
function maskWord(word: string): string {
  let out = maskFirstVowel(word);
  for (let guard = 0; guard < word.length; guard++) {
    const hit = readableStem(out);
    if (hit === null) break;
    const [start, length] = hit;
    out = `${out.slice(0, start)}${maskFirstVowel(out.slice(start, start + length))}${out.slice(start + length)}`;
  }
  return out;
}

/** A ticker or token name, masked when the whole of it (trimmed) is a listed slur; anything else comes back as given. */
export function maskTicker(text: string): string {
  const trimmed = text.trim();
  if (!SLUR_SET.has(trimmed.toLowerCase())) return text;
  return maskWord(trimmed);
}

/** Free text: every listed slur on a word boundary is masked; a longer word that contains one is left alone. */
export function maskSlurs(text: string): string {
  return text.replace(SLUR_WORDS, (word) => maskWord(word));
}

/** True when the text still carries a listed slur unmasked (used by tests and a last-resort check). */
export function containsUnmaskedSlur(text: string): boolean {
  return new RegExp(SLUR_WORDS.source, "i").test(text);
}

/**
 * D-067: the one display form of a token label. Uppercase first, then the slur mask (so `tard` and `TARD` both read
 * T*RD). Stored data, fixture fields and mint addresses keep their source casing; only text that reaches a screen,
 * the card, a share payload or an OG image goes through here.
 */
export function displayTicker(text: string): string {
  return maskTicker(text.trim().toUpperCase());
}
