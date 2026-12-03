// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProvenanceDrawer } from "@/components/slides/ProvenanceDrawer";

afterEach(cleanup);

const provenance = { summary: "How it was computed.", entries: [] };

describe("ProvenanceDrawer source line", () => {
  it("shows the slide's source line as the first line after the header", () => {
    render(<ProvenanceDrawer title="Totals" source="Trades from Solana." provenance={provenance} open onOpenChange={() => undefined} />);
    const source = screen.getByTestId("drawer-source");
    expect(source.textContent).toBe("Trades from Solana.");
    expect(source.nextElementSibling?.textContent).toBe("How it was computed.");
    expect(source.previousElementSibling?.textContent).toContain("Totals");
  });
});
