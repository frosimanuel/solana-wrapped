import Link from "next/link";
import { shortenAddress } from "@/components/wallet/address-display";
import { DEMO_WALLET_ADDRESSES } from "@/components/landing/demo-wallets";

/**
 * The three baked demo wallets as chips (wrapped-direction.md section 8, Landing). They open real baked reports, so
 * a judge can try the product with no paste and no paid live job. Each chip is a plain link to `/w/<address>`.
 */
export function DemoChips(): React.JSX.Element {
  return (
    <div data-slot="demo-chips" className="flex flex-col gap-2">
      <p className="type-tag">Or try a sample wallet</p>
      <ul className="flex flex-wrap gap-2">
        {DEMO_WALLET_ADDRESSES.map((address) => (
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
