import { LandingForm } from "@/components/slides/LandingForm";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { Attribution } from "./Attribution";

/**
 * The landing screen. Layout spec: docs/design/landing.md. One idea ("paste any wallet"), anchored top-left,
 * the headline is the giant element, the form is the only primary action, nothing is centered.
 */
export function Landing(): React.JSX.Element {
  return (
    <div className="flex min-h-dvh flex-col px-6 pt-4 md:px-12 md:pt-6">
      <header>
        <Nav aria-label="Solana Wrapped">
          <NavList>
            <NavItem>
              <NavLink href="/">Solana Wrapped</NavLink>
            </NavItem>
            <NavItem>
              <span className="text-label font-semibold text-ink-2 uppercase">The 2026 edition</span>
            </NavItem>
          </NavList>
        </Nav>
      </header>

      <main id="main" className="flex flex-1 flex-col gap-4 pt-4 md:gap-6 md:pt-12">
        {/* 128px on desktop: style.md lets the display size grow to 128px for a short display word ("Your Solana year."). */}
        <h1 className="pb-2 text-display font-extrabold md:text-[128px]">
          <span className="relative">Your Solana</span>{" "}
          <span className="bg-accent box-decoration-clone px-1">year.</span>
        </h1>
        <p className="max-w-[28ch] text-body text-balance text-foreground md:max-w-[36ch]">
          The sale you made too early, the tokens that died, and what it all came to.
        </p>
        <div data-slot="landing-form" className="w-full max-w-[480px]">
          <LandingForm />
        </div>
      </main>

      <footer className="flex flex-col gap-2 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between">
        <Attribution />
        <p className="text-meta text-ink-2">Public on-chain data. Not financial advice.</p>
      </footer>
    </div>
  );
}
