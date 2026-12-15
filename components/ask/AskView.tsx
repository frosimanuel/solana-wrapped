import { Fragment } from "react";
import { Attribution } from "@/components/landing/Attribution";
import { CopyPromptButton } from "@/components/receipt/CopyPromptButton";
import { mcpAddCommand } from "@/components/receipt/McpSnippet";
import { shortAddress } from "@/components/receipt/receipt-format";
import { figuresFor } from "@/lib/ask/figures";
import { citationHref, figureSegments, modelLabel, receiptHref, type ReceiptIndex } from "@/lib/ask/links";
import { parseMarkdown, type Block, type Inline } from "@/lib/ask/markdown";
import { toolCalls, toolCallSummary, type AskTranscript, type AskTranscripts } from "@/lib/ask/transcripts";
import "@/components/receipt/receipt.css";
import "./ask.css";
import { BRAND_NAME } from "@/lib/content/brand";

const REPO_FIXTURES = "https://github.com/frosimanuel/solana-wrapped/blob/main/fixtures/ask";

/** What the page knows about the wallet: its receipt (to copy and to link into), or nothing yet. */
export interface AskReceipt {
  readonly prompt: string;
  readonly index: ReceiptIndex;
}

interface AskViewProps {
  readonly address: string;
  readonly siteOrigin: string;
  readonly receipt: AskReceipt | null;
  readonly transcripts: AskTranscripts | null;
}

/**
 * /w/<address>/ask: three ways to ask any AI about this year, then, for a wallet someone already asked about, the real
 * sessions (fixtures/ask/<address>.json) as a chat. Server rendered; only the copy buttons are client code. No motion.
 */
export function AskView({ address, siteOrigin, receipt, transcripts }: AskViewProps): React.JSX.Element {
  const command = mcpAddCommand(siteOrigin);
  const downloadBase = `/api/receipt/${address}`;
  const showTranscripts = transcripts !== null && receipt !== null;
  return (
    <article className="receipt-doc" data-slot="ask-document">
      <header className="receipt-header">
        <p className="type-tag receipt-eyebrow">{BRAND_NAME} · your receipt, asked</p>
        <h1 className="receipt-h1">Ask any AI about your year</h1>
        <p className="receipt-meta">
          <span className="receipt-chip" title={address}>
            <span className="sr-only">Wallet </span>
            {shortAddress(address)}
          </span>
          {receipt === null ? (
            <a href={`/w/${address}`} className="ask-inline-link" data-slot="ask-open-wrap">
              Open this wallet&apos;s year first →
            </a>
          ) : (
            <a href={receiptHref(address)} className="ask-inline-link" data-slot="ask-receipt-link">
              See the receipt →
            </a>
          )}
        </p>
        <p className="receipt-prose">
          Every number in your receipt names the field it came from, so an assistant can answer from it and show its work.
          Pick the way that fits the app you use.
        </p>
      </header>

      <section aria-labelledby="ask-ways" data-section="ask-ways" className="receipt-section">
        <h2 id="ask-ways" className="receipt-h2">
          Three ways
        </h2>
        <ol className="ask-ways">
          <li className="ask-way" data-slot="ask-way-mcp">
            <h3 className="receipt-h3">Claude Code: one command</h3>
            <p className="receipt-prose">
              Run this once, then ask about any wallet by its address. It reads finished reports only and changes nothing.
            </p>
            <pre className="receipt-prompt" tabIndex={0} aria-label="Command to add this site to Claude Code">
              {command}
            </pre>
            <CopyPromptButton
              text={command}
              labels={{ idle: "Copy the command", copied: "Copied", failed: "Copy failed: select the text above" }}
            />
            <p className="receipt-prose receipt-quiet">
              Other apps that add an MCP server by its URL: <code>{`${siteOrigin}/api/mcp`}</code>
            </p>
          </li>
          <li className="ask-way" data-slot="ask-way-copy">
            <h3 className="receipt-h3">ChatGPT, Gemini or any chat: copy the file and the prompt</h3>
            {receipt === null ? (
              <p className="receipt-prose receipt-quiet">
                This wallet has no finished report yet. <a href={`/w/${address}`}>Open its year</a>, then come back here.
              </p>
            ) : (
              <>
                <p className="receipt-prose">
                  The prompt carries the whole receipt and tells the assistant to answer only from it, naming the field behind
                  every number. Paste it, or attach the file and ask.
                </p>
                <CopyPromptButton
                  text={receipt.prompt}
                  labels={{ idle: "Copy the prompt", copied: "Copied", failed: "Copy failed: download the file instead" }}
                />
                <ul className="receipt-downloads">
                  <li>
                    <a href={`${downloadBase}?format=md`} download data-slot="ask-download-md">
                      Download the receipt (Markdown)
                    </a>
                  </li>
                  <li>
                    <a href={`${downloadBase}?format=json`} download data-slot="ask-download-json">
                      Download the receipt (JSON)
                    </a>
                  </li>
                </ul>
              </>
            )}
          </li>
          <li className="ask-way" data-slot="ask-way-schema">
            <h3 className="receipt-h3">Build your own: the format</h3>
            <p className="receipt-prose">
              The receipt is a versioned format with a JSON Schema, and the site describes itself for AI agents.
            </p>
            <ul className="receipt-downloads">
              <li>
                <a href="/schema/receipt.v1.json" data-slot="ask-schema">
                  JSON Schema (v1)
                </a>
              </li>
              <li>
                <a href="/llms.txt" data-slot="ask-llms">
                  llms.txt
                </a>
              </li>
            </ul>
          </li>
        </ol>
      </section>

      {showTranscripts ? <Transcripts address={address} transcripts={transcripts} index={receipt.index} /> : null}

      <footer className="receipt-footer">
        <Attribution />
        <p className="type-footer receipt-quiet">Trades read from Solana through Helius.</p>
      </footer>
    </article>
  );
}

function Transcripts({
  address,
  transcripts,
  index,
}: {
  readonly address: string;
  readonly transcripts: AskTranscripts;
  readonly index: ReceiptIndex;
}): React.JSX.Element {
  const models = [...new Set(transcripts.transcripts.map((t) => t.model))];
  const modelText = models.map((m) => `${modelLabel(m)} (${m})`).join(", ");
  return (
    <section aria-labelledby="ask-real" data-section="ask-transcripts" className="receipt-section">
      <h2 id="ask-real" className="receipt-h2">
        We asked. Here is what it said.
      </h2>
      <p className="receipt-prose" data-slot="ask-label">
        Real answers from {modelText} through our MCP server on {transcripts.capturedOn}. Not edited.
      </p>
      <p className="receipt-prose receipt-quiet">
        Each session started fresh in {transcripts.client.name}, with only this site connected. Underlined numbers open the
        receipt line they came from.{" "}
        <a href={`${REPO_FIXTURES}/${address}.json`} data-slot="ask-raw">
          The full session file
        </a>
        .
      </p>
      {transcripts.transcripts.map((t) => (
        <Exchange key={t.id} address={address} transcript={t} index={index} />
      ))}
    </section>
  );
}

function Exchange({
  address,
  transcript,
  index,
}: {
  readonly address: string;
  readonly transcript: AskTranscript;
  readonly index: ReceiptIndex;
}): React.JSX.Element {
  const calls = toolCalls(transcript);
  const ctx: RenderContext = { address, index, figures: figuresFor(address, transcript.id) };
  return (
    <article className="ask-exchange" data-slot="ask-exchange" data-transcript={transcript.id}>
      <div className="ask-bubble ask-question" data-slot="ask-question">
        <p className="ask-who">You</p>
        <p className="receipt-prose">{transcript.question}</p>
      </div>
      <details className="ask-tools" data-slot="ask-tools">
        <summary>
          {calls.length} tool {calls.length === 1 ? "call" : "calls"} · {Math.round(transcript.durationMs / 1000)} s
        </summary>
        <ol>
          {calls.map((call) => (
            <li key={call.id}>
              <code>{toolCallSummary(call)}</code>
              {call.result?.isError === true ? <span className="receipt-quiet"> (returned an error)</span> : null}
            </li>
          ))}
        </ol>
      </details>
      <div className="ask-bubble ask-answer" data-slot="ask-answer">
        <p className="ask-who">{modelLabel(transcript.model)}</p>
        {parseMarkdown(transcript.answer).map((block, i) => (
          <BlockView key={i} block={block} ctx={ctx} />
        ))}
      </div>
    </article>
  );
}

interface RenderContext {
  readonly address: string;
  readonly index: ReceiptIndex;
  readonly figures: ReturnType<typeof figuresFor>;
}

function BlockView({ block, ctx }: { readonly block: Block; readonly ctx: RenderContext }): React.JSX.Element {
  if (block.kind === "heading") {
    return (
      <h4 className="ask-answer-h">
        <Inlines nodes={block.inline} ctx={ctx} />
      </h4>
    );
  }
  if (block.kind === "paragraph") {
    return (
      <p className="receipt-prose">
        <Inlines nodes={block.inline} ctx={ctx} />
      </p>
    );
  }
  if (block.kind === "list") {
    const items = block.items.map((item, i) => (
      <li key={i}>
        <Inlines nodes={item} ctx={ctx} />
      </li>
    ));
    return block.ordered ? <ol className="ask-list">{items}</ol> : <ul className="ask-list">{items}</ul>;
  }
  return (
    <div className="ask-table-wrap" tabIndex={0} role="region" aria-label="Table from the answer">
      <table className="ask-table">
        <thead>
          <tr>
            {block.header.map((cell, i) => (
              <th key={i} scope="col" data-numeric={block.numeric[i] === true ? "" : undefined}>
                <Inlines nodes={cell} ctx={ctx} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) => (
                <td key={i} data-numeric={block.numeric[i] === true ? "" : undefined}>
                  <Inlines nodes={cell} ctx={ctx} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Inlines({ nodes, ctx }: { readonly nodes: readonly Inline[]; readonly ctx: RenderContext }): React.JSX.Element {
  return (
    <>
      {nodes.map((node, i) => (
        <InlineView key={i} node={node} ctx={ctx} />
      ))}
    </>
  );
}

function InlineView({ node, ctx }: { readonly node: Inline; readonly ctx: RenderContext }): React.JSX.Element {
  if (node.kind === "strong") {
    return (
      <strong>
        <Inlines nodes={node.children} ctx={ctx} />
      </strong>
    );
  }
  if (node.kind === "code") {
    const href = citationHref(ctx.address, node.text, ctx.index);
    if (href === null) return <code className="ask-field">{node.text}</code>;
    return (
      <a href={href} className="ask-field-link" data-slot="ask-citation">
        <code className="ask-field">{node.text}</code>
      </a>
    );
  }
  return (
    <>
      {figureSegments(node.text, ctx.figures, ctx.address).map((seg, i) =>
        seg.href === undefined ? (
          <Fragment key={i}>{seg.text}</Fragment>
        ) : (
          <a key={i} href={seg.href} className="ask-figure" data-slot="ask-figure">
            {seg.text}
          </a>
        ),
      )}
    </>
  );
}
