import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { fontVariables } from "@/lib/slides/fonts";

/**
 * Any URL the app does not know. It shows no market data, so it carries no CoinGecko attribution
 * (the attribution rule is for surfaces that show data). Same shell as the share page's own not-found.
 */
export default function NotFound(): React.JSX.Element {
  return (
    <main id="main" className={`${fontVariables} mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-12 px-6 py-8 font-sans md:px-12`}>
      <Nav aria-label="Solana Wrapped">
        <NavList>
          <NavItem>
            <NavLink asChild>
              <Link href="/">Solana Wrapped</Link>
            </NavLink>
          </NavItem>
        </NavList>
      </Nav>

      <div className="flex flex-col gap-4">
        <h1 className="text-headline font-extrabold">This page does not exist.</h1>
        <p className="text-body">The link may be mistyped. Paste a wallet address on the front page to see its year, or look at an example.</p>
      </div>

      <div className="flex flex-col gap-6">
        <Button asChild className="w-fit">
          <Link href="/">Make yours</Link>
        </Button>
        <Button asChild variant="link" size="default" className="w-fit">
          <Link href={EXAMPLE_WALLET_HREF}>See a demo</Link>
        </Button>
      </div>
    </main>
  );
}
