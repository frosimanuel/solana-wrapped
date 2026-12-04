import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { emptyManifest, manifestSchema, promptSchema, type Manifest, type Prompt } from "./manifest";
import { MANIFEST_PATH, PROMPTS_DIR } from "./paths";

export const SPEND_CAP_USD = 12;

export function loadManifest(): Manifest {
  if (!existsSync(MANIFEST_PATH)) return emptyManifest({ spendCapUsd: SPEND_CAP_USD });
  return manifestSchema.parse(JSON.parse(readFileSync(MANIFEST_PATH, "utf8")));
}

export function saveManifest(m: Manifest): void {
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifestSchema.parse(m), null, 2)}\n`);
}

export function loadPrompts(): readonly Prompt[] {
  const files = readdirSync(PROMPTS_DIR).filter((f) => f.endsWith(".json"));
  const all = files.flatMap((f) => z.array(promptSchema).parse(JSON.parse(readFileSync(join(PROMPTS_DIR, f), "utf8"))));
  const ids = new Set<string>();
  for (const p of all) {
    if (ids.has(p.id)) throw new Error(`duplicate prompt id: ${p.id}`);
    ids.add(p.id);
  }
  return all;
}

export function loadPicks(): Record<string, string> {
  const p = join(PROMPTS_DIR, "..", "picks.json");
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Record<string, string>) : {};
}

export function nextLedgerId(m: Manifest): string {
  return `l-${String(m.ledger.length + 1).padStart(3, "0")}`;
}

export function flag(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
}
export function has(args: readonly string[], name: string): boolean {
  return args.includes(`--${name}`);
}
