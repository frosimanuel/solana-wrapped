import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Burst,
  Comet,
  DotGrid,
  ReceiptShell,
  RingStack,
  Scribble,
  TiltSlab,
  Tombstone,
  TradingCardShell,
} from "@/components/kit";
import { mulberry32 } from "@/components/kit/prng";

const KIT_DIR = join(process.cwd(), "components/kit");

const decorative: readonly (readonly [string, (o: { seed?: number; settled?: boolean }) => React.JSX.Element])[] = [
  ["Comet", (o) => <Comet {...o} />],
  ["RingStack", (o) => <RingStack {...o} />],
  ["Burst", (o) => <Burst {...o} />],
  ["DotGrid", (o) => <DotGrid {...o} />],
  ["Scribble", (o) => <Scribble {...o} />],
];

describe("prng", () => {
  it("is deterministic and in [0,1)", () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 20; i += 1) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe("decorative shapes", () => {
  for (const [name, render] of decorative) {
    it(`${name} is aria-hidden at the root`, () => {
      const html = renderToStaticMarkup(render({ seed: 1 }));
      expect(html).toMatch(/^<[a-z]+[^>]*aria-hidden="true"/);
    });
    it(`${name} renders identical markup for the same seed`, () => {
      expect(renderToStaticMarkup(render({ seed: 5 }))).toBe(renderToStaticMarkup(render({ seed: 5 })));
    });
    it(`${name} settled renders no animation class`, () => {
      expect(renderToStaticMarkup(render({ seed: 5, settled: true }))).not.toContain("kit-anim");
    });
  }

  it("different seeds change the seeded shapes", () => {
    expect(renderToStaticMarkup(<Scribble seed={1} />)).not.toBe(renderToStaticMarkup(<Scribble seed={2} />));
    expect(renderToStaticMarkup(<Comet seed={1} />)).not.toBe(renderToStaticMarkup(<Comet seed={2} />));
  });

  it("live shapes carry the animation class", () => {
    for (const [name, render] of decorative) {
      if (name === "DotGrid") continue;
      expect(renderToStaticMarkup(render({ seed: 1 })), name).toContain("kit-anim");
    }
  });

  it("Comet draws on with pathLength=1", () => {
    expect(renderToStaticMarkup(<Comet seed={1} />)).toContain('pathLength="1"');
  });

  it("Scribble shows three paths live and one settled", () => {
    expect(renderToStaticMarkup(<Scribble seed={1} />).match(/<path/g)).toHaveLength(3);
    expect(renderToStaticMarkup(<Scribble seed={1} settled />).match(/<path/g)).toHaveLength(1);
  });

  it("RingStack and Burst clamp their counts", () => {
    expect(renderToStaticMarkup(<RingStack count={9} settled />).match(/<circle|<path/g)).toHaveLength(5);
    expect(renderToStaticMarkup(<RingStack count={1} settled />).match(/<circle|<path/g)).toHaveLength(3);
    const points = (n: number): number =>
      /points="([^"]+)"/.exec(renderToStaticMarkup(<Burst points={n} settled />))?.[1]?.trim().split(" ").length ?? 0;
    expect(points(30)).toBe(32);
    expect(points(4)).toBe(24);
  });
});

describe("content parts", () => {
  it("TiltSlab keeps its text and uses the accent pair", () => {
    const html = renderToStaticMarkup(<TiltSlab seed={3}>WIF</TiltSlab>);
    expect(html).toContain("WIF");
    expect(html).not.toContain('aria-hidden="true"');
    expect(html).toContain("var(--on-accent)");
    expect(html).toContain("var(--accent)");
    expect(html).toMatch(/rotate\(-[4-7](\.\d+)?deg\)/);
  });

  it("Tombstone shows caller text and a symbol when there is no logo", () => {
    const html = renderToStaticMarkup(
      <Tombstone symbol="WIF" logoUrl={null} livedLabel="Lived 41 days" dateLabel="12 Mar 2026" />,
    );
    expect(html).toContain("WIF");
    expect(html).toContain("Lived 41 days");
    expect(html).toContain("12 Mar 2026");
    expect(html).not.toContain("<img");
  });

  it("Tombstone uses the logo when given", () => {
    const html = renderToStaticMarkup(
      <Tombstone symbol="WIF" logoUrl="https://x.test/l.png" livedLabel="Lived 1 day" dateLabel="1 Jan 2026" />,
    );
    expect(html).toContain('src="https://x.test/l.png"');
    expect(html).toContain("Lived 1 day");
  });

  it("ReceiptShell renders every row and the total", () => {
    const html = renderToStaticMarkup(
      <ReceiptShell
        rows={[
          { label: "Bought", value: "12 trades" },
          { label: "Sold", value: "9 trades" },
        ]}
        total={{ label: "Net", value: "+4.1 SOL" }}
      />,
    );
    for (const t of ["Bought", "12 trades", "Sold", "9 trades", "Net", "+4.1 SOL"]) expect(html).toContain(t);
    expect(html).toContain("clip-path");
  });

  it("TradingCardShell keeps its slots readable and hides the comet", () => {
    const html = renderToStaticMarkup(
      <TradingCardShell emblem={<span>EMBLEM</span>} stats={<p>STATS</p>} title="The Diamond Hand" />,
    );
    for (const t of ["EMBLEM", "STATS", "The Diamond Hand"]) expect(html).toContain(t);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("aspect-ratio");
  });
});

describe("source scan", () => {
  const files = readdirSync(KIT_DIR).filter((f) => f.endsWith(".tsx") || f.endsWith(".ts"));
  it("has component files", () => {
    expect(files.length).toBeGreaterThan(8);
  });
  for (const f of files) {
    const src = readFileSync(join(KIT_DIR, f), "utf8");
    it(`${f} has no hex color literals`, () => {
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    });
    it(`${f} has no Math.random or Date`, () => {
      expect(src).not.toMatch(/Math\.random|Date\.now|new Date/);
    });
  }
});
