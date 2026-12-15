import Image from "next/image";
import Link from "next/link";
import { servedDemoPool } from "@/components/landing/demo-wallets";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { SampleLine } from "@/components/landing/SampleLine";
import { LANDING_HEADLINE, LANDING_KICKER, LANDING_SUBLINE } from "@/components/landing/subline";
import { SurpriseMe } from "@/components/landing/SurpriseMe";
import { LandingForm } from "@/components/slides/LandingForm";
import { Comet, RingStack, Scribble } from "@/components/kit";
import { Stage } from "@/components/stage/Stage";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { Attribution } from "./Attribution";
import { DiscoveryLinks, FooterDiscoveryLinks } from "./DiscoveryLinks";
import { UtilitySection } from "./UtilitySection";
import "./landing.css";
import "./night-controls.css";
import { BRAND_NAME } from "@/lib/content/brand";

/** The headline's last two words carry the scribble underline ("it yours."). Split from the one constant, never retyped. */
const HEADLINE_WORDS = LANDING_HEADLINE.split(" ");
const HEADLINE_LEAD = HEADLINE_WORDS.slice(0, -2).join(" ");
const HEADLINE_TAIL = HEADLINE_WORDS.slice(-2).join(" ");

export function Landing(): React.JSX.Element {
  const demoPool = servedDemoPool();
  const hasPool = demoPool.length > 0;
  const exampleServed = demoPool.some((pick) => pick.address === EXAMPLE_WALLET_ADDRESS);
  return (
    <Stage field="night">
      <div
        data-slot="landing-scroll"
        data-night-controls=""
        className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-6 pt-4 [container-type:inline-size]"
      >
        <span data-slot="landing-comet" aria-hidden="true" className="absolute top-16 -left-4 z-0">
          <Comet settled width={460} seed={4} angle={-14} color="var(--accent)" />
        </span>
        <span data-slot="landing-rings" aria-hidden="true" className="absolute top-72 right-0 z-0">
          <RingStack settled size={340} seed={7} color="var(--accent)" highlightColor="var(--accent-2)" />
        </span>

        <header className="relative z-10">
          <Nav aria-label={BRAND_NAME}>
            <NavList>
              <NavItem>
                <NavLink href="/" className="type-tag">
                  {BRAND_NAME}
                </NavLink>
              </NavItem>
              <NavItem>
                <span className="type-tag opacity-80">The 2026 edition</span>
              </NavItem>
            </NavList>
          </Nav>
        </header>

        <main id="main" data-slot="landing-main" className="relative z-10 flex min-h-full flex-1 flex-col gap-3 pt-5">
          <p data-slot="landing-kicker" className="type-tag">
            {LANDING_KICKER}
          </p>
          <h1 data-slot="landing-marquee" className="-mx-6 overflow-hidden px-6 pb-2">
            <span
              data-slot="landing-marquee-text"
              style={{ fontSize: "clamp(34px, 10.6cqi, 50px)" }}
              className="type-display-word block leading-[0.95] text-balance"
            >
              {HEADLINE_LEAD}{" "}
              <span className="relative inline-block">
                {HEADLINE_TAIL}
                <span aria-hidden="true" data-slot="landing-underline" className="absolute inset-x-0 -bottom-2 block h-4 text-[color:var(--accent-2)]">
                  <Scribble settled width="100%" height="100%" seed={3} color="currentColor" strokeWidth={5} />
                </span>
              </span>
            </span>
          </h1>
          <div className="flex items-start justify-between gap-4">
            <p data-slot="landing-subline" className="type-sentence max-w-[28ch] text-balance">
              {LANDING_SUBLINE}
            </p>
            {/* One persona still above the fold (240x360 source, transparent ground: scripts/art/make-landing-poster.sh,
                R4-11). Width and height are fixed, so nothing shifts. */}
            <Image
              src="/card-art/persona/landing-poster.webp"
              alt=""
              width={240}
              height={360}
              sizes="80px"
              data-slot="landing-poster"
              className="relative z-10 -mt-1 h-auto w-20 shrink-0"
            />
          </div>
          <div data-slot="landing-form" className="w-full max-w-[480px]">
            <LandingForm />
          </div>
          <SampleLine pool={demoPool} />
          {/* The second thing to do: head to head, then "Surprise me" exactly as it was. Both open baked pages only, so the
              row needs the served pool; no pool, no row. */}
          {hasPool ? (
            <nav aria-label="Other ways in" data-slot="landing-secondary" className="grid w-full max-w-[480px] grid-cols-2 gap-2">
              <Link
                href="/vs"
                aria-label="Head to head: you vs a friend"
                data-slot="landing-versus"
                className="type-footer flex min-h-11 w-full flex-col justify-center gap-0.5 border-2 border-ink px-3 py-1.5 hover:underline hover:underline-offset-4"
              >
                <span className="type-tag">Head to head</span>
                <span>You vs a friend</span>
              </Link>
              <SurpriseMe pool={demoPool} />
            </nav>
          ) : null}
          <DiscoveryLinks exampleServed={exampleServed} />
        </main>
        {/* Below the fold (wave 3): `landing-main` is at least the column's height, so this starts past the first screen. */}
        <UtilitySection pool={demoPool} />
      </div>
      <footer
        data-slot="landing-footer"
        className="relative z-10 flex shrink-0 flex-col gap-1 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <Attribution />
          <FooterDiscoveryLinks />
        </div>
        <p className="type-footer">Public on-chain data. Not financial advice.</p>
      </footer>
    </Stage>
  );
}
