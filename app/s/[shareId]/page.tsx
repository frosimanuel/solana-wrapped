import type { Metadata } from "next";
import Link from "next/link";
import { Attribution } from "@/components/landing/Attribution";
import { Button } from "@/components/ui/button";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { loadSharePayload } from "@/lib/card/load";
import { buildCardModel, type CardModel } from "@/lib/card/model";
import { SHARE_DAYS, retentionCopy } from "@/lib/card/retention";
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
const GONE_COPY = `The link may be mistyped, or it is older than ${SHARE_DAYS} days. Share links last ${SHARE_DAYS} days, then they are deleted.`;

export default async function SharePage({ params }: PageProps): Promise<React.JSX.Element> {
  const { shareId } = await params;
  const payload = await loadSharePayload(shareId);
  const model = payload === null ? null : buildCardModel(payload);
  const imageSrc = `/s/${encodeURIComponent(shareId)}/opengraph-image`;
  const heading = model === null ? "That card is gone." : titleFor(model);
  const lead = model === null ? GONE_COPY : EXPLAINER;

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
        <h1 className="text-headline font-extrabold">{heading}</h1>
        <p className="text-body">{lead}</p>
      </div>

      {model === null ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- dynamic og route, next/image adds nothing
        <img src={imageSrc} alt={model.alt} width={1200} height={630} className="h-auto w-full" />
      )}

      <div className="flex flex-col gap-6">
        {model === null ? null : <p className="text-body">{OWN_COPY}</p>}
        <Button asChild className="w-fit">
          <Link href="/">Make yours</Link>
        </Button>
        <Button asChild variant="link" size="default" className="w-fit">
          <Link href={EXAMPLE_WALLET_HREF}>See a demo</Link>
        </Button>
        {model === null ? null : <p className="max-w-[56ch] text-meta text-ink-2">{retentionCopy()}</p>}
      </div>

      <footer className="mt-auto">
        <Attribution />
      </footer>
    </main>
  );
}
