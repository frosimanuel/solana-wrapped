import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { cardModelForReport } from "@/lib/card/slide-model";
import { DEMO_REPORT_DIR, loadDemoReport } from "@/lib/report/demo";
import type { ArchetypeId } from "@/lib/slides/archetype";
import { readLimits } from "@/lib/report/constants";

type Env = Readonly<Record<string, string | undefined>>;

const SAFE_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * The sample chips on the landing: the effective served demo list (`readLimits(env).demoWallets`, the same list the
 * report route serves from) limited to addresses whose committed fixture exists. Any other address starts a paid live
 * job, so a chip must never outrun the env. Server side only: pass the result to the client form as a prop.
 */
export function servedDemoWallets(env: Env = process.env): readonly string[] {
  const override = env.DEMO_REPORT_DIR;
  const dir = path.resolve(process.cwd(), override !== undefined && override !== "" ? override : DEMO_REPORT_DIR);
  return readLimits(env).demoWallets.filter(
    (address) => SAFE_ADDRESS.test(address) && existsSync(path.join(dir, `${address}.json`)),
  );
}

export interface DemoPersona {
  readonly id: ArchetypeId;
  readonly title: string;
}

/**
 * The persona each served baked wallet gets, read from its committed report the way the card builds it, so a sample chip
 * can say who it is ("The Grinder") instead of showing a bare address. A wallet whose report has no persona has no entry.
 */
export function servedDemoPersonas(
  env: Env = process.env,
  addresses: readonly string[] = servedDemoWallets(env),
): Readonly<Record<string, DemoPersona>> {
  const limits = readLimits(env);
  const out: Record<string, DemoPersona> = {};
  for (const address of addresses) {
    const report = loadDemoReport(address, limits, env);
    if (report === null) continue;
    const card = cardModelForReport(report);
    if (card.archetypeId === null || card.archetype === null) continue;
    out[address] = { id: card.archetypeId, title: card.archetype };
  }
  return out;
}
