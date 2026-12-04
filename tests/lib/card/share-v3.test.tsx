import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { buildSharePayload } from "@/lib/api/share-card";
import { cometExtras, cometTailPath } from "@/lib/card/comet";
import { CARD_FONT_BYTES_CAP, CARD_FONT_FILES, loadAttributionLogo, loadCardFonts, totalFontBytes } from "@/lib/card/fonts";
import { buildCardModel, genericCardModel } from "@/lib/card/model";
import { CardTree, POSTER_HEIGHT, POSTER_WIDTH, titleSize } from "@/lib/card/render";
import { renderCardResponse } from "@/lib/card/respond";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import type { Report } from "@/lib/report/types";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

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

function styles(node: ReactNode): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  walk(node, (el) => {
    if (el.props.style !== undefined) out.push(el.props.style as Record<string, unknown>);
  });
  return out;
}

const demo = JSON.parse(readFileSync("fixtures/report/demo-report.json", "utf8")) as Report;
function fixture(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")));
}
const WALLETS = ["5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ", "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND", "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K"] as const;
const LOGO = "data:image/svg+xml;base64,AAAA";
const NOW = 1_764_590_400_000;

describe("card fonts (D-047, wrapped-direction.md section 4)", () => {
  it("loads Anton 400 and Bricolage ExtraBold only, under the cap that is never raised", async () => {
    const fonts = await loadCardFonts();
    expect(fonts.map((f) => [f.name, f.weight])).toEqual([
      ["Anton", 400],
      ["Bricolage Grotesque", 800],
    ]);
    expect(CARD_FONT_FILES.map((f) => f.file)).not.toContain("BricolageGrotesque-SemiBold.ttf");
    expect(CARD_FONT_BYTES_CAP).toBe(307_200);
    expect(totalFontBytes(fonts)).toBe(288_840);
    expect(totalFontBytes(fonts)).toBeLessThanOrEqual(CARD_FONT_BYTES_CAP);
  });
  it("the poster logo is the moonnight file for lime, the night one stays available", async () => {
    const light = await loadAttributionLogo();
    const white = await loadAttributionLogo("white");
    expect(light.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(light).not.toBe(white);
  });
});

describe("comet tail path", () => {
  const spec = { headX: 100, headY: 100, tailX: 400, tailY: 20, radius: 40, bend: 50 };
  it("is deterministic, closed and tapers to a point", () => {
    expect(cometTailPath(spec)).toBe(cometTailPath(spec));
    const d = cometTailPath(spec);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    expect(nums.length).toBeGreaterThan(100);
  });
});

describe("comet matches the kit comet (a427d41): round head, straight taper, streaks, dots", () => {
  const spec = { headX: 100, headY: 400, tailX: 900, tailY: 400, radius: 48, bend: 0 };
  function halfWidths(d: string): number[] {
    // On a horizontal tail the upper and lower outlines share x; half-width is half their y gap.
    const pts = (d.match(/-?\d+(\.\d+)? -?\d+(\.\d+)?/g) ?? []).map((p) => p.split(" ").map(Number) as [number, number]);
    const n = pts.length / 2;
    const upper = pts.slice(0, n);
    const lower = pts.slice(n).reverse();
    return upper.map((u, i) => Math.abs(u[1] - (lower[i] as [number, number])[1]) / 2);
  }
  it("starts at 26 for a head of 48, narrower than the head, and ends at a single point", () => {
    const w = halfWidths(cometTailPath(spec));
    expect(w[0]).toBeCloseTo(26, 1);
    expect(w[0]).toBeLessThan(spec.radius);
    expect(w[w.length - 1]).toBe(0);
    for (let i = 1; i < w.length; i += 1) expect(w[i] as number).toBeLessThanOrEqual(w[i - 1] as number);
  });
  it("is straight with no bend and draws two streaks and four dots, deterministically", () => {
    const e = cometExtras(spec);
    expect(e.streaks).toHaveLength(2);
    expect(e.debris).toHaveLength(4);
    expect(cometExtras(spec)).toEqual(e);
  });
});

describe("archetype in the share payload", () => {
  it("matches the archetype the card slide shows, for the demo and the three baked wallets", () => {
    for (const report of [demo, ...WALLETS.map(fixture)]) {
      const payload = buildSharePayload(report, NOW);
      const card = toSlideViewModel(report).slides.find((s) => s.key === "card");
      if (card?.key !== "card" || card.data === null) {
        expect(payload.archetype).toBeUndefined();
      } else {
        expect(payload.archetype?.title).toBe(card.data.archetype.title);
        expect(payload.archetype?.id).toBe(card.data.archetype.id);
      }
    }
  });
  it("a payload stored before archetypes has none and the poster leads with its headline, never a guess", () => {
    const { archetype: _archetype, ...legacy } = buildSharePayload(demo, NOW);
    const model = buildCardModel(legacy);
    expect(model.archetype).toBeNull();
    expect(texts(<CardTree model={model} />)).toContain(model.headline);
  });
});

describe("poster rows (section 8: trades, dead tokens or top token, lead line)", () => {
  it("builds at most three rows, in that order, from real fields", () => {
    const payload = {
      ...buildSharePayload(demo, NOW),
      tradeCount: 40,
      moments: { missed: { symbol: "WIF", multiple: 12, soldAt: "2026-10-03T00:00:00Z" } },
      graveyard: { count: 5, symbols: ["TARD", "PLAGUENUT"] },
    };
    const rows = buildCardModel(payload).rows;
    expect(rows).toHaveLength(3);
    expect(rows[0]).toBe("40 trades");
    expect(rows[1]).toBe("5 dead tokens: TARD, PLAGUENUT +3");
    expect(rows[2]).toContain("WIF rose 12x after you sold it");
  });
  it("drops what is missing instead of zeroing it", () => {
    const thin = buildCardModel({
      address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
      year: 2026,
      generatedAt: "2026-12-01T12:00:00Z",
      graveyard: { count: 0, symbols: [] },
      bestMoment: null,
      percentileMethod: null,
      topToken: null,
      createdAt: 1,
    });
    expect(thin.rows.join("|")).not.toMatch(/\b0 (trades|dead)/);
    expect(thin.rows.length).toBeLessThan(3);
  });
  it("a swaps lead is not repeated as a second trades row", () => {
    const model = buildCardModel({ ...buildSharePayload(demo, NOW), moments: undefined, graveyard: { count: 0, symbols: [] } });
    expect(model.rows.filter((r) => /trades/.test(r))).toHaveLength(1);
  });
  it("the generic model has no archetype and no rows", () => {
    const g = genericCardModel();
    expect(g.archetype).toBeNull();
    expect(g.rows).toEqual([]);
  });
});

describe("CardTree poster look (section 8, section 3 lime row)", () => {
  const model = buildCardModel({ ...buildSharePayload(demo, NOW), archetype: { id: "got-away", title: "The One That Got Away" } });
  const tree = <CardTree model={model} logoSrc={LOGO} />;

  it("is the lime field with ink text and ultraviolet only on shapes", () => {
    const all = styles(tree);
    expect(all[0]?.backgroundColor).toBe(FIELDS.lime.field);
    const blob = JSON.stringify(all);
    expect(blob).not.toContain("color\":\"" + FIELDS.lime.accent);
    const allowed = new Set<string>([FIELDS.lime.field, FIELDS.lime.ink]);
    for (const hex of blob.match(/#[0-9A-Fa-f]{6}/g) ?? []) expect(allowed.has(hex)).toBe(true);
    const fills: string[] = [];
    walk(tree, (el) => {
      if (el.type === "path" || el.type === "circle") fills.push(String(el.props.fill));
    });
    expect(fills.length).toBe(8);
    for (const f of fills) expect(f).toBe(FIELDS.lime.accent);
  });
  it("uses Anton for the title and Bricolage for the rest, and only the two loaded weights", () => {
    const families = new Set<string>();
    const weights = new Set<number>();
    for (const st of styles(tree)) {
      if (typeof st.fontFamily === "string") families.add(st.fontFamily);
      if (typeof st.fontWeight === "number") weights.add(st.fontWeight);
    }
    expect([...families].sort()).toEqual(["Anton", "Bricolage Grotesque"]);
    for (const w of weights) expect([400, 800]).toContain(w);
  });
  it("shows the archetype title, the rows, the short address and never the full address", () => {
    const t = texts(tree);
    expect(t).toContain("The One That Got Away");
    for (const row of model.rows) expect(t).toContain(row);
    expect(t.join("|")).toContain(model.handle);
    expect(t.join("|")).not.toContain(demo.address);
    expect(t.join("|")).not.toMatch(/[A-Za-z0-9]{20,}/);
  });
  it("has no shadow, gradient, filter or radius (Satori subset, flat shapes)", () => {
    expect(JSON.stringify(styles(tree))).not.toMatch(/gradient|shadow|filter|blur|borderRadius/i);
  });
  it("keeps the attribution: Powered by plus the unmodified lockup at the poster's ratio, bottom-left", () => {
    const t = texts(tree);
    expect(t).toContain(ATTRIBUTION_PREFIX);
    const imgs: ReactElement<Props>[] = [];
    walk(tree, (el) => {
      if (el.type === "img") imgs.push(el);
    });
    expect(imgs).toHaveLength(1);
    expect(imgs[0]?.props.src).toBe(LOGO);
    expect(imgs[0]?.props.alt).toBe(ATTRIBUTION_TEXT);
    expect(Number(imgs[0]?.props.width) / Number(imgs[0]?.props.height)).toBeCloseTo(ATTRIBUTION_LOGO_RATIO, 4);
    expect(imgs[0]?.props.style).toBeUndefined();
  });
  it("without a logo the words alone stay, so the attribution is never lost", () => {
    expect(texts(<CardTree model={model} />)).toContain(ATTRIBUTION_TEXT);
  });
  it("the generic card keeps the attribution and shows its sentence instead of rows", () => {
    const t = texts(<CardTree model={genericCardModel()} logoSrc={LOGO} />);
    expect(t).toContain("A Solana year in review");
    expect(t).toContain(ATTRIBUTION_PREFIX);
  });
  it("sizes the title by length: short titles single-line big, long titles wrapped smaller", () => {
    expect(titleSize("The Sniper", "og")).toBeGreaterThan(titleSize("The One That Got Away", "og"));
    expect(titleSize("The Sniper", "poster")).toBeGreaterThan(titleSize("The One That Got Away", "poster"));
  });
  it("never writes the banned brand word", () => {
    expect(texts(tree).join(" ")).not.toMatch(/spotify/i);
  });
});

describe("rendering to png (Satori accepts every style)", () => {
  const dir = process.env.SHARE_PNG_DIR;
  async function png(model: ReturnType<typeof buildCardModel>, variant: "og" | "poster"): Promise<Uint8Array> {
    const fonts = await loadCardFonts();
    const logo = await loadAttributionLogo();
    const res = renderCardResponse(model, fonts, "no-store", logo, variant);
    return new Uint8Array(await res.arrayBuffer());
  }
  it("renders 1200x630 and 1080x1350 pngs for the demo and the baked wallets", async () => {
    if (dir !== undefined) mkdirSync(dir, { recursive: true });
    const reports: readonly [string, Report][] = [["demo", demo], ...WALLETS.map((w): [string, Report] => [w.slice(0, 4), fixture(w)])];
    for (const [name, report] of reports) {
      const model = buildCardModel(buildSharePayload(report, NOW));
      for (const variant of ["og", "poster"] as const) {
        const bytes = await png(model, variant);
        const view = new DataView(bytes.buffer, bytes.byteOffset);
        expect(view.getUint32(16)).toBe(variant === "og" ? 1200 : POSTER_WIDTH);
        expect(view.getUint32(20)).toBe(variant === "og" ? 630 : POSTER_HEIGHT);
        if (dir !== undefined) writeFileSync(`${dir}/${name}-${variant}.png`, bytes);
      }
    }
    if (dir !== undefined) {
      const longest = buildCardModel({
        ...buildSharePayload(demo, NOW),
        archetype: { id: "got-away", title: "The One That Got Away" },
        tradeCount: 12345,
        moments: { missed: { symbol: "PLAGUENUT", multiple: 142, soldAt: "2026-10-03T00:00:00Z", missedUsd: 5_300_000, split: true } },
        graveyard: { count: 25, symbols: ["TARDIGRADE", "PLAGUENUT", "ABCDEFGHIJ"] },
      });
      writeFileSync(`${dir}/long-og.png`, await png(longest, "og"));
      writeFileSync(`${dir}/long-poster.png`, await png(longest, "poster"));
      writeFileSync(`${dir}/generic-og.png`, await png(genericCardModel(), "og"));
    }
  });
});
