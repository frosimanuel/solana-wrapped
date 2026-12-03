import { asStyle } from "@/components/landing/beat-style";
import { SampleLine } from "@/components/landing/SampleLine";
import { LandingForm } from "@/components/slides/LandingForm";
import { Stage } from "@/components/stage/Stage";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { BEATS, EASE } from "@/lib/motion/beats";
import { atStyle, mergeStyles } from "@/lib/motion/delays";
import { Attribution } from "./Attribution";

const B = BEATS.landing;

/**
 * The landing screen, staged in CSS only (no motion library, D-042). Layout spec: docs/design/landing.md; beats:
 * docs/design/motion.md section 6, Landing, read from `BEATS.landing`. It sits in the Stage and Band like every other
 * screen. One idea ("paste any wallet"), the headline is the giant element, the form is the only primary action.
 * The attribution is never staged: it is there from the first frame.
 */
export function Landing(): React.JSX.Element {
  return (
    <Stage>
      <div data-slot="landing-scroll" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-4">
        <header data-m="fade" style={asStyle(atStyle(0, B.navFadeMs))}>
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

        <main id="main" className="flex flex-1 flex-col gap-3 pt-3 md:gap-2 md:pt-2">
          <h1 className="pb-2 text-display font-extrabold md:text-headline">
            <span data-m="rise" style={asStyle(atStyle(B.lineStartMs))} className="inline-block">
              Your Solana
            </span>{" "}
            <span className="relative inline-block px-1">
              <span
                data-slot="landing-accent"
                data-m="rule"
                aria-hidden="true"
                style={asStyle(mergeStyles(atStyle(B.accentStartMs, B.accentMs), { animationTimingFunction: EASE.io }))}
                className="absolute inset-0 bg-accent"
              />
              <span data-m="rise" style={asStyle(atStyle(B.accentStartMs))} className="relative inline-block">
                year.
              </span>
            </span>
          </h1>
          <p data-m="rise" style={asStyle(atStyle(B.subStartMs))} className="max-w-[28ch] text-body text-balance text-foreground">
            The sale you made too early, the tokens that died, and what it all came to.
          </p>
          <div data-slot="landing-form" data-m="rise" style={asStyle(atStyle(B.formStartMs))} className="w-full max-w-[480px]">
            <LandingForm />
          </div>
          <SampleLine />
        </main>

      </div>
      <footer
        data-slot="landing-footer"
        className="flex shrink-0 flex-col gap-1 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <Attribution />
        <p className="text-meta text-ink-2">Public on-chain data. Not financial advice.</p>
      </footer>
    </Stage>
  );
}
