/**
 * The small slice of Markdown a model's answer uses (headings, paragraphs, `-` and `1.` lists, pipe tables, **bold**,
 * `code`), parsed into plain data the /ask page renders as React. No HTML passes through: every character of the answer ends
 * up in a text node, so a transcript can never inject markup. Anything this parser does not know stays as literal text.
 */

export type Inline =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "strong"; readonly children: readonly Inline[] }
  | { readonly kind: "code"; readonly text: string };

export type Block =
  | { readonly kind: "heading"; readonly level: number; readonly inline: readonly Inline[] }
  | { readonly kind: "paragraph"; readonly inline: readonly Inline[] }
  | { readonly kind: "list"; readonly ordered: boolean; readonly items: readonly (readonly Inline[])[] }
  | {
      readonly kind: "table";
      readonly header: readonly (readonly Inline[])[];
      readonly numeric: readonly boolean[];
      readonly rows: readonly (readonly (readonly Inline[])[])[];
    };

type Token = { readonly kind: "text" | "code"; readonly text: string } | { readonly kind: "marker" };

/**
 * `code` spans first (their content is literal, `**` included), then `**` markers in the text between them toggle bold, so
 * bold may wrap a code span. An unpaired last marker stays literal text.
 */
export function parseInline(source: string): readonly Inline[] {
  const tokens: Token[] = [];
  for (const part of source.split(/(`[^`]+`)/)) {
    if (part === "") continue;
    const isCode = part.length > 1 && part.startsWith("`") && part.endsWith("`");
    if (isCode) {
      tokens.push({ kind: "code", text: part.slice(1, -1) });
      continue;
    }
    part.split("**").forEach((text, i) => {
      if (i > 0) tokens.push({ kind: "marker" });
      if (text !== "") tokens.push({ kind: "text", text });
    });
  }
  const markers = tokens.filter((t) => t.kind === "marker").length;
  const lastMarker = tokens.map((t) => t.kind).lastIndexOf("marker");
  const out: Inline[] = [];
  let bold: Inline[] | null = null;
  tokens.forEach((token, i) => {
    const unpaired = token.kind === "marker" && markers % 2 === 1 && i === lastMarker;
    if (token.kind === "marker" && !unpaired) {
      if (bold === null) bold = [];
      else {
        out.push({ kind: "strong", children: bold });
        bold = null;
      }
      return;
    }
    const node: Inline = token.kind === "marker" ? { kind: "text", text: "**" } : { kind: token.kind, text: token.text };
    (bold ?? out).push(node);
  });
  return mergeText(out);
}

/** Neighbouring text nodes (left by an unpaired marker) join back into one. */
function mergeText(nodes: readonly Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const node of nodes) {
    const prev = out[out.length - 1];
    if (node.kind === "text" && prev?.kind === "text") out[out.length - 1] = { kind: "text", text: prev.text + node.text };
    else out.push(node);
  }
  return out;
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const ORDERED = /^\s*\d+\.\s+(.*)$/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/;

function cells(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

/** Parse an answer into blocks. Blank lines end a paragraph or list; consecutive text lines join with a space. */
export function parseMarkdown(source: string): readonly Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading !== null) {
      blocks.push({ kind: "heading", level: heading[1]?.length ?? 2, inline: parseInline(heading[2] ?? "") });
      i += 1;
      continue;
    }
    const isTable = TABLE_ROW.test(line) && TABLE_RULE.test(lines[i + 1] ?? "");
    if (isTable) {
      const header = cells(line);
      const rule = cells(lines[i + 1] ?? "");
      const rows: (readonly Inline[])[][] = [];
      i += 2;
      while (i < lines.length && TABLE_ROW.test(lines[i] ?? "")) {
        rows.push(cells(lines[i] ?? "").map(parseInline));
        i += 1;
      }
      blocks.push({
        kind: "table",
        header: header.map(parseInline),
        numeric: rule.map((r) => r.endsWith(":") && !r.startsWith(":")),
        rows,
      });
      continue;
    }
    const ordered = ORDERED.test(line);
    if (ordered || BULLET.test(line)) {
      const re = ordered ? ORDERED : BULLET;
      const items: (readonly Inline[])[] = [];
      while (i < lines.length && re.test(lines[i] ?? "")) {
        items.push(parseInline(re.exec(lines[i] ?? "")?.[1] ?? ""));
        i += 1;
      }
      blocks.push({ kind: "list", ordered, items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length) {
      const next = lines[i] ?? "";
      const endsParagraph =
        next.trim() === "" || HEADING.test(next) || BULLET.test(next) || ORDERED.test(next) || TABLE_ROW.test(next);
      if (endsParagraph && para.length > 0) break;
      para.push(next.trim());
      i += 1;
    }
    blocks.push({ kind: "paragraph", inline: parseInline(para.join(" ")) });
  }
  return blocks;
}
