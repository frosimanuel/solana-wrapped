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
      <p className="type-tag">Or try a sample wallet</p>
      <ul className="flex flex-wrap gap-2">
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
                className="type-footer inline-flex min-h-11 flex-col justify-center border-2 border-ink px-3 hover:underline hover:underline-offset-4"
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
      </ul>
    </div>
  );
}
