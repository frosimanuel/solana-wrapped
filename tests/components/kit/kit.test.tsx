import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ReceiptShell, TiltSlab, Tombstone, TradingCardShell } from "@/components/kit";
import { mulberry32 } from "@/components/kit/prng";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

const KIT_DIR = join(process.cwd(), "components/kit");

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
    expect(html).not.toContain('alt="WIF"'); // the raster slab is the only image; no logo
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
    // The torn edge is padding under the last row: the shell must keep the whole strip above the footer.
    expect(html).toContain("data-keep-clear");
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
