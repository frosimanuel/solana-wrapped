import Image from "next/image";
import Link from "next/link";
import { asStyle } from "@/components/landing/beat-style";
import { servedDemoPersonas, servedDemoWallets } from "@/components/landing/demo-wallets";
import { SampleLine } from "@/components/landing/SampleLine";
import { LandingForm } from "@/components/slides/LandingForm";
import { Comet, RingStack, Scribble } from "@/components/kit";
import { Stage } from "@/components/stage/Stage";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { BEATS } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { Attribution } from "./Attribution";
import "./landing.css";
import "./night-controls.css";

const B = BEATS.landing;

/**
 * The landing screen on the night field (wrapped-direction.md section 8). Setup: "Your Solana year" as an Anton strip
 * that crosses once and parks cropped, with the comet drawing on behind it. Reveal: the paste field, connect, the demo
 * chips and the sample line. Loop: the ring stack turns slowly (lilac) and the scribble boils under "year". The
 * shapes sit behind the text at reduced opacity so ink on them keeps its contrast. The attribution is there from the
 * first frame and is never staged.
 */
export function Landing(): React.JSX.Element {
  const demoWallets = servedDemoWallets();
  const personas = servedDemoPersonas(process.env, demoWallets);
  const demoLabels = Object.fromEntries(Object.entries(personas).map(([address, persona]) => [address, persona.title]));
  return (
    <Stage field="night">
      <div
        data-slot="landing-scroll"
        data-night-controls=""
        className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-6 pt-4 [container-type:inline-size]"
      >
        <span data-slot="landing-comet" aria-hidden="true" className="absolute top-16 -left-4 z-0">
          <Comet width={460} seed={4} angle={-14} color="var(--accent)" />
        </span>
        <span data-slot="landing-rings" aria-hidden="true" className="absolute top-72 right-0 z-0">
          <RingStack size={340} seed={7} color="var(--accent)" highlightColor="var(--accent-2)" />
        </span>

        <header data-m="fade" style={asStyle(atStyle(0, B.navFadeMs))} className="relative z-10">
          <Nav aria-label="Solana Wrapped">
            <NavList>
              <NavItem>
                <NavLink href="/" className="type-tag">
                  Solana Wrapped
                </NavLink>
              </NavItem>
              <NavItem>
                <span className="type-tag opacity-80">The 2026 edition</span>
              </NavItem>
            </NavList>
          </Nav>
        </header>

        <main id="main" data-slot="landing-main" className="relative z-10 flex flex-1 flex-col gap-3 pt-5">
          <h1 data-slot="landing-marquee" className="-mx-6 overflow-hidden px-6 pb-2">
            <span
              data-slot="landing-marquee-text"
              style={{ fontSize: "clamp(40px, 14.6cqi, 62px)" }}
              className="type-display-word block leading-[0.9] whitespace-nowrap"
            >
              Your Solana{" "}
              <span className="relative inline-block">
                year
                <span aria-hidden="true" className="absolute inset-x-0 -bottom-2 block h-4 text-[color:var(--accent-2)]">
                  <Scribble width="100%" height="100%" seed={3} color="currentColor" strokeWidth={5} />
                </span>
              </span>
            </span>
          </h1>
          <div data-m="rise" style={asStyle(atStyle(B.subStartMs))} className="flex items-start justify-between gap-4">
            <p className="type-sentence max-w-[28ch] text-balance">
              The sale you made too early, the tokens that died, and what it all came to.
            </p>
            {/* One persona still above the fold (240x360 source, transparent ground: scripts/art/make-landing-poster.sh,
                R4-11). Width and height are fixed, so nothing shifts. */}
            <Image
              src="/card-art/persona/landing-poster.webp"
              alt=""
              width={240}
              height={360}
              sizes="80px"
              priority
              data-slot="landing-poster"
              className="relative z-10 -mt-1 h-auto w-20 shrink-0"
            />
          </div>
          <div data-slot="landing-form" data-m="rise" style={asStyle(atStyle(B.formStartMs))} className="w-full max-w-[480px]">
            <LandingForm demoWallets={demoWallets} demoLabels={demoLabels} />
          </div>
          <Link href="/vs" data-slot="landing-versus" className="type-tag self-start underline underline-offset-4">
            Or go head to head with a friend
          </Link>
          <SampleLine />
        </main>
      </div>
      <footer
        data-slot="landing-footer"
        className="relative z-10 flex shrink-0 flex-col gap-1 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <Attribution />
        <p className="type-footer">Public on-chain data. Not financial advice.</p>
      </footer>
    </Stage>
  );
}
