import { Attribution } from "@/components/landing/Attribution";
import { CopyPromptButton } from "@/components/receipt/CopyPromptButton";
import { EXPORT_SUBLINE, EXPORT_TITLE, SOURCES, ZIP_TITLE, type ExportItem } from "@/lib/export/catalog";
import "@/components/receipt/receipt.css";
import "./export.css";

export interface ExportViewProps {
  readonly address: string;
  readonly items: readonly ExportItem[];
  /** The ready-to-paste AI prompt (lib/receipt/prompt.ts), copied by the prompt row's button. */
  readonly prompt: string;
  /** The `claude mcp add` line (lib/export/catalog.ts solwrapMcpCommand). */
  readonly mcpCommand: string;
}

function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

const COPY_FAILED = "Copy failed: select the text and copy it";

function ItemAction({ item, prompt, mcpCommand }: { readonly item: ExportItem } & Pick<ExportViewProps, "prompt" | "mcpCommand">): React.JSX.Element {
  if (item.key === "prompt") {
    return (
      <div className="export-actions">
        <CopyPromptButton text={prompt} labels={{ idle: "Copy the prompt", copied: "Copied", failed: COPY_FAILED }} />
        <a href={item.href} className="export-link">
          Read it on the receipt
        </a>
      </div>
    );
  }
  if (item.key === "mcp") {
    return (
      <div className="export-actions export-actions-stack">
        <pre className="receipt-prompt" tabIndex={0} aria-label="MCP command for Claude Code" data-slot="export-mcp-command">
          {mcpCommand}
        </pre>
        <CopyPromptButton text={mcpCommand} labels={{ idle: "Copy the command", copied: "Copied", failed: COPY_FAILED }} />
      </div>
    );
  }
  return (
    <div className="export-actions">
      <a href={item.href} download className="export-link" data-slot="export-download">
        Download {item.zipPath.split("/").pop()}
      </a>
    </div>
  );
}

/**
 * /w/<address>/export: every way to take this wallet's data out, one click each, plus one zip with all of it. Server
 * rendered; only the copy buttons are client code. Lists files; shows no figure of its own.
 */
export function ExportView({ address, items, prompt, mcpCommand }: ExportViewProps): React.JSX.Element {
  const a = encodeURIComponent(address);
  return (
    <article className="receipt-doc" data-slot="export">
      <header className="receipt-header">
        <a href={`/w/${a}`} className="export-link type-tag self-start">
          ← Back to the wrap
        </a>
        <p className="type-tag receipt-eyebrow">Not another 2026 Wrapped.</p>
        <h1 className="receipt-h1">{EXPORT_TITLE}</h1>
        <p className="receipt-meta">
          <span className="receipt-chip" title={address}>
            <span className="sr-only">Wallet </span>
            {shortAddress(address)}
          </span>
        </p>
        <p className="receipt-prose">{EXPORT_SUBLINE}</p>
        <div className="export-zip">
          <a href={`/w/${a}/export/everything.zip`} download className="receipt-button export-zip-button" data-slot="export-zip">
            {ZIP_TITLE} (.zip)
          </a>
          <p className="receipt-prose receipt-quiet">Every file below plus a README.txt that says what each one is and where its data comes from.</p>
        </div>
      </header>

      <section aria-labelledby="export-files" className="receipt-section">
        <h2 id="export-files" className="receipt-h2">
          One at a time
        </h2>
        <ul className="export-list" aria-label="Your exports">
          {items.map((item) => (
            <li key={item.key} className="export-item" data-slot={`export-${item.key}`}>
              <h3 className="receipt-h3">{item.title}</h3>
              <p className="receipt-prose">{item.contains}</p>
              <ItemAction item={item} prompt={prompt} mcpCommand={mcpCommand} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="export-sources" className="receipt-section">
        <h2 id="export-sources" className="receipt-h2">
          Where it comes from
        </h2>
        <ul className="export-sources receipt-prose">
          <li>{SOURCES.activity}.</li>
          <li>{SOURCES.prices}.</li>
          <li>{SOURCES.deaths}.</li>
        </ul>
      </section>

      <footer className="receipt-footer">
        <Attribution />
        <p className="type-footer receipt-quiet">Public on-chain data. Not financial advice.</p>
      </footer>
    </article>
  );
}
