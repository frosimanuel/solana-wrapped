import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Attribution } from "@/components/landing/Attribution";
import { Button } from "@/components/ui/button";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { loadSharePayload } from "@/lib/card/load";
import { buildCardModel, type CardModel } from "@/lib/card/model";
import { retentionCopy } from "@/lib/card/retention";
import { ShareTurn } from "@/components/slides/ShareTurn";
import { BEATS, EASE } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { fontVariables } from "@/lib/slides/fonts";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

interface PageProps {
  readonly params: Promise<{ shareId: string }>;
}

function titleFor(model: CardModel): string {
  if (model.kind === "generic") return "A Solana year, wrapped";
  return `${model.handle}'s Solana year, wrapped`;
}

/** The og:image comes from the opengraph-image file next to this page (file convention). */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { shareId } = await params;
  const payload = await loadSharePayload(shareId);
  if (payload === null) {
    return { title: "A Solana year, wrapped", robots: { index: false } };
  }
  const model = buildCardModel(payload);
  const title = titleFor(model);
  const description = `${model.headline} ${model.label}`.trim();
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

const EXPLAINER = "A year of one Solana wallet's trading: what it sold, what it missed, what died.";
const OWN_COPY = "Paste any Solana address to see your own. No wallet connection needed.";

export default async function SharePage({ params }: PageProps): Promise<React.JSX.Element> {
  const { shareId } = await params;
  const payload = await loadSharePayload(shareId);
  // Unknown or expired: the segment not-found.tsx renders the gone state with HTTP 404.
  if (payload === null) notFound();
  const model = buildCardModel(payload);
  const imageSrc = `/s/${encodeURIComponent(shareId)}/opengraph-image`;

  return (
    <main id="main" className={`${fontVariables} mx-auto flex w-full max-w-[640px] lg:max-w-[960px] flex-1 flex-col gap-12 px-6 py-8 font-sans md:px-12`}>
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
        <h1 className="text-headline font-extrabold">{titleFor(model)}</h1>
        <p className="text-body">{EXPLAINER}</p>
      </div>

      <ShareTurn src={imageSrc} alt={model.alt}>
        <div className="flex flex-col gap-6">
          <p className="text-body">{OWN_COPY}</p>
          <div className="card-stage w-fit" style={{ ...atStyle(BEATS.share.makeYoursStartMs, BEATS.share.fadeMs), "--card-ease": EASE.out } as React.CSSProperties}>
            <Button asChild className="w-fit">
              <Link href="/">Make yours</Link>
            </Button>
          </div>
          <div className="card-stage w-fit" style={{ ...atStyle(BEATS.share.demoStartMs, BEATS.share.fadeMs), "--card-ease": EASE.out } as React.CSSProperties}>
            <Button asChild variant="link" size="default" className="w-fit">
              <Link href={EXAMPLE_WALLET_HREF}>See a demo</Link>
            </Button>
          </div>
          <p className="max-w-[56ch] text-meta text-ink-2">{retentionCopy()}</p>
        </div>
      </ShareTurn>

      <footer className="mt-auto">
        <Attribution />
      </footer>
    </main>
  );
}
