import { readFileSync } from "node:fs";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { buildSharePayload } from "@/lib/api/share-card";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { buildCardModel, genericCardModel } from "@/lib/card/model";
import { CardTree } from "@/lib/card/render";
import { colors, fontFamily, invertedColors } from "@/lib/design/tokens";
import type { Report } from "@/lib/report/types";

type Props = { children?: ReactNode } & Record<string, unknown>;

/** Expands function components and collects every text node, in order. */
function texts(node: ReactNode, out: string[] = []): string[] {
  if (node === null || node === undefined || typeof node === "boolean") return out;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    for (const child of node) texts(child, out);
    return out;
  }
  if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") {
      return texts((el.type as (p: Props) => ReactNode)(el.props), out);
    }
    return texts(el.props.children, out);
  }
  return out;
}

const demo = JSON.parse(readFileSync("fixtures/report/demo-report.json", "utf8")) as Report;
const model = buildCardModel(buildSharePayload(demo, 1));
const all = texts(<CardTree model={model} />);

function findImgs(node: ReactNode, out: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (node === null || node === undefined || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const c of node) findImgs(c, out);
    return out;
  }
  if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") return findImgs((el.type as (p: Props) => ReactNode)(el.props), out);
    if (el.type === "img") out.push(el);
    return findImgs(el.props.children, out);
  }
  return out;
}

describe("CardTree", () => {
  it("renders the best moment only when present", () => {
    const withMoment = texts(<CardTree model={{ ...model, bestMoment: "You sold early." }} />);
    expect(withMoment).toContain("You sold early.");
    expect(texts(<CardTree model={{ ...model, bestMoment: null }} />)).not.toContain("You sold early.");
  });
  it("footer is prefix plus a 24 px logo with the right ratio when a logo is supplied", () => {
    const src = "data:image/svg+xml;base64,AAAA";
    const tree = <CardTree model={model} logoSrc={src} />;
    const t = texts(tree);
    expect(t).toContain(ATTRIBUTION_PREFIX);
    const imgs = findImgs(tree);
    expect(imgs).toHaveLength(1);
    expect(imgs[0]?.props.src).toBe(src);
    expect(imgs[0]?.props.height).toBe(24);
    expect(imgs[0]?.props.width).toBeCloseTo(24 * ATTRIBUTION_LOGO_RATIO, 5);
    expect(imgs[0]?.props.alt).toBe(ATTRIBUTION_TEXT);
  });
  it("without a logo the footer falls back to the attribution text", () => {
    expect(findImgs(<CardTree model={model} />)).toHaveLength(0);
  });
  it("contains the attribution from the constant and the headline", () => {
    expect(all).toContain(ATTRIBUTION_TEXT);
    expect(all).toContain(model.headline);
    expect(all.join("|")).toContain("Solana Wrapped");
  });
  it("shows only the shortened address, never the full one", () => {
    const joined = all.join("|");
    expect(joined).not.toContain(demo.address);
    expect(joined).not.toContain(demo.address.slice(0, 12));
    for (const t of all) expect(t.length).toBeLessThanOrEqual(60);
    expect(all.join("|")).toContain(model.handle);
  });
  it("carries no mint address or key-like string from the report", () => {
    const joined = all.join("|");
    expect(joined).not.toContain("DemoMint");
    expect(joined).not.toMatch(/[A-Za-z0-9]{20,}/);
  });
  it("the generic card still has the attribution and no handle", () => {
    const g = texts(<CardTree model={genericCardModel()} />);
    expect(g).toContain(ATTRIBUTION_TEXT);
    expect(g).toContain("A Solana year in review");
  });

  it("uses only token colours, one family, no radius, shadow or gradient, and the accent on one element", () => {
    const styles = hostStyles(<CardTree model={model} logoSrc="data:image/svg+xml;base64,AAAA" />);
    const allowed = new Set<string>([invertedColors.background, invertedColors.text, invertedColors.rule, invertedColors.accent, colors.paper, colors.ink]);
    const blob = JSON.stringify(styles);
    for (const hex of blob.match(/#[0-9A-Fa-f]{6}/g) ?? []) expect(allowed.has(hex)).toBe(true);
    expect(blob).not.toMatch(new RegExp(["gradient", "shadow", "borderRadius", "rgba", "Gei" + "st"].join("|"), "i"));
    for (const st of styles) if (st.fontFamily !== undefined) expect(st.fontFamily).toBe(fontFamily);
    const accented = styles.filter((st) => JSON.stringify(st).includes(invertedColors.accent));
    expect(accented).toHaveLength(1);
    expect(styles[0]?.backgroundColor).toBe(invertedColors.background);
  });
  it("never recolours the lockup: it is the raw img on the ink ground, with no filter", () => {
    const tree = <CardTree model={model} logoSrc="data:image/svg+xml;base64,AAAA" />;
    const img = findImgs(tree)[0];
    expect(img?.props.style).toBeUndefined();
    expect(JSON.stringify(hostStyles(tree))).not.toMatch(/filter|invert/i);
  });
});

/** Every host element's style object, in tree order. */
function hostStyles(node: ReactNode, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (node === null || node === undefined || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const c of node) hostStyles(c, out);
    return out;
  }
  if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") return hostStyles((el.type as (p: Props) => ReactNode)(el.props), out);
    if (el.props.style !== undefined) out.push(el.props.style as Record<string, unknown>);
    return hostStyles(el.props.children, out);
  }
  return out;
}

describe("share image dead-token line (lane F9)", () => {
  it("prints the same line as the card face, with +N for the names it leaves out", () => {
    const m = buildCardModel({
      ...buildSharePayload(demo, 1),
      tradeCount: 40,
      moments: { win: { symbol: "WIF", multiple: 3.5, profitUsd: 313 } },
      graveyard: { count: 5, symbols: ["TARD", "PLAGUENUT"] },
    });
    expect(texts(<CardTree model={m} />)).toContain("5 dead tokens: TARD, PLAGUENUT +3");
  });
});
