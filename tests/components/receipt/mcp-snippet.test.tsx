// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mcpAddCommand } from "@/components/receipt/McpSnippet";
import { ReceiptDocument } from "@/components/receipt/ReceiptDocument";
import { buildReceipt } from "@/lib/receipt/build";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";

const ADDRESS = BAKED_DEMO_WALLETS[0] as string;
const PROD = "https://solana-wrapped-rosy.vercel.app";

function receipt(locale: "en" | "es" = "en"): ReturnType<typeof buildReceipt> {
  const report = reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${ADDRESS}.json`, "utf8")));
  return buildReceipt(report, report.generatedAt, locale);
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("receipt page: use it from an AI app", () => {
  it("builds the Claude Code command for a site origin", () => {
    expect(mcpAddCommand(PROD)).toBe(`claude mcp add --transport http solana-wrapped ${PROD}/api/mcp`);
  });

  it("shows the command, a copy button and the bare server URL, after the downloads", () => {
    const { container } = render(<ReceiptDocument receipt={receipt()} siteOrigin={PROD} />);
    const section = container.querySelector("[data-section=mcp]");
    expect(section).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Use it from Claude or another AI app" })).toBeTruthy();
    expect(container.querySelector("[data-slot=receipt-mcp-command]")?.textContent).toBe(mcpAddCommand(PROD));
    expect(container.querySelector("[data-slot=receipt-mcp-url]")?.textContent).toBe(`${PROD}/api/mcp`);
    expect(screen.getByRole("button", { name: "Copy the command" })).toBeTruthy();
    const take = container.querySelector("[data-section=take]");
    expect(take?.compareDocumentPosition(section as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("takes its origin from the site URL, as metadataBase does", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", PROD);
    const { container } = render(<ReceiptDocument receipt={receipt()} />);
    expect(container.querySelector("[data-slot=receipt-mcp-command]")?.textContent).toBe(mcpAddCommand(PROD));
  });

  it("speaks Spanish on the Spanish page, with the same command", () => {
    const { container } = render(<ReceiptDocument receipt={receipt("es")} locale="es" siteOrigin={PROD} />);
    expect(screen.getByRole("heading", { name: "Usalo desde Claude u otra app de IA" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copiar el comando" })).toBeTruthy();
    expect(container.querySelector("[data-slot=receipt-mcp-command]")?.textContent).toBe(mcpAddCommand(PROD));
  });
});
