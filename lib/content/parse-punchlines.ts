import type { Fallback, Template, Tone } from "@/lib/content/types";

export interface ParsedPunchlines {
  readonly templates: Template[];
  readonly fallbacks: Fallback[];
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function stripTicks(value: string): string {
  return value.replace(/^`+|`+$/g, "").trim();
}

function isTone(value: string): value is Tone {
  return value === "roast" || value === "warm" || value === "neutral";
}

/** Parses docs/content/punchlines.md. The markdown is the source of truth. */
export function parsePunchlines(markdown: string): ParsedPunchlines {
  const templates: Template[] = [];
  const fallbacks: Fallback[] = [];
  let section: "templates" | "fallbacks" | "other" = "other";
  let pool = "";
  for (const line of markdown.split("\n")) {
    if (line.startsWith("## ")) {
      if (line.startsWith("## Templates")) section = "templates";
      else if (line.startsWith("## Safe neutral fallbacks")) section = "fallbacks";
      else section = "other";
      pool = "";
      continue;
    }
    if (line.startsWith("### ")) {
      pool = line.slice(4).trim();
      continue;
    }
    if (!line.startsWith("| ")) continue;
    const c = cells(line);
    const id = c[0] ?? "";
    const isHeaderOrRule = id === "id" || /^-+$/.test(id);
    if (isHeaderOrRule) continue;
    if (section === "templates" && c.length === 6) {
      const priority = Number(c[4]);
      const tone = c[5] ?? "";
      if (priority !== 1 && priority !== 2 && priority !== 3) throw new Error(`Bad priority in ${id}`);
      if (!isTone(tone)) throw new Error(`Bad tone in ${id}`);
      templates.push({ id, pool, when: stripTicks(c[2] ?? ""), text: c[3] ?? "", priority, tone });
    }
    if (section === "fallbacks" && c.length === 3) {
      fallbacks.push({ id, pool: c[1] ?? "", text: c[2] ?? "" });
    }
  }
  return { templates, fallbacks };
}
