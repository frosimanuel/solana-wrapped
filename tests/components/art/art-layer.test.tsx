import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ArtLayer } from "@/components/art/ArtLayer";
import { SLIDE_ART, artUrl } from "@/lib/art/manifest";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

describe("ArtLayer (A1)", () => {
  it("renders the manifest file as a decorative image", () => {
    const html = renderToStaticMarkup(<ArtLayer id={SLIDE_ART.intro.hero} />);
    expect(html).toContain(`src="${artUrl(SLIDE_ART.intro.hero)}"`);
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('draggable="false"');
    expect(html).toContain('data-art="intro.hero"');
    expect(html).toContain('data-art-role="hero"');
    expect(html).not.toContain("<svg");
  });

  it("the hero fills the frame and takes object-position from the slide's focal point", () => {
    const html = renderToStaticMarkup(<ArtLayer id={SLIDE_ART.intro.hero} />);
    const { x, y } = SLIDE_ART.intro.focal;
    expect(html).toContain("art-layer-hero");
    expect(html).toContain(`object-position:${x * 100}% ${y * 100}%`);
  });

  it("an overlay is not stretched over the frame and keeps the caller's style", () => {
    const id = SLIDE_ART.totals.overlays[0];
    if (!id) throw new Error("totals needs an overlay");
    const html = renderToStaticMarkup(<ArtLayer id={id} style={{ left: 12 }} />);
    expect(html).not.toContain("art-layer-hero");
    expect(html).toContain("left:12px");
  });

  it("loads eagerly with priority, lazily otherwise", () => {
    expect(renderToStaticMarkup(<ArtLayer id={SLIDE_ART.intro.hero} priority />)).toContain('loading="eager"');
    expect(renderToStaticMarkup(<ArtLayer id={SLIDE_ART.intro.hero} />)).toContain('loading="lazy"');
  });

  it("carries the id of a carried element so the handoff can find it", () => {
    const id = SLIDE_ART.intro.carried;
    if (!id) throw new Error("intro carries the comet head");
    expect(renderToStaticMarkup(<ArtLayer id={id} />)).toContain('data-art-role="carried"');
  });
});
