import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { COINGECKO_MARK_LIGHT_SRC, CoinGeckoMark } from "@/components/CoinGeckoMark";
import { ATTRIBUTION_LOGO_SRC } from "@/lib/content/attribution";

function sha(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

// style.md, Banned: the lockup is never recoloured. Paper gets the light kit file, ink gets the dark kit file, both bare.
describe("CoinGeckoMark", () => {
  it("renders both official files bare, swapped by the dark scope, with no plate and no ink plate", () => {
    const html = renderToStaticMarkup(<CoinGeckoMark alt="CoinGecko API" />);
    expect(html).not.toContain("dark:bg-paper");
    expect(html).not.toContain("bg-paper");
    expect(html).not.toContain("bg-ink");
    expect(html).toContain(`src="${COINGECKO_MARK_LIGHT_SRC}"`);
    expect(html).toContain(`src="${ATTRIBUTION_LOGO_SRC}"`);
  });

  it("shows the light file on paper only and the dark file on ink only", () => {
    const html = renderToStaticMarkup(<CoinGeckoMark alt="CoinGecko API" />);
    const imgs = html.match(/<img[^>]*>/g) ?? [];
    expect(imgs).toHaveLength(2);
    const light = imgs.find((tag) => tag.includes(COINGECKO_MARK_LIGHT_SRC)) ?? "";
    const dark = imgs.find((tag) => tag.includes(ATTRIBUTION_LOGO_SRC)) ?? "";
    expect(light).toContain("dark:hidden");
    expect(dark).toMatch(/class="[^"]*\bhidden\b/);
    expect(dark).toContain("dark:inline-block");
  });

  it("names the logo once for assistive tech: the hidden twin is decorative", () => {
    const html = renderToStaticMarkup(<CoinGeckoMark alt="CoinGecko API" />);
    expect(html.match(/alt="CoinGecko API"/g)).toHaveLength(1);
    expect(html).toContain('alt=""');
  });

  it("keeps the viewBox ratio on both images", () => {
    const html = renderToStaticMarkup(<CoinGeckoMark alt="CoinGecko API" />);
    for (const tag of html.match(/<img[^>]*>/g) ?? []) {
      expect(tag).toContain('height="16"');
      expect(tag).toContain('width="88"');
      expect(tag).toContain("width:auto");
    }
  });

  it("points at the unmodified official light-background kit file", () => {
    expect(sha(`public${COINGECKO_MARK_LIGHT_SRC}`)).toBe(
      "73dc208d54f1b99cd5410fde396dfc24211a0b69c4f66c24759d8534a3a531a2",
    );
  });

  it("points at the unmodified official dark-background kit file", () => {
    expect(sha(`public${ATTRIBUTION_LOGO_SRC}`)).toBe(
      "be12825ed7491411768ef01b8c1d64d67ec5cb49a8e23e4ec6bfcb3f05038bbe",
    );
  });
});
