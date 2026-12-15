import type { Metadata } from "next";
import Link from "next/link";
import { Attribution } from "@/components/landing/Attribution";
import "@/components/landing/night-controls.css";
import "@/components/why/why.css";
import { Stage } from "@/components/stage/Stage";
import { resolveSiteUrl } from "@/lib/site-url";
import { fontVariables } from "@/lib/slides/fonts";
import {
  WHY_APIS,
  WHY_APIS_HEADING,
  WHY_APIS_PULL,
  WHY_CONTRAST,
  WHY_CONTRAST_HEADING,
  WHY_CONTRAST_OURS_LABEL,
  WHY_CONTRAST_TYPICAL_LABEL,
  WHY_CTA,
  WHY_DESCRIPTION,
  WHY_EXAMPLE_SOURCE,
  WHY_EXAMPLES_HEADING,
  WHY_EXPORT_HREF,
  WHY_EXPORT_LABEL,
  WHY_EXPORT_LIVE,
  WHY_HEADLINE,
  WHY_KICKER,
  WHY_SECONDARY_LINKS,
  WHY_STEPS,
  WHY_STEPS_HEADING,
  WHY_SUBLINE,
  WHY_TAKE_OUT_HEADING,
  WHY_TAKE_OUT_NOTE,
  WHY_TITLE,
  whyExamples,
  whyTakeOut,
} from "@/lib/why/content";
import { BRAND_NAME } from "@/lib/content/brand";

export const metadata: Metadata = {
  title: WHY_TITLE,
  description: WHY_DESCRIPTION,
};

/** Section heading: the product's mono tag, one size, over a thin rule (why.css). */
function SectionHeading({ id, children }: { readonly id: string; readonly children: string }): React.JSX.Element {
  return (
    <h2 id={id} className="type-tag opacity-80">
      {children}
    </h2>
  );
}

/**
 * `/why`, the brand page: one quiet column on the night field. What it does, how it differs from a 2026 Wrapped, how
 * we know (both APIs), what you take out, two real wallets, one way in. Words come from lib/why/content.ts; the two
 * wallet lines are their baked reports' card moments, never typed figures.
 */
export default function WhyPage(): React.JSX.Element {
  const examples = whyExamples();
  const takeOut = whyTakeOut(resolveSiteUrl(process.env).origin);
  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col font-sans`}>
      <Stage field="night" frame="sheet">
        <div
          data-night-controls=""
          data-slot="why"
          className="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-4 pt-6 pb-10 sm:px-6 md:pt-14"
        >
          <div className="mx-auto flex w-full max-w-[600px] flex-col gap-12">
            <header className="flex flex-col gap-6">
              <Link href="/" className="type-tag self-start underline-offset-4 hover:underline">
                {BRAND_NAME}
              </Link>
              <div className="flex flex-col gap-3">
                <p data-slot="why-kicker" className="type-tag text-[color:var(--accent-2)]">
                  {WHY_KICKER}
                </p>
                <h1 data-slot="why-headline" className="type-headline text-balance">
                  {WHY_HEADLINE}
                </h1>
                <p data-slot="why-subline" className="type-sentence max-w-[46ch] text-pretty opacity-90">
                  {WHY_SUBLINE}
                </p>
              </div>
            </header>

            <section aria-labelledby="why-steps" data-slot="why-steps" className="why-section flex flex-col gap-4">
              <SectionHeading id="why-steps">{WHY_STEPS_HEADING}</SectionHeading>
              <ol className="flex flex-col gap-3">
                {WHY_STEPS.map((step, i) => (
                  <li key={step.lead} className="type-body flex gap-3">
                    <span aria-hidden="true" className="type-tag w-4 shrink-0 pt-1.5 opacity-70">
                      {i + 1}
                    </span>
                    <span>
                      <strong className="font-semibold">{step.lead}</strong>
                      {step.rest}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="why-contrast" data-slot="why-contrast" className="why-section flex flex-col gap-4">
              <SectionHeading id="why-contrast">{WHY_CONTRAST_HEADING}</SectionHeading>
              <table className="why-table w-full table-fixed">
                <thead>
                  <tr>
                    <th scope="col" className="type-tag w-[38%] opacity-70">
                      {WHY_CONTRAST_TYPICAL_LABEL}
                    </th>
                    <th scope="col" className="type-tag text-[color:var(--accent-2)]">
                      {WHY_CONTRAST_OURS_LABEL}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {WHY_CONTRAST.map((row) => (
                    <tr key={row.typical}>
                      <td className="type-body opacity-70">{row.typical}</td>
                      <td className="type-body font-semibold">{row.ours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section aria-labelledby="why-apis" data-slot="why-apis" className="why-section flex flex-col gap-4">
              <SectionHeading id="why-apis">{WHY_APIS_HEADING}</SectionHeading>
              {WHY_APIS.map((line) => (
                <p key={line.name} className="type-body">
                  <strong className="font-semibold">{line.name}</strong>
                  {line.rest}
                </p>
              ))}
              <p data-slot="why-apis-pull" className="type-sentence font-semibold text-balance">
                {WHY_APIS_PULL}
              </p>
            </section>

            <section aria-labelledby="why-export" data-slot="why-export" className="why-section flex flex-col gap-4">
              <SectionHeading id="why-export">{WHY_TAKE_OUT_HEADING}</SectionHeading>
              <dl className="flex flex-col gap-4">
                {takeOut.map((item) => (
                  <div key={item.name} data-slot="why-takeout" className="flex flex-col gap-1">
                    <dt className="type-body">
                      <strong className="font-semibold">{item.name}</strong>
                      {item.format === null ? null : <span className="opacity-80"> · {item.format}</span>}
                    </dt>
                    <dd className="type-body opacity-90">{item.contains}</dd>
                    <dd>
                      <code className="why-code type-footer">{item.where}</code>
                    </dd>
                  </div>
                ))}
              </dl>
              <p data-slot="why-takeout-note" className="type-footer opacity-80">
                {WHY_TAKE_OUT_NOTE}
              </p>
              {WHY_EXPORT_LIVE ? (
                <Link href={WHY_EXPORT_HREF} data-slot="why-export-link" className="why-link type-tag self-start">
                  {WHY_EXPORT_LABEL} <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </section>

            {examples.length > 0 ? (
              <section aria-labelledby="why-examples" data-slot="why-examples" className="why-section flex flex-col gap-4">
                <SectionHeading id="why-examples">{WHY_EXAMPLES_HEADING}</SectionHeading>
                <ul className="flex flex-col gap-6">
                  {examples.map((example) => (
                    <li key={example.href} data-slot="why-example" className="why-example flex flex-col gap-2 pl-3">
                      <span className="type-tag opacity-80">{example.shortAddress}</span>
                      <Link href={example.href} title={example.title} className="why-example-line type-sentence text-pretty">
                        {example.lead}
                        {example.punch === "" ? null : <strong className="font-semibold"> {example.punch}</strong>}{" "}
                        <span aria-hidden="true">→</span>
                      </Link>
                      {example.field === null ? null : (
                        <p data-slot="why-example-field" className="type-footer opacity-80">
                          <code className="why-code">{example.field}</code> · {WHY_EXAMPLE_SOURCE}
                        </p>
                      )}
                      <span className="type-footer flex flex-wrap gap-x-4">
                        <Link href={example.href} className="why-link">
                          Open the deck <span aria-hidden="true">→</span>
                        </Link>
                        <Link href={example.receiptHref} className="why-link">
                          Open the receipt <span aria-hidden="true">→</span>
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <nav aria-label="Get started" data-slot="why-actions" className="why-section flex flex-col gap-5">
              <Link href={WHY_CTA.href} data-slot="why-cta" className="why-cta self-start">
                {WHY_CTA.label} <span aria-hidden="true">→</span>
              </Link>
              <ul className="type-tag flex flex-wrap gap-x-5 gap-y-2">
                {WHY_SECONDARY_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="why-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <footer data-slot="why-footer" className="flex flex-col gap-2 pt-2">
              <Attribution />
              <p className="type-footer opacity-80">Public on-chain data. Not financial advice.</p>
            </footer>
          </div>
        </div>
      </Stage>
    </main>
  );
}
