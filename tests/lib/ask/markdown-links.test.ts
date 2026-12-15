import { describe, expect, it } from "vitest";
import type { AskFigure } from "@/lib/ask/figures";
import { citationHref, figureSegments, modelLabel, type ReceiptIndex } from "@/lib/ask/links";
import { parseInline, parseMarkdown } from "@/lib/ask/markdown";
import { amountAnchorId } from "@/lib/receipt/anchor";

const A = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const INDEX: ReceiptIndex = {
  paths: new Set(["extras.win.profitUsd", "extras.win.multiple", "extras.counterfactuals[7].savedUsd"]),
  limitCodes: new Set(["truncated", "extras.fees.tipsUsd"]),
};

describe("parseMarkdown", () => {
  it("parses headings, lists, tables and paragraphs", () => {
    const blocks = parseMarkdown(
      "Intro line\nwraps here.\n\n## Trading\n- **Win:** $5 (`extras.win.*`)\n- two\n\n| Token | Died |\n|---|---:|\n| MANDO | 2026-11-04 |\n\n1. one\n2. two",
    );
    expect(blocks.map((b) => b.kind)).toEqual(["paragraph", "heading", "list", "table", "list"]);
    expect(blocks[0]).toEqual({ kind: "paragraph", inline: [{ kind: "text", text: "Intro line wraps here." }] });
    const table = blocks[3];
    expect(table?.kind === "table" && table.numeric).toEqual([false, true]);
    const ordered = blocks[4];
    expect(ordered?.kind === "list" && ordered.ordered).toBe(true);
  });

  it("keeps code spans literal, inside and outside bold", () => {
    expect(parseInline("**a `b` c** `**d**`")).toEqual([
      { kind: "strong", children: [{ kind: "text", text: "a " }, { kind: "code", text: "b" }, { kind: "text", text: " c" }] },
      { kind: "text", text: " " },
      { kind: "code", text: "**d**" },
    ]);
  });

  it("leaves an unpaired marker as text", () => {
    expect(parseInline("**8** is 2 ** 3")).toEqual([
      { kind: "strong", children: [{ kind: "text", text: "8" }] },
      { kind: "text", text: " is 2 ** 3" },
    ]);
  });

  it("never turns markup into anything but text", () => {
    const blocks = parseMarkdown("<script>alert(1)</script> <b>x</b>");
    expect(blocks).toEqual([{ kind: "paragraph", inline: [{ kind: "text", text: "<script>alert(1)</script> <b>x</b>" }] }]);
  });
});

describe("links into the receipt", () => {
  it("resolves exact paths, row prefixes and limit codes", () => {
    const base = `/w/${A}/receipt`;
    expect(citationHref(A, "extras.win.profitUsd", INDEX)).toBe(`${base}#${amountAnchorId("extras.win.profitUsd")}`);
    expect(citationHref(A, "extras.win.*", INDEX)).toBe(`${base}#${amountAnchorId("extras.win.profitUsd")}`);
    expect(citationHref(A, "extras.counterfactuals[7]", INDEX)).toBe(
      `${base}#${amountAnchorId("extras.counterfactuals[7].savedUsd")}`,
    );
    expect(citationHref(A, "truncated", INDEX)).toBe(`${base}#receipt-limits`);
    expect(citationHref(A, "[35]", INDEX)).toBeNull();
    expect(citationHref(A, ".savedUsd", INDEX)).toBeNull();
    expect(citationHref(A, "extras.nothing", INDEX)).toBeNull();
  });

  it("links cited figures only, at whole-number boundaries", () => {
    const figures: readonly AskFigure[] = [
      { kind: "amount", text: "$5,666.07", path: "extras.win.profitUsd", field: "value", cited: true },
      { kind: "amount", text: "13.87x", path: "extras.win.multiple", field: "value", cited: true },
      { kind: "amount", text: "$3,872.92", path: "extras.counterfactuals[7].savedUsd", field: "value", cited: false },
    ];
    const segs = figureSegments("mihao, +$5,666.07 at 13.87x; also $3,872.92 and $5,666.070", figures, A);
    expect(segs.filter((s) => s.href !== undefined).map((s) => s.text)).toEqual(["$5,666.07", "13.87x"]);
    expect(segs.map((s) => s.text).join("")).toBe("mihao, +$5,666.07 at 13.87x; also $3,872.92 and $5,666.070");
    expect(segs[1]?.href).toBe(`/w/${A}/receipt#f-extras-win-profitUsd`);
  });

  it("names the model", () => {
    expect(modelLabel("claude-opus-5-5")).toBe("Claude Opus 5.5");
    expect(modelLabel("gpt-x")).toBe("gpt-x");
  });
});
