import Link from "next/link";
import { shortenAddress } from "@/components/wallet/address-display";

/**
 * The served baked demo wallets as chips (wrapped-direction.md section 8, Landing). They open real baked reports, so
 * a judge can try the product with no paste and no paid live job. Each chip is a plain link to `/w/<address>`. The list
 * comes from the server (`servedDemoWallets`), so a chip never outruns the DEMO_WALLETS env. Empty list, no block.
 */
export function DemoChips({ wallets }: { readonly wallets: readonly string[] }): React.JSX.Element | null {
  if (wallets.length === 0) return null;
  return (
    <div data-slot="demo-chips" className="flex flex-col gap-2">
      <p className="type-tag">Or try a sample wallet</p>
      <ul className="flex flex-wrap gap-2">
        {wallets.map((address) => (
          <li key={address} className="list-none">
            <Link
              href={`/w/${address}`}
              aria-label={`Example wallet ${shortenAddress(address)}`}
              data-slot="demo-chip"
              className="type-footer inline-flex min-h-11 items-center border-2 border-ink px-3 hover:underline hover:underline-offset-4"
            >
              {shortenAddress(address)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
