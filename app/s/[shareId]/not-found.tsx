import Link from "next/link";
import { Attribution } from "@/components/landing/Attribution";
import { Button } from "@/components/ui/button";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { SHARE_DAYS } from "@/lib/card/retention";
import { fontVariables } from "@/lib/slides/fonts";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

const GONE_COPY = `The link may be mistyped, or it is older than ${SHARE_DAYS} days. Share links last ${SHARE_DAYS} days, then they are deleted.`;

/** Shown with HTTP 404 when the share page calls notFound() for an unknown or expired id. */
export default function ShareGone(): React.JSX.Element {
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
        <h1 className="text-headline font-extrabold">That card is gone.</h1>
        <p className="text-body">{GONE_COPY}</p>
      </div>

      <div className="flex flex-col gap-6">
        <Button asChild className="w-fit">
          <Link href="/">Make yours</Link>
        </Button>
        <Button asChild variant="link" size="default" className="w-fit">
          <Link href={EXAMPLE_WALLET_HREF}>See a demo</Link>
        </Button>
      </div>

      <footer className="mt-auto">
        <Attribution />
      </footer>
    </main>
  );
}
