import { notFound } from "next/navigation";
import { FIELDS, LOGO_SRC, UNIFIED_FIELDS } from "@/lib/design/fields";
import { heroFit } from "@/lib/design/tokens";

// Dev-only specimen of the unified Wrapped type scale and the six fields (wrapped-direction.md, Dec 4 amendment).
// 404 in production.
const names = UNIFIED_FIELDS;
const heroSamples = ["14", "12", "$2,085", "$65,036", "+1,234.5%"] as const;

export default function TypeSpecimenPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main>
      {names.map((name) => {
        const spec = FIELDS[name];
        return (
          <section key={name} data-field={name} className="field w-full overflow-hidden px-6 py-10">
            <div className="relative z-[1] mx-auto flex max-w-[640px] flex-col gap-6">
              <p className="type-tag">{name} / {spec.field} / ink {spec.ink}</p>
              <p className="type-tag">24 px margin at 375</p>
              <div style={{ containerType: "inline-size" }} className="flex flex-col gap-3">
                {heroSamples.map((text) => (
                  <p key={text} className="type-hero" style={{ ["--hero-chars" as string]: text.length }}>
                    {text}
                  </p>
                ))}
              </div>
              <p className="type-display-word">The graveyard</p>
              <h2 className="type-headline">Your best trade beat your worst by a lot</h2>
              <p className="type-sentence">You bought early and held through two long winters.</p>
              <ol className="flex flex-col">
                <li className="type-row flex items-baseline gap-4 py-3">
                  <span className="type-row-num">1</span>
                  <span>WIF</span>
                </li>
                <li className="type-row flex items-baseline gap-4 py-3">
                  <span className="type-row-num">2</span>
                  <span>BONK</span>
                </li>
              </ol>
              <p className="type-body">Body copy never goes under 14 px.</p>
              <p className="type-footer">Footer: Space Mono 12 px, never under 11.</p>
              <p className="type-footer">margin 24 px · sentence 17 · tag and footer 11</p>
              <p className="type-footer">heroFit(7) = {heroFit(7)}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- svg lockup, never recolored */}
              <img src={LOGO_SRC[spec.logo]} alt="Powered by CoinGecko API" height={28} style={{ height: 28, width: "auto", alignSelf: "flex-start" }} />
            </div>
          </section>
        );
      })}
    </main>
  );
}
