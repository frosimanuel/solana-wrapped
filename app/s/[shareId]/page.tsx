import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Attribution } from "@/components/landing/Attribution";
import { Button } from "@/components/ui/button";
import { loadSharePayload } from "@/lib/card/load";
import { xPostText } from "@/lib/card/copy";
import { buildCardModel, shareDescription, type CardModel } from "@/lib/card/model";
import { cardScreenPath, shareOgImagePath, sharePosterPath } from "@/lib/card/paths";
import { retentionCopy } from "@/lib/card/retention";
import { SharePoster } from "@/components/slides/SharePoster";
import { fontVariables } from "@/lib/slides/fonts";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { FIELDS } from "@/lib/design/fields";
import "@/components/landing/night-controls.css";
import { BRAND_NAME } from "@/lib/content/brand";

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
  const description = shareDescription(model);
  // Wave 2: the unfurl under the card reads as the Post on X sentence ("Sold MIHAO 5 days before it went 12x. $9,672
  // left behind. What did you leave?"), built only from strings on the card; the page's own description stays.
  const unfurl = xPostText(model);
  return {
    title,
    description,
    openGraph: { title, description: unfurl, type: "website" },
    twitter: { card: "summary_large_image", title, description: unfurl },
  };
}

/** The page's field. Its `dark` flag sets the `dark` scope, as the Stage does, so the CoinGecko mark picks its white file. */
const FIELD = "lime";
const SCOPE = FIELDS[FIELD].dark ? "dark" : "";

const EXPLAINER_TAIL = "of one Solana wallet's trading: what it sold, what it missed, what died.";

/** A cut report covers January 1 to the cut day, so its page names that stretch, never "a year" (fourth lead). */
function explainerFor(isCut: boolean, period: string): string {
  return isCut ? `${period} ${EXPLAINER_TAIL}` : `A year ${EXPLAINER_TAIL}`;
}
const OWN_COPY = "Paste any Solana address to see your own. No wallet connection needed.";
/**
 * W1.4: the receipt block lives on the deck's card screen; this page only points there. The deck, not the file itself,
 * because a share link lives 90 days and the cached report 7: the deck rebuilds an expired report, the file route cannot.
 */
const RECEIPT_LINE = "This year also comes as a file, every number with its source.";

export default async function SharePage({ params }: PageProps): Promise<React.JSX.Element> {
  const { shareId } = await params;
  const payload = await loadSharePayload(shareId);
  // Unknown or expired: the segment not-found.tsx renders the gone state with HTTP 404.
  if (payload === null) notFound();
  const model = buildCardModel(payload);
  const imageSrc = shareOgImagePath(shareId);
  const posterSrc = sharePosterPath(shareId);

  return (
    <main
      id="main"
      data-field={FIELD}
      className={`${fontVariables} ${SCOPE} field flex min-h-dvh w-full flex-1 flex-col`}
      style={{ background: "var(--field)", color: "var(--ink)" }}
    >
      <div data-night-controls="" className="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-10 px-6 py-8 lg:max-w-[960px] md:px-12" style={{ position: "relative", zIndex: 1 }}>
        {/* R4-13: on phones the portrait poster fills the first screen, so the action also sits in the top row. */}
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="type-tag w-fit hover:underline hover:underline-offset-4">
            {BRAND_NAME}
          </Link>
          <Button asChild size="sm" className="w-fit md:hidden" data-slot="share-top-cta">
            <Link href="/">Make yours</Link>
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          <h1 className="type-display-word">{model.archetype ?? titleFor(model)}</h1>
          <p className="type-body max-w-[56ch]">{explainerFor(payload.truncatedAt !== undefined, model.period)}</p>
        </div>

        <SharePoster src={imageSrc} portraitSrc={posterSrc} alt={model.alt}>
          <div className="flex flex-col gap-6">
            <p className="type-body">{OWN_COPY}</p>
            <Button asChild className="w-fit">
              <Link href="/">Make yours</Link>
            </Button>
            <Button asChild variant="link" size="default" className="w-fit">
              <Link href={EXAMPLE_WALLET_HREF}>See a demo</Link>
            </Button>
            <p data-slot="share-receipt" className="type-body max-w-[56ch]">
              {RECEIPT_LINE}{" "}
              <Link href={cardScreenPath(payload.address)} className="underline underline-offset-4">
                Get the receipt
              </Link>
            </p>
            <p data-slot="share-privacy" className="type-footer max-w-[56ch] opacity-80">
              {retentionCopy()}
            </p>
          </div>
        </SharePoster>

        <footer className="mt-auto" style={{ position: "relative", zIndex: 2 }}>
          <Attribution />
        </footer>
      </div>
    </main>
  );
}
