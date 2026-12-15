import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-test", className: "font-test" }) }));
import { metadata } from "@/app/layout";
import Image, { alt, contentType, size } from "@/app/opengraph-image";
import TwitterImage, { size as twitterSize } from "@/app/twitter-image";
import { LANDING_OG_ALT, LANDING_OG_HEADLINE, LANDING_OG_SUBLINE, LandingOgTree } from "@/lib/landing-og/render";
import { LANDING_HEADLINE, LANDING_KICKER, LANDING_SUBLINE } from "@/components/landing/subline";
import { FIELDS } from "@/lib/design/fields";
import { mkdirSync, writeFileSync } from "node:fs";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];

describe("landing Open Graph and Twitter tags (D-035)", () => {
  it("sets a title, a description and the large Twitter card", () => {
    expect(metadata.openGraph?.title).toBeTruthy();
    expect(metadata.openGraph?.description).toBeTruthy();
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(metadata.twitter?.title).toBeTruthy();
    expect(metadata.twitter?.description).toBeTruthy();
  });

  // Wave 4 (landing-rebrand): the owner's positioning stays the title; the description leads with the landing's headline
  // and carries its subline's two sources, so a shared link says what the first screen says.
  it("titles the share as the positioning line and leads the description with the landing's headline", () => {
    expect(metadata.openGraph?.title).toBe("Not another 2026 Wrapped");
    expect(metadata.twitter?.title).toBe("Not another 2026 Wrapped");
    expect(LANDING_KICKER).toBe(`${String(metadata.openGraph?.title)}.`);
    const description = String(metadata.description);
    expect(description.startsWith(LANDING_HEADLINE)).toBe(true);
    expect(description).toContain("Helius shows what you did. CoinGecko shows what it was worth, before and after.");
    expect(description).not.toMatch(/sale that cost you the most|died/);
    expect(metadata.openGraph?.description).toBe(metadata.description);
    expect(metadata.twitter?.description).toBe(metadata.description);
  });

  it("puts the landing's lines on the image, not \"wrapped\"", () => {
    expect(LANDING_HEADLINE.startsWith(LANDING_OG_HEADLINE)).toBe(true);
    expect(LANDING_OG_HEADLINE).toBe("Your Solana trades, priced.");
    expect(LANDING_SUBLINE.startsWith(LANDING_OG_SUBLINE.slice(0, 80))).toBe(true);
    expect(LANDING_OG_SUBLINE).toContain("All of it yours");
    expect(`${LANDING_OG_HEADLINE} ${LANDING_OG_SUBLINE} ${LANDING_OG_ALT}`).not.toMatch(/wrapped,|year, wrapped/i);
  });

  it("resolves absolute URLs through metadataBase with no required env var", () => {
    expect(metadata.metadataBase).toBeInstanceOf(URL);
  });

  it("never writes Spotify or 'first' in the tags", () => {
    const text = JSON.stringify({ title: metadata.title, d: metadata.description, og: metadata.openGraph, tw: metadata.twitter });
    expect(text).not.toMatch(/spotify/i);
    expect(text).not.toMatch(/\bfirst\b/i);
  });

  it("does not promise a rank while the percentile is hidden (D-036)", () => {
    const text = JSON.stringify({ d: metadata.description, og: metadata.openGraph, tw: metadata.twitter });
    expect(text).not.toMatch(/rank/i);
    expect(LANDING_OG_SUBLINE).not.toMatch(/rank/i);
  });

  it("declares a 1200x630 png with the attribution in its alt text", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(twitterSize).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toContain(ATTRIBUTION_TEXT);
  });

  it("renders a png at 1200x630 from both routes", async () => {
    for (const render of [Image, TwitterImage]) {
      const res = await render();
      expect(res.headers.get("content-type")).toBe("image/png");
      const bytes = new Uint8Array(await res.arrayBuffer());
      expect(PNG_MAGIC.every((b, i) => bytes[i] === b)).toBe(true);
      const view = new DataView(bytes.buffer, bytes.byteOffset);
      expect([view.getUint32(16), view.getUint32(20)]).toEqual([1200, 630]);
    }
  });

  it("sits on the night field with ink text and the pastel accent on the headline, no drawn shape (D-068; was the lime comet)", () => {
    const tree = JSON.stringify(LandingOgTree({ logoSrc: "data:image/svg+xml;base64,AAAA" }));
    expect(tree).toContain(FIELDS.night.field);
    expect(tree).toContain(FIELDS.night.ink);
    expect(tree).toContain(FIELDS.night.accent);
    expect(tree).not.toMatch(/"(svg|path|circle)"/);
    expect(tree).not.toMatch(/gradient|shadow|filter|borderRadius/i);
  });

  it("dumps the png for review when LANDING_OG_DIR is set", async () => {
    const dir = process.env.LANDING_OG_DIR;
    if (dir === undefined) return;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/landing-og.png`, new Uint8Array(await (await Image()).arrayBuffer()));
  });
});
