import Link from "next/link";
import { shortenAddress } from "@/components/wallet/address-display";
import type { DemoPick } from "./demo-wallets";
import { SurpriseMe } from "./SurpriseMe";

/** How many featured wallets get their own chip: one row of two under "Surprise me" and head to head. */
const FEATURED_CHIPS = 2;

/**
 * The demo pool on the landing (D-085, wrapped-direction.md section 8). "Surprise me" opens a random served wallet and
 * head to head sits beside it; under them, the featured wallets as chips with their persona. Every wallet here has a
 * baked report, so nothing on this block starts a paid live job. The pool comes from the server (`servedDemoPool`).
 * Empty pool, no block.
 */
export function DemoChips({ pool }: { readonly pool: readonly DemoPick[] }): React.JSX.Element | null {
  if (pool.length === 0) return null;
  const featured = pool.filter((p) => p.featured).slice(0, FEATURED_CHIPS);
  return (
    <div data-slot="demo-chips" className="flex flex-col gap-2">
      <p className="type-tag">Or try a real wallet</p>
      {/* Two equal columns, two rows: the same height as the 2x2 block it replaces, which is what keeps the chips and
          the sample line above the fold on a 1280x800 laptop and a 375x667 phone (UIUX-01). */}
      <ul className="grid grid-cols-2 gap-2">
        <li className="list-none">
          <SurpriseMe pool={pool} />
        </li>
        <li className="list-none">
          <Link
            href="/vs"
            data-slot="demo-chip-versus"
            className="type-footer flex h-full min-h-11 w-full flex-col justify-center gap-0.5 border-2 border-dashed border-ink px-3 py-1.5 hover:underline hover:underline-offset-4"
          >
            <span className="type-tag">Head to head</span>
            <span>You vs a friend</span>
          </Link>
        </li>
        {featured.map((pick) => {
          const short = shortenAddress(pick.address);
          const ariaLabel = pick.title === null ? `Example wallet ${short}` : `Example wallet ${short}, ${pick.title}`;
          return (
            <li key={pick.address} className="list-none">
              <Link
                href={`/w/${pick.address}`}
                aria-label={ariaLabel}
                title={pick.line ?? undefined}
                data-slot="demo-chip"
                className="type-footer flex min-h-11 w-full flex-col justify-between border-2 border-ink px-3 py-1.5 hover:underline hover:underline-offset-4"
              >
                {pick.title === null ? null : (
                  <span data-slot="demo-chip-persona" className="type-tag">
                    {pick.title}
                  </span>
                )}
                <span>{short}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
