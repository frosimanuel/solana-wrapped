import Link from "next/link";
import { shortenAddress } from "@/components/wallet/address-display";

/**
 * The served baked demo wallets as chips (wrapped-direction.md section 8, Landing). They open real baked reports, so
 * a judge can try the product with no paste and no paid live job. Each chip is a plain link to `/w/<address>`. The list
 * comes from the server (`servedDemoWallets`), so a chip never outruns the DEMO_WALLETS env. Empty list, no block.
 */
export function DemoChips({
  wallets,
  labels = {},
}: {
  readonly wallets: readonly string[];
  /** Persona title per address, read server side from the baked report. A wallet with no entry shows its address alone. */
  readonly labels?: Readonly<Record<string, string>>;
}): React.JSX.Element | null {
  if (wallets.length === 0) return null;
  return (
    <div data-slot="demo-chips" className="flex flex-col gap-2">
      <p className="type-tag">Or try an example wallet</p>
      {/* Two equal columns rather than intrinsic widths (wrapped-direction.md section 8): four chips then line up as a
          2x2 block, one row shorter than the 1+2+1 rag, which is what keeps the chips and the sample line above the
          fold on a 1280x800 laptop and a 375x667 phone (UIUX-01). */}
      <ul className="grid grid-cols-2 gap-2">
        {wallets.map((address) => {
          const label = labels[address];
          const ariaLabel =
            label === undefined ? `Example wallet ${shortenAddress(address)}` : `Example wallet ${shortenAddress(address)}, ${label}`;
          return (
            <li key={address} className="list-none">
              <Link
                href={`/w/${address}`}
                aria-label={ariaLabel}
                data-slot="demo-chip"
                className="type-footer flex min-h-11 w-full flex-col justify-between border-2 border-ink px-3 py-1.5 hover:underline hover:underline-offset-4"
              >
                {label === undefined ? null : (
                  <span data-slot="demo-chip-persona" className="type-tag">
                    {label}
                  </span>
                )}
                <span>{shortenAddress(address)}</span>
              </Link>
            </li>
          );
        })}
        {/* An odd count leaves the grid's last cell empty. Head to head takes it, so the landing gains a way in
            without a new row (the landing has no spare height at 1280x800 or 375x667, UIUX-01). */}
        {wallets.length % 2 === 1 ? (
          <li className="list-none">
            <Link
              href="/vs"
              data-slot="demo-chip-versus"
              className="type-footer flex min-h-11 w-full flex-col justify-between border-2 border-dashed border-ink px-3 py-1.5 hover:underline hover:underline-offset-4"
            >
              <span className="type-tag">Head to head</span>
              <span>Two wallets, one match</span>
            </Link>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
