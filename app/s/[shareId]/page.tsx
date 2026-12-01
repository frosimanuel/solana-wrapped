import type { Metadata } from "next";
import Link from "next/link";
import { AttributionLink } from "@/components/slides/AttributionLink";
import { loadSharePayload } from "@/lib/card/load";
import { buildCardModel, type CardModel } from "@/lib/card/model";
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

const LINK_CLASS =
  "inline-flex min-h-12 items-center justify-center rounded-button bg-text px-5 font-semibold text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export default async function SharePage({ params }: PageProps): Promise<React.JSX.Element> {
  const { shareId } = await params;
  const payload = await loadSharePayload(shareId);
  const model = payload === null ? null : buildCardModel(payload);

  return (
    <main id="main" className={`${fontVariables} mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-12 font-sans`}>
      {model === null ? (
        <section className="flex flex-col gap-2">
          <h1 className="font-display text-lg">We could not find that card</h1>
          <p className="text-md text-text-2">The link may be old or mistyped. Nothing was stored about you.</p>
        </section>
      ) : (
        <article aria-label={model.alt} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
          <p className="text-xs text-text-2">{model.label}</p>
          <h1 className="font-display text-3xl">{model.headline}</h1>
          <ul className="flex flex-col gap-1 text-md text-text-2">
            {model.lines.map((line) => (
              <li key={line.text}>{line.text}</li>
            ))}
          </ul>
          {model.tokens.length > 0 ? (
            <ul className="flex flex-wrap gap-2 text-sm text-text-2">
              {model.tokens.map((token) => (
                <li key={token} className="rounded-chip bg-surface-2 px-3 py-1">
                  {token}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="font-mono text-xs text-text-2">
            {model.handle} · {model.year}
          </p>
        </article>
      )}
      <Link href="/" className={LINK_CLASS}>
        Make yours
      </Link>
      <div className="flex justify-center">
        <AttributionLink />
      </div>
    </main>
  );
}
