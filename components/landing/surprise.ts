/**
 * "Surprise me" picks one served demo wallet at random (D-085). It never repeats the previous pick while the pool has
 * another wallet, so a reader who comes back and tries again sees someone new. `random` is injected for tests.
 */
export function pickSurprise(
  addresses: readonly string[],
  previous: string | null,
  random: () => number = Math.random,
): string | null {
  const fresh = addresses.filter((address) => address !== previous);
  const choices = fresh.length > 0 ? fresh : addresses;
  if (choices.length === 0) return null;
  const index = Math.min(choices.length - 1, Math.floor(random() * choices.length));
  return choices[index] ?? null;
}

/** Session key for the previous pick. Read and written in try/catch: storage can be missing or blocked. */
export const SURPRISE_STORAGE_KEY = "sw:surprise:last";

/** How long the picked persona shows before the deck opens, so the pick reads as a choice rather than a jump. */
export const SURPRISE_REVEAL_MS = 550;
