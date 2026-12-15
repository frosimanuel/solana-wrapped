import { Attribution } from "@/components/landing/Attribution";
import { asStyle } from "@/components/landing/beat-style";
import { amountAnchorId } from "@/lib/receipt/anchor";
import { settleDelays, atStyle } from "@/lib/motion/delays";
import { DEFAULT_LOCALE, receiptStrings, sectionLabel, type Locale, type ReceiptStrings } from "@/lib/receipt/i18n";
import { buildPrompt } from "@/lib/receipt/prompt";
import { resolveSiteUrl } from "@/lib/site-url";
import type { Receipt, ReceiptAmount, ReceiptSection, ReceiptSeries } from "@/lib/receipt/types";
import { CopyPromptButton } from "./CopyPromptButton";
import { CoverageBlock, CoverageLimits } from "./CoverageBlock";
import { DataSourcesBlock } from "./DataSourcesBlock";
import type { DataSourceRow } from "@/lib/receipt/data-sources";
import { McpSnippet } from "./McpSnippet";
import { Stamp } from "./Stamp";
import { TableScroll } from "./TableScroll";
import { amountLabel, amountText, methodTag, seriesValueText, shortAddress, windowInWords } from "./receipt-format";
import "./receipt.css";

/** Entrance stagger: 40 ms a step, four steps at most, each block rising over the deck's 320 ms `rise` (motion.css). */
const STAGGER_MS = 40;
const STAGGER_STEPS = 4;
const RISE_MS = 320;

interface Line {
  readonly key: string;
  readonly label: string;
  /** Set on a line whose label is the deck's English prose while the page is in another language. */
  readonly lang?: string;
  readonly path?: string;
  readonly value: string;
}

function heroLine(section: ReceiptSection, proseLang: string | undefined): Line | null {
  if (section.hero === null) return null;
  const unit = section.hero.unit === undefined ? "" : ` ${section.hero.unit}`;
  return { key: "hero", label: section.hero.tag, value: `${section.hero.text}${unit}`, lang: proseLang };
}

function amountLine(a: ReceiptAmount, locale: Locale): Line {
  return { key: a.path, label: amountLabel(a), path: a.path, value: amountText(a, locale) };
}

function DefinitionList({ lines }: { readonly lines: readonly Line[] }): React.JSX.Element | null {
  if (lines.length === 0) return null;
  return (
    <dl className="receipt-lines">
      {lines.map((line) => (
        <div
          key={line.key}
          id={line.path === undefined ? undefined : amountAnchorId(line.path)}
          className="receipt-line"
          lang={line.lang}
        >
          <dt>
            {line.label}
            {line.path === undefined ? null : <code className="receipt-path">{line.path}</code>}
          </dt>
          <dd>{line.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MethodTags({
  section,
  t,
  proseLang,
}: {
  readonly section: ReceiptSection;
  readonly t: ReceiptStrings;
  readonly proseLang: string | undefined;
}): React.JSX.Element | null {
  const tags = [...new Set(section.provenance.entries.map(methodTag))];
  if (tags.length === 0) return null;
  return (
    <ul className="receipt-method" aria-label={t.page.methodLabel} lang={proseLang}>
      {tags.map((tag) => (
        <li key={tag}>{tag}</li>
      ))}
    </ul>
  );
}

function SectionBlock({
  section,
  amounts,
  delayMs,
  t,
  proseLang,
}: {
  readonly section: ReceiptSection;
  readonly amounts: readonly ReceiptAmount[];
  readonly delayMs: number;
  readonly t: ReceiptStrings;
  readonly proseLang: string | undefined;
}): React.JSX.Element {
  const hero = heroLine(section, proseLang);
  const lines = [...(hero === null ? [] : [hero]), ...amounts.map((a) => amountLine(a, t.lang))];
  const headingId = `receipt-${section.key}`;
  return (
    <section
      aria-labelledby={headingId}
      data-section={section.key}
      data-m="rise"
      style={asStyle(atStyle(delayMs, RISE_MS))}
      className="receipt-section"
    >
      <h2 id={headingId} className="receipt-h2">
        {sectionLabel(t, section.key, section.label)}
      </h2>
      <MethodTags section={section} t={t} proseLang={proseLang} />
      <p className="receipt-prose" lang={proseLang}>
        <strong>{section.headline}</strong> {section.subline}
      </p>
      {section.emptyText === null ? null : <p className="receipt-prose receipt-quiet" lang={proseLang}>{section.emptyText}</p>}
      <DefinitionList lines={lines} />
      {section.punchlines.length === 0 ? null : (
        <ul className="receipt-punchlines" lang={proseLang}>
          {section.punchlines.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <p className="receipt-source" lang={proseLang}>{section.source}</p>
      {section.provenance.notes.length === 0 ? null : (
        <ul className="receipt-notes" lang={proseLang}>
          {section.provenance.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SeriesTable({ series, t }: { readonly series: ReceiptSeries; readonly t: ReceiptStrings }): React.JSX.Element {
  const captionId = `receipt-table-${series.id}`;
  const valueHeader = t.page.seriesValueHeader[series.unit];
  return (
    <div className="receipt-table-block">
      <h3 className="receipt-h3">{series.label}</h3>
      <TableScroll labelledBy={captionId} rowsText={t.page.rowsHint(String(series.points.length))} scrollText={t.page.scrollInside}>
        <table className="receipt-table">
          <caption id={captionId}>
            {series.label}. {t.page.captionRows(String(series.points.length))} <code className="receipt-path">{series.path}</code>
          </caption>
          <thead>
            <tr>
              <th scope="col">{t.page.dateHeader}</th>
              <th scope="col">{valueHeader}</th>
            </tr>
          </thead>
          <tbody>
            {series.points.map(([date, value]) => (
              <tr key={date}>
                <th scope="row">
                  <time dateTime={date}>{date}</time>
                </th>
                <td>{seriesValueText(series.unit, value, t.lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </div>
  );
}

/** The page's own path in the other language: English is the bare path, Spanish adds `?lang=es`. */
function switchHref(address: string, locale: Locale): string {
  const path = `/w/${address}/receipt`;
  return locale === "en" ? `${path}?lang=es` : path;
}

/**
 * The receipt as one document page (W1.5): header with the stamp and coverage line, the deck's sections in deck order, the
 * two dated tables, the limits, then the prompt and the two downloads. Server-rendered; only the copy button is client code.
 * `locale` picks the page's words (lib/receipt/i18n.ts). The deck's own prose stays in English and is marked `lang="en"`
 * when the page is in another language, so a screen reader switches voice instead of reading English with Spanish rules.
 */
export function ReceiptDocument({
  receipt,
  locale = DEFAULT_LOCALE,
  siteOrigin = resolveSiteUrl(process.env).origin,
  dataSources = [],
}: {
  readonly receipt: Receipt;
  readonly locale?: Locale;
  /** Origin for the MCP command (the deployment's public URL, as in metadataBase). */
  readonly siteOrigin?: string;
  /** Which endpoint produced what for this wallet (lib/receipt/data-sources.ts). Empty hides the block. */
  readonly dataSources?: readonly DataSourceRow[];
}): React.JSX.Element {
  const t = receiptStrings(locale);
  const p = t.page;
  const proseLang = locale === DEFAULT_LOCALE ? undefined : DEFAULT_LOCALE;
  const otherLocale: Locale = locale === "en" ? "es" : "en";
  const windowText = windowInWords(receipt.window, locale);
  const prompt = buildPrompt(receipt, locale);
  const delays = settleDelays(receipt.sections.length + 1, STAGGER_MS, STAGGER_STEPS);
  const offDeck = receipt.amounts.filter((a) => a.section === null);
  const downloadBase = `/api/receipt/${receipt.address}`;
  const langQuery = locale === DEFAULT_LOCALE ? "" : `&lang=${locale}`;
  return (
    <article className="receipt-doc" data-slot="receipt-document">
      <header data-m="rise" style={asStyle(atStyle(0, RISE_MS))} className="receipt-header">
        <p className="type-tag receipt-eyebrow">{p.eyebrow}</p>
        <h1 className="receipt-h1">{p.title}</h1>
        <p className="receipt-meta">
          <span className="receipt-chip" title={receipt.address}>
            <span className="sr-only">{p.walletPrefix}</span>
            {shortAddress(receipt.address)}
          </span>
          <span>{windowText}</span>
        </p>
        <CoverageBlock receipt={receipt} locale={locale} />
        <Stamp receipt={receipt} locale={locale} />
        <p className="receipt-lang">
          <a href={switchHref(receipt.address, locale)} hrefLang={otherLocale} lang={otherLocale} data-slot="receipt-lang">
            {p.switchLabel}
          </a>
        </p>
        <aside className="receipt-ask" data-slot="receipt-ask" aria-label={p.askLink.replace(/\s*→$/, "")}>
          <p className="receipt-prose">{p.askBody}</p>
          <a href={`/w/${receipt.address}/ask`} className="receipt-ask-link" data-slot="receipt-ask-link">
            {p.askLink}
          </a>
        </aside>
        <a href={`/w/${receipt.address}/export`} className="receipt-ask-link" data-slot="receipt-export-link">
          {p.exportLink}
        </a>
      </header>

      {receipt.sections.map((section, i) => (
        <SectionBlock
          key={section.key}
          section={section}
          amounts={receipt.amounts.filter((a) => a.section === section.key)}
          delayMs={delays[i + 1] ?? 0}
          t={t}
          proseLang={proseLang}
        />
      ))}

      {offDeck.length === 0 ? null : (
        <section aria-labelledby="receipt-off-deck" data-section="off-deck" className="receipt-section">
          <h2 id="receipt-off-deck" className="receipt-h2">
            {p.offDeckHeading}
          </h2>
          <p className="receipt-prose receipt-quiet">{p.offDeckBody}</p>
          <DefinitionList lines={offDeck.map((a) => amountLine(a, locale))} />
        </section>
      )}

      {receipt.series.length === 0 ? null : (
        <section aria-labelledby="receipt-tables" data-section="tables" className="receipt-section">
          <h2 id="receipt-tables" className="receipt-h2">
            {p.tablesHeading}
          </h2>
          {receipt.series.map((s) => (
            <SeriesTable key={s.id} series={s} t={t} />
          ))}
        </section>
      )}

      <CoverageLimits receipt={receipt} locale={locale} />

      {dataSources.length === 0 ? null : <DataSourcesBlock rows={dataSources} locale={locale} />}

      <section aria-labelledby="receipt-take" data-section="take" className="receipt-section">
        <h2 id="receipt-take" className="receipt-h2">
          {p.takeHeading}
        </h2>
        <p className="receipt-prose">{p.takeBody}</p>
        <pre className="receipt-prompt" tabIndex={0} aria-label={p.promptLabel} data-slot="receipt-prompt">
          {prompt}
        </pre>
        <CopyPromptButton text={prompt} labels={{ idle: p.copyIdle, copied: p.copyDone, failed: p.copyFailed }} />
        <ul className="receipt-downloads">
          <li>
            <a href={`${downloadBase}?format=md${langQuery}`} download>
              {p.downloadMarkdown}
            </a>
          </li>
          <li>
            <a href={`${downloadBase}?format=json${langQuery}`} download>
              {p.downloadJson}
            </a>
          </li>
        </ul>
      </section>

      <McpSnippet siteOrigin={siteOrigin} p={p} />

      <footer className="receipt-footer">
        <Attribution />
        <p className="type-footer receipt-quiet">{p.tradesThroughHelius}</p>
      </footer>
    </article>
  );
}
