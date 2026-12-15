import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { buildSharePayload, type SharePayload } from "@/lib/api/share-card";
import { loadCardFonts, loadCardLogo, loadPersonaArt } from "@/lib/card/fonts";
import { buildCardModel, genericCardModel, heroDisplay, heroParts, heroRow } from "@/lib/card/model";
import { CARD_ART_BYTES_CAP, PERSONA_ART_IDS, isPersonaArtId, personaShareArtFile, personaStillSrc } from "@/lib/card/persona-art";
import { CARD_HEIGHT, CARD_WIDTH, CardTree, POSTER_HEIGHT, POSTER_WIDTH } from "@/lib/card/render";
import { FALLBACK_CACHE_CONTROL, KNOWN_CACHE_CONTROL, respondWithCard } from "@/lib/card/respond";
import { ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { ARCHETYPE_TITLES, type ArchetypeId } from "@/lib/slides/archetype";
import { reportSchema, type Report } from "@/lib/report/types";

// R1-01: the share card is the climax: the persona's chrome object, one hero line from the existing rows, the
// attribution. These pin the art per persona, the hero pick and the asset budget.

type Props = { children?: ReactNode } & Record<string, unknown>;

function walk(node: ReactNode, visit: (el: ReactElement<Props>) => void): void {
  if (node === null || node === undefined || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const c of node) walk(c, visit);
    return;
  }
  if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") {
      walk((el.type as (p: Props) => ReactNode)(el.props), visit);
      return;
    }
    visit(el);
    walk(el.props.children, visit);
  }
}

function texts(node: ReactNode): string[] {
  const out: string[] = [];
  const collect = (n: ReactNode): void => {
    if (typeof n === "string" || typeof n === "number") out.push(String(n));
    else if (Array.isArray(n)) n.forEach(collect);
    else if (isValidElement(n)) {
      const el = n as ReactElement<Props>;
      if (typeof el.type === "function") collect((el.type as (p: Props) => ReactNode)(el.props));
      else collect(el.props.children);
    }
  };
  collect(node);
  return out;
}

function imgs(node: ReactNode): ReactElement<Props>[] {
  const out: ReactElement<Props>[] = [];
  walk(node, (el) => {
    if (el.type === "img") out.push(el);
  });
  return out;
}

const NOW = 1_764_590_400_000;
const ALL_IDS = Object.keys(ARCHETYPE_TITLES) as ArchetypeId[];
const WALLETS = ["5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ", "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K", "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS"] as const;
const demo = reportSchema.parse(JSON.parse(readFileSync("fixtures/report/demo-report.json", "utf8")));
function fixture(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")));
}
const LOGO = "data:image/svg+xml;base64,AAAA";
const ART = "data:image/jpeg;base64,AAAA";

/** A share stored before archetypes existed. */
function withoutArchetype(payload: SharePayload): SharePayload {
  return Object.fromEntries(Object.entries(payload).filter(([key]) => key !== "archetype")) as unknown as SharePayload;
}

/** Width and height from a baseline or progressive JPEG's SOF marker. */
function jpegSize(bytes: Buffer): { width: number; height: number } {
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes[at + 1] ?? 0;
    const length = bytes.readUInt16BE(at + 2);
    const isSof = marker >= 0xc0 && marker <= 0xc3;
    if (isSof) return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
    at += 2 + length;
  }
  throw new Error("no SOF marker");
}

describe("persona art files (one still per archetype, under the cap)", () => {
  it("covers every archetype the deck can pick, and nothing else", () => {
    expect([...PERSONA_ART_IDS].sort()).toEqual([...ALL_IDS].sort());
    for (const id of ALL_IDS) expect(isPersonaArtId(id)).toBe(true);
    for (const bad of ["", "../fonts/Anton-Regular", "sniper.webp", null, 3]) expect(isPersonaArtId(bad)).toBe(false);
  });

  for (const id of PERSONA_ART_IDS) {
    it(`${id}: the face still is a WebP and both share backgrounds are JPEGs at their exact size, each under ${CARD_ART_BYTES_CAP} bytes`, () => {
      const still = readFileSync(join("public", personaStillSrc(id)));
      expect(still.subarray(0, 4).toString("ascii")).toBe("RIFF");
      expect(still.subarray(8, 12).toString("ascii")).toBe("WEBP");
      expect(still.byteLength).toBeLessThanOrEqual(CARD_ART_BYTES_CAP);
      for (const [variant, width, height] of [["og", CARD_WIDTH, CARD_HEIGHT], ["poster", POSTER_WIDTH, POSTER_HEIGHT]] as const) {
        const file = join("public", personaShareArtFile(id, variant));
        const bytes = readFileSync(file);
        expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]);
        expect(statSync(file).size).toBeLessThanOrEqual(CARD_ART_BYTES_CAP);
        expect(jpegSize(bytes)).toEqual({ width, height });
      }
    });
  }

  it("loadPersonaArt gives a distinct JPEG data URI per persona and variant, and refuses an unknown id", async () => {
    const uris = new Set<string>();
    for (const id of PERSONA_ART_IDS) {
      for (const variant of ["og", "poster"] as const) {
        const uri = await loadPersonaArt(id, variant);
        expect(uri.startsWith("data:image/jpeg;base64,")).toBe(true);
        uris.add(uri);
      }
    }
    expect(uris.size).toBe(PERSONA_ART_IDS.length * 2);
    await expect(loadPersonaArt("../../package", "og")).rejects.toThrow();
  });

  it("the dark card uses the white lockup", async () => {
    expect((await loadCardLogo()).startsWith("data:image/svg+xml;base64,")).toBe(true);
  });
});

describe("the hero line is one of the existing rows", () => {
  it("heroParts splits a leading figure off and gives the row back character for character", () => {
    const cases: readonly [string, string | null][] = [
      ["$339 saved by selling T*RD on October 6, before it fell", "$339"],
      ["40 trades", "40"],
      ["5 dead tokens: T*RD, PLAGUENUT +3", "5"],
      ["12.4K trades in 2026 so far", "12.4K"],
      ["+$1.4K result, sold plus still held", "+$1.4K"],
      ["3.5x on WIF", "3.5x"],
      ["MIHAO rose 12x after you sold it", null],
      ["Top 5% of 1,000 sampled wallets", null],
    ];
    for (const [row, figure] of cases) {
      const parts = heroParts(row);
      expect(parts.figure).toBe(figure);
      expect(parts.figure === null ? parts.rest : `${parts.figure} ${parts.rest}`).toBe(row);
    }
  });

  it("for the demo and the baked wallets, the hero is a row in range, the row that carries the lead moment", () => {
    for (const report of [demo, ...WALLETS.map(fixture)]) {
      const model = buildCardModel(buildSharePayload(report, NOW));
      if (model.rows.length === 0) continue;
      const hero = heroRow(model);
      expect(hero).not.toBeNull();
      expect(model.rows).toContain(hero);
      // A missed sale's row is its label; a dead-token lead is the named tokens line opening with the count; every other
      // lead row is "headline label".
      if (model.moment === "missed") expect(hero).toBe(model.label);
      else if (model.moment === "graveyard") expect(hero?.startsWith(`${model.headline} dead`)).toBe(true);
      else expect(hero).toBe(`${model.headline} ${model.label}`);
    }
  });

  it("a missed-sale lead is the hero even when trades and dead tokens come first", () => {
    const model = buildCardModel({
      ...buildSharePayload(demo, NOW),
      tradeCount: 40,
      moments: { missed: { symbol: "WIF", multiple: 12, soldAt: "2026-10-03T00:00:00Z" } },
      graveyard: { count: 5, symbols: ["TARD", "PLAGUENUT"] },
    });
    expect(model.heroIndex).toBe(2);
    expect(heroRow(model)).toContain("WIF rose 12x after you sold it");
  });

  // Wave 2 share-loop (supersedes D-072 for `missed`): the dollars lead, the multiple moves to the line under them.
  it("wave 2: a missed-sale hero is the left-behind dollars, then the sale and its multiple in one line", () => {
    const base = { ...buildSharePayload(demo, NOW), tradeCount: 40, graveyard: { count: 0, symbols: [] } };
    const whole = buildCardModel({ ...base, moments: { missed: { symbol: "WIF", multiple: 12, soldAt: "2026-10-03T00:00:00Z", missedUsd: 9672, daysBetween: 5 } } });
    expect(whole.hero).toEqual({ figure: "$9,672", rest: "left behind", line: "Sold WIF 5 days before it went 12x." });
    expect(heroRow(whole)).toBe("WIF rose 12x after you sold it on October 3, about $9,672 more");
    const part = buildCardModel({ ...base, moments: { missed: { symbol: "WIF", multiple: 12, soldAt: "2026-10-03T00:00:00Z", missedUsd: 9672, split: true, daysBetween: 0 } } });
    expect(part.hero).toEqual({ figure: "$9,672", rest: "left behind", line: "Sold part of WIF the same day it went 12x." });
    // A share stored before Dec 15 has no days: the line still reads, without a count.
    const old = buildCardModel({ ...base, moments: { missed: { symbol: "WIF", multiple: 12, soldAt: "2026-10-03T00:00:00Z", missedUsd: 9672 } } });
    expect(old.hero?.line).toBe("Sold WIF before it went 12x.");
    // Amounts hidden: no dollars to lead with, so the multiple keeps the hero (D-072 unchanged there).
    const hidden = buildCardModel({ ...base, moments: { missed: { symbol: "WIF", multiple: 12, soldAt: "2026-10-03T00:00:00Z", missedUsd: 9672 } } }, { hideAmounts: true });
    expect(hidden.hero).toEqual({ figure: "12x", rest: "after you sold WIF on October 3" });
    // No new figure: every figure the hero sets is already in its row, and the multiple appears once.
    const figuresOf = (text: string): string[] => text.match(/\$?\d+(?:,\d{3})*(?:\.\d+)?x?/g) ?? [];
    for (const m of [whole, part]) {
      const row = heroRow(m) ?? "";
      const shown = `${m.hero?.figure ?? ""} ${m.hero?.rest ?? ""} ${m.hero?.line ?? ""}`;
      for (const fig of figuresOf(shown).filter((f) => !/^\d+$/.test(f))) expect(row).toContain(fig);
      expect(shown.match(/12x/g)).toHaveLength(1);
    }
  });

  it("R2-04: every other hero row with a leading figure splits it off; a figure-less one is set whole", () => {
    const base = buildSharePayload(demo, NOW);
    const won = buildCardModel({ ...base, moments: { win: { symbol: "BONK", multiple: 3, profitUsd: 339 } } });
    expect(won.hero).toEqual(heroParts(heroRow(won) ?? ""));
    expect(won.hero?.figure).toBe("$339");
    const behind = buildCardModel({ ...base, graveyard: { count: 0, symbols: [] }, moments: { sol: { yourResultUsd: -50, holdSolResultUsd: 100 } } });
    expect(behind.hero?.figure).toBeNull();
    expect(behind.hero?.rest).toBe(heroRow(behind));
    expect(genericCardModel().hero).toBeNull();
  });

  it("R2-04: the persona's own reason is the hero when the card has its row", () => {
    const base = {
      ...buildSharePayload(demo, NOW),
      tradeCount: 640,
      graveyard: { count: 4, symbols: ["CHIMP", "DOOD"] },
      moments: { win: { symbol: "BONK", multiple: 3, profitUsd: 339 } },
    };
    const digger = buildCardModel({ ...base, archetype: { id: "gravedigger", title: ARCHETYPE_TITLES.gravedigger } });
    expect(heroRow(digger)).toContain("4 dead tokens");
    expect(digger.hero?.figure).toBe("4");
    const grinder = buildCardModel({ ...base, archetype: { id: "grinder", title: ARCHETYPE_TITLES.grinder } });
    expect(heroRow(grinder)).toBe("640 trades");
    const sniper = buildCardModel({ ...base, archetype: { id: "sniper", title: ARCHETYPE_TITLES.sniper } });
    expect(heroRow(sniper)).toContain("profit on BONK");
    // A persona whose fact has no row (or The Quiet One) keeps the lead as the hero.
    const tourist = buildCardModel({ ...base, archetype: { id: "token-tourist", title: ARCHETYPE_TITLES["token-tourist"] } });
    expect(heroRow(tourist)).toContain("profit on BONK");
    const quiet = buildCardModel({ ...base, archetype: { id: "quiet-one", title: ARCHETYPE_TITLES["quiet-one"] } });
    expect(heroRow(quiet)).toContain("profit on BONK");
  });

  it("the generic card and a hand-edited out-of-range index have no hero", () => {
    expect(genericCardModel().heroIndex).toBe(-1);
    expect(heroRow(genericCardModel())).toBeNull();
    const model = buildCardModel(buildSharePayload(demo, NOW));
    expect(heroRow({ ...model, heroIndex: 9 })).toBeNull();
  });

  it("the model carries the persona id the payload froze, null without one", () => {
    const payload = buildSharePayload(demo, NOW);
    for (const id of ALL_IDS) {
      expect(buildCardModel({ ...payload, archetype: { id, title: ARCHETYPE_TITLES[id] } }).archetypeId).toBe(id);
    }
    const legacy = withoutArchetype(payload);
    expect(buildCardModel(legacy).archetypeId).toBeNull();
    expect(genericCardModel().archetypeId).toBeNull();
  });
});

describe("CardTree with the persona art", () => {
  const model = buildCardModel({ ...buildSharePayload(demo, NOW), archetype: { id: "sniper", title: "The Sniper" } });
  for (const [variant, width, height] of [["og", CARD_WIDTH, CARD_HEIGHT], ["poster", POSTER_WIDTH, POSTER_HEIGHT]] as const) {
    it(`${variant}: the art is a full-bleed decorative img under the text, the attribution and logo stay`, () => {
      const tree = <CardTree model={model} logoSrc={LOGO} artSrc={ART} variant={variant} />;
      const found = imgs(tree);
      expect(found).toHaveLength(2);
      expect(found[0]?.props.src).toBe(ART);
      expect(found[0]?.props.alt).toBe("");
      expect([found[0]?.props.width, found[0]?.props.height]).toEqual([width, height]);
      expect(found[1]?.props.src).toBe(LOGO);
      expect(found[1]?.props.alt).toBe(ATTRIBUTION_TEXT);
      const t = texts(tree);
      expect(t).toContain(ATTRIBUTION_PREFIX);
      expect(t).toContain("The Sniper");
      expect(t.join("|")).toContain(model.handle);
      expect(t.join("|")).toContain(model.period);
    });
  }

  it("shows the hero figure once, in the accent, and every other row once", () => {
    const tree = <CardTree model={model} logoSrc={LOGO} artSrc={ART} variant="poster" />;
    const t = texts(tree);
    const { figure, rest } = heroDisplay(model) ?? { figure: null, rest: "" };
    expect(t.filter((s) => s === rest)).toHaveLength(1);
    if (figure !== null) expect(t.filter((s) => s === figure)).toHaveLength(1);
    for (const row of model.rows.filter((_, i) => i !== model.heroIndex)) expect(t.filter((s) => s === row)).toHaveLength(1);
  });
});

describe("respondWithCard loads the persona's art", () => {
  const base: SharePayload = { ...buildSharePayload(demo, NOW), archetype: { id: "grinder", title: "The Grinder" } };
  it("asks for the payload's archetype at the requested size and keeps the long cache", async () => {
    const asked: string[] = [];
    const res = await respondWithCard("knownshare01", {
      loadPayload: async () => base,
      loadFonts: loadCardFonts,
      loadLogo: loadCardLogo,
      loadArt: async (id, variant) => {
        asked.push(`${id}:${variant}`);
        return loadPersonaArt(id, variant);
      },
      variant: "poster",
    });
    expect(asked).toEqual(["grinder:poster"]);
    expect(res.headers.get("cache-control")).toBe(KNOWN_CACHE_CONTROL);
  });

  it("a failed art read still gives a 200 png, on the short cache", async () => {
    const res = await respondWithCard("knownshare01", {
      loadPayload: async () => base,
      loadFonts: loadCardFonts,
      loadLogo: loadCardLogo,
      loadArt: async () => {
        throw new Error("ENOENT");
      },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(FALLBACK_CACHE_CONTROL);
  });

  it("a payload with no archetype never asks for art and is not degraded", async () => {
    const legacy = withoutArchetype(base);
    let calls = 0;
    const res = await respondWithCard("knownshare01", {
      loadPayload: async () => legacy,
      loadFonts: loadCardFonts,
      loadLogo: loadCardLogo,
      loadArt: async () => {
        calls += 1;
        return ART;
      },
    });
    expect(calls).toBe(0);
    expect(res.headers.get("cache-control")).toBe(KNOWN_CACHE_CONTROL);
  });
});
