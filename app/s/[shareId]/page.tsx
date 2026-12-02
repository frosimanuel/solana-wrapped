import type { Metadata } from "next";
import Link from "next/link";
import { Attribution } from "@/components/landing/Attribution";
import { loadSharePayload } from "@/lib/card/load";
import { buildCardModel, type CardModel } from "@/lib/card/model";
import { SHARE_DAYS, retentionCopy } from "@/lib/card/retention";
import { fontVariables } from "@/lib/slides/fonts";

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

const LABEL = "text-label font-semibold uppercase text-ink-2";
const SECTION = "flex flex-col gap-4 border-t border-rule pt-4";
const WORD_LINK =
  "w-fit text-body font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

interface SectionProps {
  readonly label: string;
  readonly children: React.ReactNode;
}

function Section({ label, children }: SectionProps): React.JSX.Element {
  return (
    <section className={SECTION}>
      <h2 className={LABEL}>{label}</h2>
      {children}
    </section>
  );
}

export default async function SharePage({ params }: PageProps): Promise<React.JSX.Element> {
  const { shareId } = await params;
  const payload = await loadSharePayload(shareId);
  const model = payload === null ? null : buildCardModel(payload);
  const imageSrc = `/s/${encodeURIComponent(shareId)}/opengraph-image`;

  return (
    <main id="main" className={`${fontVariables} mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-16 px-6 py-8 font-sans md:px-12`}>
      <header className="flex flex-col gap-4 border-b border-rule pb-4">
        <p className={LABEL}>Solana Wrapped</p>
        {model === null ? (
          <h1 className="text-headline font-extrabold">We could not find that card</h1>
        ) : (
          <h1 className="text-headline font-extrabold">{titleFor(model)}</h1>
        )}
      </header>

      {model === null ? (
        <Section label="What happened">
          <p className="text-body">The link may be old or mistyped. Share links work for {SHARE_DAYS} days.</p>
        </Section>
      ) : (
        <Section label="The card">
          {/* eslint-disable-next-line @next/next/no-img-element -- dynamic og route, next/image adds nothing */}
          <img src={imageSrc} alt={model.alt} width={1200} height={630} className="h-auto w-full" />
          {payload === null ? null : (
            <Link href={`/w/${encodeURIComponent(payload.address)}`} className={WORD_LINK}>
              Open the full report
            </Link>
          )}
        </Section>
      )}

      <Section label="Make your own">
        <p className="text-body">Paste any Solana wallet and see its year in about a minute. No wallet connection needed.</p>
        <Link href="/" className={WORD_LINK}>
          See your year
        </Link>
      </Section>

      <Section label="How long this lasts">
        <p className="text-meta text-ink-2">{retentionCopy()}</p>
      </Section>

      <footer className="mt-auto border-t border-rule pt-4">
        <Attribution />
      </footer>
    </main>
  );
}
