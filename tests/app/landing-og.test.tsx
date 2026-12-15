import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-test", className: "font-test" }) }));
import { metadata } from "@/app/layout";
import Image, { alt, contentType, size } from "@/app/opengraph-image";
import TwitterImage, { size as twitterSize } from "@/app/twitter-image";
import { LANDING_OG_SUBLINE, LandingOgTree } from "@/lib/landing-og/render";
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

  // Wave 2 (landing-hook): the tags keep both ideas, the owner's positioning as the title and the finding first.
  it("titles the share as the positioning line and leads the description with what the app finds", () => {
    expect(metadata.openGraph?.title).toBe("Not another 2026 Wrapped");
    expect(metadata.twitter?.title).toBe("Not another 2026 Wrapped");
    expect(String(metadata.description)).toMatch(/^Find the sale that cost you the most, and every token you held that died/);
    expect(metadata.openGraph?.description).toBe(metadata.description);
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
