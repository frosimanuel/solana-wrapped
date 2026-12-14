import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { cardModelForReport } from "@/lib/card/slide-model";
import { DEMO_REPORT_DIR, loadDemoReport } from "@/lib/report/demo";
import type { ArchetypeId } from "@/lib/slides/archetype";
import { readLimits } from "@/lib/report/constants";
import { DEMO_POOL } from "@/lib/report/demo-pool";

type Env = Readonly<Record<string, string | undefined>>;

const SAFE_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * The landing's demo wallets: the effective served demo list (`readLimits(env).demoWallets`: the code pool plus any
 * `DEMO_WALLETS` additions, the same list the report route serves from) limited to addresses whose committed fixture
 * exists. Any other address starts a paid live job, so the landing must never link one. Server side only.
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

/** One served demo wallet as the landing draws it. Plain data, so the server can hand it to the client form. */
export interface DemoPick {
  readonly address: string;
  /** The persona title the baked deck shows ("The Sniper"), or null when the report names none. */
  readonly title: string | null;
  /** The pool's third-person line (lib/report/demo-pool.ts), or null for an env-added wallet or a persona mismatch. */
  readonly line: string | null;
  /** Gets its own chip; every served wallet can come up under "Surprise me". */
  readonly featured: boolean;
}

/**
 * The landing's demo pool (D-085): every served wallet, pool order first, then wallets `DEMO_WALLETS` adds. The title is
 * read from the committed report the way the card reads it, never from the pool entry, so the landing cannot name a
 * persona the deck does not show. The pool's line is kept only while the report still picks the pool's persona.
 */
export function servedDemoPool(env: Env = process.env): readonly DemoPick[] {
  const addresses = servedDemoWallets(env);
  const personas = servedDemoPersonas(env, addresses);
  return addresses.map((address) => {
    const persona = personas[address];
    const entry = DEMO_POOL.find((e) => e.address === address);
    const personaAgrees = entry !== undefined && persona !== undefined && persona.id === entry.persona;
    return {
      address,
      title: persona?.title ?? null,
      line: personaAgrees ? entry.line : null,
      featured: entry?.featured ?? false,
    };
  });
}
