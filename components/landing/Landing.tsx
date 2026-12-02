import { LandingForm } from "@/components/slides/LandingForm";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { Attribution } from "./Attribution";

/**
 * The landing screen. Layout spec: docs/design/landing.md. One idea ("paste any wallet"), anchored top-left,
 * the headline is the giant element, the form is the only primary action, nothing is centered.
 */
// Style fit for LandingForm's markup until the form lane re-skins it (landing.md, "Changes needed in LandingForm"):
// label in label style, input as a hairline rule with no box, button at 48px high and 24px padding, not full width.
const FORM_FIT = [
  "[&_label]:text-label [&_label]:font-semibold [&_label]:uppercase [&_label]:tracking-[0.08em]",
  "[&_input]:border-0 [&_input]:border-b [&_input]:border-rule [&_input]:bg-transparent [&_input]:px-0 [&_input]:text-body",
  "[&_button[type=submit]]:self-start [&_button[type=submit]]:px-6",
].join(" ");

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

      <main id="main" className="flex flex-1 flex-col gap-6 pt-6 md:pt-12">
        <h1 className="text-display font-extrabold md:text-[128px]">
          Your Solana{" "}
          <span className="bg-accent box-decoration-clone px-1">year.</span>
        </h1>
        <p className="max-w-[28ch] text-body text-foreground md:max-w-[36ch]">
          Paste any wallet and see its 2026, including the tokens that died on it.
        </p>
        <div data-slot="landing-form" className={`w-full max-w-[480px] ${FORM_FIT}`}>
          <LandingForm />
        </div>
      </main>

      <footer className="flex flex-col gap-3 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between">
        <Attribution />
        <p className="text-meta text-ink-2">Public on-chain data. Not financial advice.</p>
      </footer>
    </div>
  );
}
