import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AutopsyImage, * as autopsyOg from "@/app/autopsy/opengraph-image";
import * as autopsyTw from "@/app/autopsy/twitter-image";
import * as booksOg from "@/app/w/[address]/books/opengraph-image";
import * as booksTw from "@/app/w/[address]/books/twitter-image";
import * as receiptOg from "@/app/w/[address]/receipt/opengraph-image";
import * as receiptTw from "@/app/w/[address]/receipt/twitter-image";
import * as whyOg from "@/app/why/opengraph-image";
import * as whyTw from "@/app/why/twitter-image";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { SurfaceCardTree } from "@/lib/og/surface-card";

const ROUTES = [
  { name: "receipt", og: receiptOg, tw: receiptTw },
  { name: "books", og: booksOg, tw: booksTw },
  { name: "autopsy", og: autopsyOg, tw: autopsyTw },
  { name: "why", og: whyOg, tw: whyTw },
] as const;

describe("surface Open Graph and Twitter images", () => {
  for (const { name, og, tw } of ROUTES) {
    it(`${name}: 1200x630 png with the attribution in alt, twitter re-exports the same image`, () => {
      for (const mod of [og, tw]) {
        expect(mod.size).toEqual({ width: 1200, height: 630 });
        expect(mod.contentType).toBe("image/png");
        expect(mod.alt).toContain(ATTRIBUTION_TEXT);
      }
      expect(tw.default).toBe(og.default);
    });
  }

  it("the tree prints the title, subtitle, lines and the attribution (text fallback)", () => {
    const html = renderToStaticMarkup(<SurfaceCardTree title="Receipt" subtitle="5FZf...ftiJ" lines={["A year on Solana, printed as one receipt"]} />);
    expect(html).toContain("Receipt");
    expect(html).toContain("5FZf...ftiJ");
    expect(html).toContain("A year on Solana, printed as one receipt");
    expect(html).toContain(ATTRIBUTION_TEXT);
  });

  it("the tree with a logo prints the prefix and the logo", () => {
    const html = renderToStaticMarkup(<SurfaceCardTree title="Your books" subtitle="x" logoSrc="data:image/svg+xml;base64,AAAA" />);
    expect(html).toContain("Powered by");
    expect(html).toContain("<img");
  });

  it("the autopsy image is a function that takes no params", () => {
    expect(AutopsyImage.length).toBe(0);
  });
});
