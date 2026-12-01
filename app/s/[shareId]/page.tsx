import type { Metadata } from "next";
import { Attribution } from "@/components/Attribution";
import { fontVariables } from "@/lib/slides/fonts";
import { fetchShare } from "@/lib/slides/share-client";

export const metadata: Metadata = { title: "A Solana year, wrapped" };

// TODO(wiring lane): add generateMetadata with the og:image from the share-card route once it exists.
export default async function SharePage({ params }: { readonly params: Promise<{ shareId: string }> }): Promise<React.JSX.Element> {
  const { shareId } = await params;
  const result = await fetchShare(shareId);

  return (
    <main id="main" className={`${fontVariables} mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 py-12 font-sans`}>
      {result.status === "ok" ? (
        <article className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
          <h1 className="font-display text-lg">{result.payload.moment}</h1>
          <ul className="flex flex-wrap gap-2 text-sm text-text-2">
            {result.payload.stats.map((stat) => (
              <li key={stat} className="rounded-chip bg-surface-2 px-3 py-1">
                {stat}
              </li>
            ))}
          </ul>
          <p className="font-mono text-xs text-text-2">
            {result.payload.shortAddress} · {result.payload.period}
          </p>
        </article>
      ) : (
        <section className="flex flex-col gap-2">
          <h1 className="font-display text-lg">{result.status === "not-found" ? "We could not find that card" : "We could not load that card"}</h1>
          <p className="text-md text-text-2">The link may be old or mistyped. Nothing was stored about you.</p>
        </section>
      )}
      <Attribution />
    </main>
  );
}
