import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildSharePayload } from "@/lib/api/share-card";
import { buildCardModel, genericCardModel } from "@/lib/card/model";
import { CardTree } from "@/lib/card/render";
import { ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { LandingOgTree } from "@/lib/landing-og/render";
import type { Report } from "@/lib/report/types";

// D-068: nothing drawn by code is shown. The two server-rendered images (the share card and the landing preview) hand
// Satori a tree with no svg, path, circle, rect, polygon or ellipse. The CoinGecko lockup is an <img> data URI, never
// inline svg, so it needs no exemption.
type Props = { children?: ReactNode } & Record<string, unknown>;
const DRAWN = new Set(["svg", "path", "circle", "rect", "polygon", "ellipse", "line", "polyline", "g"]);

function elementTypes(node: ReactNode, out: string[] = []): string[] {
  if (node === null || node === undefined || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const c of node) elementTypes(c, out);
    return out;
  }
  if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") return elementTypes((el.type as (p: Props) => ReactNode)(el.props), out);
    out.push(String(el.type));
    return elementTypes(el.props.children, out);
  }
  return out;
}

function texts(node: ReactNode, out: string[] = []): string[] {
  if (typeof node === "string" || typeof node === "number") out.push(String(node));
  else if (Array.isArray(node)) for (const c of node) texts(c, out);
  else if (isValidElement(node)) {
    const el = node as ReactElement<Props>;
    if (typeof el.type === "function") texts((el.type as (p: Props) => ReactNode)(el.props), out);
    else texts(el.props.children, out);
  }
  return out;
}

const LOGO = "data:image/svg+xml;base64,AAAA";
const demo = JSON.parse(readFileSync("fixtures/report/demo-report.json", "utf8")) as Report;
const model = buildCardModel(buildSharePayload(demo, 1));

describe("no drawn shapes in the server-rendered images (D-068)", () => {
  for (const variant of ["og", "poster"] as const) {
    it(`share card ${variant}: no svg or shape element, attribution present`, () => {
      for (const m of [model, genericCardModel()]) {
        const tree = <CardTree model={m} logoSrc={LOGO} variant={variant} />;
        expect(elementTypes(tree).filter((t) => DRAWN.has(t))).toEqual([]);
        const t = texts(tree);
        expect(t).toContain(ATTRIBUTION_PREFIX);
      }
      expect(texts(<CardTree model={model} variant={variant} />)).toContain(ATTRIBUTION_TEXT);
    });
  }
  it("landing preview: no svg or shape element, attribution present", () => {
    const tree = <LandingOgTree logoSrc={LOGO} />;
    expect(elementTypes(tree).filter((t) => DRAWN.has(t))).toEqual([]);
    expect(texts(tree)).toContain(ATTRIBUTION_PREFIX);
    expect(texts(<LandingOgTree />).join(" ")).toContain("CoinGecko");
  });
});
