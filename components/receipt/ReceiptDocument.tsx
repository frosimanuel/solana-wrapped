import { Attribution } from "@/components/landing/Attribution";
import { asStyle } from "@/components/landing/beat-style";
import { settleDelays, atStyle } from "@/lib/motion/delays";
import { buildPrompt } from "@/lib/receipt/prompt";
import type { Receipt, ReceiptAmount, ReceiptSection, ReceiptSeries } from "@/lib/receipt/types";
import { CopyPromptButton } from "./CopyPromptButton";
import { CoverageBlock, CoverageLimits } from "./CoverageBlock";
import { Stamp } from "./Stamp";
import { amountLabel, amountText, methodTag, seriesValueText, shortAddress, windowInWords } from "./receipt-format";
import "./receipt.css";

/** Entrance stagger: 40 ms a step, four steps at most, each block rising over the deck's 320 ms `rise` (motion.css). */
const STAGGER_MS = 40;
const STAGGER_STEPS = 4;
const RISE_MS = 320;

interface Line {
  readonly key: string;
  readonly label: string;
  readonly path?: string;
  readonly value: string;
}

function heroLine(section: ReceiptSection): Line | null {
  if (section.hero === null) return null;
  const unit = section.hero.unit === undefined ? "" : ` ${section.hero.unit}`;
  return { key: "hero", label: section.hero.tag, value: `${section.hero.text}${unit}` };
}

function amountLine(a: ReceiptAmount): Line {
  return { key: a.path, label: amountLabel(a), path: a.path, value: amountText(a) };
}

function DefinitionList({ lines }: { readonly lines: readonly Line[] }): React.JSX.Element | null {
  if (lines.length === 0) return null;
  return (
    <dl className="receipt-lines">
      {lines.map((line) => (
        <div key={line.key} className="receipt-line">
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

function MethodTags({ section }: { readonly section: ReceiptSection }): React.JSX.Element | null {
  const tags = [...new Set(section.provenance.entries.map(methodTag))];
  if (tags.length === 0) return null;
  return (
    <ul className="receipt-method" aria-label="Method">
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
}: {
  readonly section: ReceiptSection;
  readonly amounts: readonly ReceiptAmount[];
  readonly delayMs: number;
}): React.JSX.Element {
  const hero = heroLine(section);
  const lines = [...(hero === null ? [] : [hero]), ...amounts.map(amountLine)];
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
        {section.label}
      </h2>
      <MethodTags section={section} />
      <p className="receipt-prose">
        <strong>{section.headline}</strong> {section.subline}
      </p>
      {section.emptyText === null ? null : <p className="receipt-prose receipt-quiet">{section.emptyText}</p>}
      <DefinitionList lines={lines} />
      {section.punchlines.length === 0 ? null : (
        <ul className="receipt-punchlines">
          {section.punchlines.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <p className="receipt-source">{section.source}</p>
      {section.provenance.notes.length === 0 ? null : (
        <ul className="receipt-notes">
          {section.provenance.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SeriesTable({ series }: { readonly series: ReceiptSeries }): React.JSX.Element {
  const captionId = `receipt-table-${series.id}`;
  const valueHeader = series.unit === "usd" ? "SOL in USD" : "Swaps";
  return (
    <div className="receipt-table-block">
      <h3 className="receipt-h3">{series.label}</h3>
      <div role="region" aria-labelledby={captionId} tabIndex={0} className="receipt-table-scroll" data-slot="receipt-table">
        <table className="receipt-table">
          <caption id={captionId}>
            {series.label}. {series.points.length} rows, from <code className="receipt-path">{series.path}</code>
          </caption>
          <thead>
            <tr>
              <th scope="col">Date (UTC)</th>
              <th scope="col">{valueHeader}</th>
            </tr>
          </thead>
          <tbody>
            {series.points.map(([date, value]) => (
              <tr key={date}>
                <th scope="row">
                  <time dateTime={date}>{date}</time>
                </th>
                <td>{seriesValueText(series.unit, value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="receipt-scroll-hint" aria-hidden="true">
        {series.points.length} rows · scroll inside the table
      </p>
    </div>
  );
}

/**
 * The receipt as one document page (W1.5): header with the stamp and coverage line, the deck's sections in deck order, the
 * two dated tables, the limits, then the prompt and the two downloads. Server-rendered; only the copy button is client code.
 */
export function ReceiptDocument({ receipt }: { readonly receipt: Receipt }): React.JSX.Element {
  const windowText = windowInWords(receipt.window);
  const prompt = buildPrompt(receipt);
  const delays = settleDelays(receipt.sections.length + 1, STAGGER_MS, STAGGER_STEPS);
  const offDeck = receipt.amounts.filter((a) => a.section === null);
  const downloadBase = `/api/receipt/${receipt.address}`;
  return (
    <article className="receipt-doc" data-slot="receipt-document">
      <header data-m="rise" style={asStyle(atStyle(0, RISE_MS))} className="receipt-header">
        <p className="type-tag receipt-eyebrow">Solana Wrapped · the receipt</p>
        <h1 className="receipt-h1">Your year, line by line</h1>
        <p className="receipt-meta">
          <span className="receipt-chip" title={receipt.address}>
            <span className="sr-only">Wallet </span>
            {shortAddress(receipt.address)}
          </span>
          <span>{windowText}</span>
        </p>
        <CoverageBlock receipt={receipt} />
        <Stamp receipt={receipt} />
      </header>

      {receipt.sections.map((section, i) => (
        <SectionBlock
          key={section.key}
          section={section}
          amounts={receipt.amounts.filter((a) => a.section === section.key)}
          delayMs={delays[i + 1] ?? 0}
        />
      ))}

      {offDeck.length === 0 ? null : (
        <section aria-labelledby="receipt-off-deck" data-section="off-deck" className="receipt-section">
          <h2 id="receipt-off-deck" className="receipt-h2">
            In the report, not on a screen
          </h2>
          <p className="receipt-prose receipt-quiet">Numbers the report holds for screens your deck did not show.</p>
          <DefinitionList lines={offDeck.map(amountLine)} />
        </section>
      )}

      {receipt.series.length === 0 ? null : (
        <section aria-labelledby="receipt-tables" data-section="tables" className="receipt-section">
          <h2 id="receipt-tables" className="receipt-h2">
            Day by day
          </h2>
          {receipt.series.map((s) => (
            <SeriesTable key={s.id} series={s} />
          ))}
        </section>
      )}

      <CoverageLimits receipt={receipt} />

      <section aria-labelledby="receipt-take" data-section="take" className="receipt-section">
        <h2 id="receipt-take" className="receipt-h2">
          Take it with you
        </h2>
        <p className="receipt-prose">
          Paste this into any assistant. It answers only from the receipt and names the field behind every number.
        </p>
        <pre className="receipt-prompt" tabIndex={0} aria-label="The prompt, with your receipt" data-slot="receipt-prompt">
          {prompt}
        </pre>
        <CopyPromptButton text={prompt} />
        <ul className="receipt-downloads">
          <li>
            <a href={`${downloadBase}?format=md`} download>
              Download the receipt (Markdown)
            </a>
          </li>
          <li>
            <a href={`${downloadBase}?format=json`} download>
              Download the receipt (JSON)
            </a>
          </li>
        </ul>
      </section>

      <footer className="receipt-footer">
        <Attribution />
        <p className="type-footer receipt-quiet">Trades read from Solana through Helius.</p>
      </footer>
    </article>
  );
}
