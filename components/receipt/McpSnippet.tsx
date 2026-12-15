import { CopyPromptButton } from "@/components/receipt/CopyPromptButton";
import { solwrapMcpCommand } from "@/lib/export/catalog";
import type { PageStrings } from "@/lib/receipt/i18n";

/** The shell line that adds the /api/mcp server to Claude Code; one wording for the receipt, the landing and the export page. */
export function mcpAddCommand(siteOrigin: string): string {
  return solwrapMcpCommand(siteOrigin);
}

/**
 * "Use it from Claude or another AI app": the one-step handoff to the read-only MCP server (app/api/mcp/route.ts). Server
 * rendered; only the copy button is client code.
 */
export function McpSnippet({ siteOrigin, p }: { readonly siteOrigin: string; readonly p: PageStrings }): React.JSX.Element {
  const command = mcpAddCommand(siteOrigin);
  const serverUrl = `${siteOrigin}/api/mcp`;
  return (
    <section aria-labelledby="receipt-mcp" data-section="mcp" className="receipt-section">
      <h2 id="receipt-mcp" className="receipt-h2">
        {p.mcpHeading}
      </h2>
      <p className="receipt-prose">{p.mcpBody}</p>
      <pre className="receipt-prompt" tabIndex={0} aria-label={p.mcpCommandLabel} data-slot="receipt-mcp-command">
        {command}
      </pre>
      <CopyPromptButton text={command} labels={{ idle: p.mcpCopyIdle, copied: p.copyDone, failed: p.copyFailed }} />
      <p className="receipt-prose receipt-quiet">
        {p.mcpOtherApps} <code data-slot="receipt-mcp-url">{serverUrl}</code>
      </p>
    </section>
  );
}
