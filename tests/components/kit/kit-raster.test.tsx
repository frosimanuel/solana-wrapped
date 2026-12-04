import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Burst, Comet, DotGrid, RingStack, Scribble, TiltSlab, Tombstone } from "@/components/kit";
import { KIT_ART, artUrl } from "@/lib/art/manifest";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

type Render = (o: { seed?: number; settled?: boolean }) => React.JSX.Element;

/** The five shapes that keep their props and now render raster images (D-054, wave-c A1). */
const shapes: readonly (readonly [string, Render, string])[] = [
  ["Comet", (o) => <Comet {...o} />, artUrl(KIT_ART.comet)],
  ["RingStack", (o) => <RingStack {...o} />, artUrl(KIT_ART.ring)],
  ["Burst", (o) => <Burst {...o} />, artUrl(KIT_ART.burst)],
  ["Scribble underline", (o) => <Scribble {...o} />, artUrl(KIT_ART.scribbleUnderline)],
  ["Scribble loop", (o) => <Scribble {...o} kind="loop" />, artUrl(KIT_ART.scribbleLoop)],
];

describe("kit raster shim", () => {
  for (const [name, render, url] of shapes) {
    it(`${name} is one <img> with alt="" and aria-hidden, the manifest file, no svg`, () => {
      const html = renderToStaticMarkup(render({ seed: 1 }));
      expect(html).not.toContain("<svg");
      expect(html).not.toContain("<path");
      expect(html.match(/<img/g)).toHaveLength(1);
      expect(html).toContain('alt=""');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain(`src="${url}"`);
      expect(html).toContain('draggable="false"');
    });

    it(`${name} renders identical markup for the same seed`, () => {
      expect(renderToStaticMarkup(render({ seed: 5 }))).toBe(renderToStaticMarkup(render({ seed: 5 })));
    });

    it(`${name} settled has no animation class, live has one`, () => {
      expect(renderToStaticMarkup(render({ seed: 5, settled: true }))).not.toContain("kit-anim");
      expect(renderToStaticMarkup(render({ seed: 5 }))).toContain("kit-anim");
    });
  }

  it("DotGrid is a decorative div with the raster tile as its background, no svg", () => {
    const html = renderToStaticMarkup(<DotGrid fade="top" width={200} height={80} />);
    expect(html).toMatch(/^<div[^>]*aria-hidden="true"/);
    expect(html).toContain(artUrl(KIT_ART.dots));
    expect(html).not.toContain("<svg");
    expect(html).toContain("width:200px");
    expect(html).toContain("height:80px");
    expect(html).toContain("to top");
  });

  it("Comet keeps width, angle and the className, and wraps the image in a decorative root", () => {
    // React 19 hoists a <link rel="preload"> ahead of a non-lazy <img>; the root of the shape is what follows it.
    const html = renderToStaticMarkup(<Comet width={300} angle={12} className="c" seed={2} />).replace(/^<link[^>]*>/, "");
    expect(html).toMatch(/^<span[^>]*aria-hidden="true"/);
    expect(html).toContain("width:300px");
    expect(html).toContain("rotate(12deg)");
    expect(html).toContain('class="c"');
  });

  it("RingStack and Burst keep width and size props and clamp counts into data attributes", () => {
    expect(renderToStaticMarkup(<RingStack size={200} count={9} />)).toContain('data-count="5"');
    expect(renderToStaticMarkup(<RingStack size={200} count={1} />)).toContain('data-count="3"');
    expect(renderToStaticMarkup(<RingStack size={200} />)).toContain("width:200px");
    expect(renderToStaticMarkup(<Burst size={150} points={30} />)).toContain('data-points="16"');
    expect(renderToStaticMarkup(<Burst size={150} points={4} />)).toContain('data-points="12"');
    expect(renderToStaticMarkup(<Burst size={150} />)).toContain("width:150px");
  });

  it("different seeds change the seeded shapes", () => {
    expect(renderToStaticMarkup(<Burst seed={1} />)).not.toBe(renderToStaticMarkup(<Burst seed={2} />));
    expect(renderToStaticMarkup(<Comet seed={1} />)).not.toBe(renderToStaticMarkup(<Comet seed={2} />));
  });

  it("Tombstone keeps its text and logo, with the raster slab as a decorative image behind them", () => {
    const html = renderToStaticMarkup(
      <Tombstone symbol="WIF" logoUrl={null} livedLabel="Lived 41 days" dateLabel="12 Mar 2026" />,
    );
    for (const t of ["WIF", "Lived 41 days", "12 Mar 2026"]) expect(html).toContain(t);
    expect(html).toContain(`src="${artUrl(KIT_ART.tomb)}"`);
    expect(html).toMatch(/<img[^>]*alt=""[^>]*aria-hidden="true"|<img[^>]*aria-hidden="true"[^>]*alt=""/);
    expect(html).not.toContain("<svg");
    const withLogo = renderToStaticMarkup(
      <Tombstone symbol="WIF" logoUrl="https://x.test/l.png" livedLabel="a" dateLabel="b" />,
    );
    expect(withLogo).toContain('src="https://x.test/l.png"');
    expect(withLogo).toContain('alt="WIF"');
  });

  it("no kit source file draws SVG any more", () => {
    for (const f of ["Comet", "RingStack", "Burst", "Scribble", "Tombstone", "DotGrid"]) {
      const src = readFileSync(join(process.cwd(), "components/kit", `${f}.tsx`), "utf8");
      expect(src, f).not.toMatch(/<svg|<path|<circle|<polygon|<mask/);
    }
  });
});

describe("TiltSlab offset shadow (B1 gate note)", () => {
  const css = readFileSync(join(process.cwd(), "components/kit/kit.css"), "utf8");
  const block = /\.kit-slab\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("the hard shadow is 6 px and the slab keeps at least that much room after it, so it never touches the next word", () => {
    const shadow = /box-shadow:\s*(\d+)px\s+(\d+)px/.exec(block);
    expect(shadow).not.toBeNull();
    const dx = Number(shadow?.[1]);
    const margin = /margin-inline-end:\s*(\d+)px/.exec(block);
    expect(margin, "margin-inline-end in px").not.toBeNull();
    expect(Number(margin?.[1])).toBeGreaterThanOrEqual(dx + 4);
  });

  it("still renders its children and is not aria-hidden", () => {
    const html = renderToStaticMarkup(<TiltSlab>WIF</TiltSlab>);
    expect(html).toContain("WIF");
    expect(html).not.toContain("aria-hidden");
  });
});

describe("kit css motion rules", () => {
  it("reduced motion kills the anims and pause stops them", () => {
    const css = readFileSync(join(process.cwd(), "components/kit/kit.css"), "utf8");
    expect(css).toMatch(/\[data-paused="true"\] \.kit-anim\s*\{\s*animation-play-state: paused/);
    expect(css).toMatch(/\[data-reduced-motion="true"\] \.kit-anim\s*\{\s*animation: none/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.kit-anim\s*\{\s*animation: none/);
  });
});
