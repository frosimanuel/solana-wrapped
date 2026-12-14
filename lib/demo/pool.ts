import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";

/**
 * The demo pool: every wallet here has a committed report under `fixtures/report/<address>.json`, so a pick paints at
 * once and spends nothing (D-014). "Surprise me" only ever draws from the list the server actually serves, which is
 * this pool unless `DEMO_WALLETS` overrides it (D-035), so a random pick can never start a paid live job.
 */
export const DEMO_POOL: readonly string[] = BAKED_DEMO_WALLETS;

/**
 * The two wallets offered as named chips beside "Surprise me" (UIUX: landing pool). Two, not four, because the entry
 * has to keep its footer and the sample line in view at 375x667; the pool is reachable in one tap from the button and
 * its count is printed under it. Both are persona-labelled from their own baked report, so the row reads as two
 * different stories rather than two addresses.
 */
export const FEATURED_DEMO_WALLETS: readonly string[] = [
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
];

/** A random draw needs at least two wallets to be a choice at all. Below that the button is left out. */
export const MIN_POOL_FOR_SURPRISE = 2;

export function canSurprise(pool: readonly string[]): boolean {
  return pool.length >= MIN_POOL_FOR_SURPRISE;
}

/**
 * One wallet from the pool, uniformly. `random` is injected so the draw is testable; it is clamped so a `random()` that
 * returns exactly 1 (a lazy or hostile implementation) still lands inside the list rather than at `undefined`.
 */
export function pickPoolWallet(pool: readonly string[], random: () => number): string | null {
  if (pool.length === 0) return null;
  const raw = Math.floor(random() * pool.length);
  const index = Math.min(Math.max(Number.isFinite(raw) ? raw : 0, 0), pool.length - 1);
  return pool[index] ?? null;
}

/**
 * The chips to show, kept to the pool the server is serving: a featured wallet whose fixture is gone (an override, a
 * deleted file) must not become a chip that starts a live job.
 */
export function chipsFor(pool: readonly string[], featured: readonly string[] = FEATURED_DEMO_WALLETS): readonly string[] {
  const served = featured.filter((address) => pool.includes(address));
  return served.length > 0 ? served : pool.slice(0, 2);
}
